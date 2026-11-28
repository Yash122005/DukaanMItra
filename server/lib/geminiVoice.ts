import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { AuthContext } from '../middleware/auth.ts';
import type { Shop, VoiceCommandRecord } from '../../src/types/dukaan.ts';
import {
  ALLOWLISTED_VOICE_INTENTS,
  evaluateVoiceSafetyGate,
  type ParsedVoiceIntent,
} from './domainLogic.ts';
import { AppError, dataService } from './dataService.ts';

function createGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new AppError(
      503,
      'GEMINI_NOT_CONFIGURED',
      'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable AI voice intent parsing.',
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export const DEFAULT_VOICE_MODELS = [
  'gemini-3.6-flash',
  'gemini-3.8-flash',
  'gemini-3.5-flash',
  'gemini-3.7-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
] as const;

const GEMINI_TIMEOUT_MS = 10_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_LOCAL_RPM_PER_MODEL = 4; // Keep 1 RPM buffer under 5 RPM free-tier limit
const COOLDOWN_429_MS = 65_000;
const COOLDOWN_503_MS = 30_000;
const COOLDOWN_UNAVAILABLE_MS = 15 * 60_000;

export function parseVoiceModelPool(envValue?: string, singleOverride?: string): string[] {
  const fromList = (envValue || '')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  const fromSingle = (singleOverride || '').trim();

  const raw =
    fromList.length > 0
      ? fromList
      : fromSingle
        ? [fromSingle, ...DEFAULT_VOICE_MODELS]
        : [...DEFAULT_VOICE_MODELS];

  return Array.from(new Set(raw));
}

export type GeminiFailureKind = 'invalid_key' | 'rate_limit' | 'transient' | 'model_unavailable' | 'other';

export function classifyGeminiError(err: unknown): { kind: GeminiFailureKind; status?: number; message: string } {
  const anyErr = err as { status?: number; code?: number | string; message?: string; name?: string };
  const status = typeof anyErr?.status === 'number' ? anyErr.status : undefined;
  const message = anyErr?.message || (err instanceof Error ? err.message : 'Gemini request failed.');
  const lower = message.toLowerCase();

  if (
    status === 401 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key')
  ) {
    return { kind: 'invalid_key', status, message };
  }

  if (
    status === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit') ||
    lower.includes('quota')
  ) {
    return { kind: 'rate_limit', status: status ?? 429, message };
  }

  if (
    status === 404 ||
    lower.includes('not_found') ||
    lower.includes('is not found') ||
    lower.includes('no longer available') ||
    lower.includes('not supported for generatecontent')
  ) {
    return { kind: 'model_unavailable', status: status ?? 404, message };
  }

  if (
    status === 503 ||
    status === 500 ||
    status === 502 ||
    status === 504 ||
    anyErr?.name === 'AbortError' ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('timeout') ||
    lower.includes('aborted')
  ) {
    return { kind: 'transient', status: status ?? 503, message };
  }

  return { kind: 'other', status, message };
}

/**
 * Multi-model router that distributes voice parsing requests across multiple Gemini
 * models with sliding-window RPM budgeting, round-robin rotation, and automatic
 * cooldown failover on 429/503/404 responses.
 */
export class GeminiModelRouter {
  private models: string[];
  private maxLocalRpm: number;
  private windowMs: number;
  private cursor = 0;
  private recentCalls = new Map<string, number[]>();
  private cooldownUntil = new Map<string, number>();

  constructor(
    models: string[],
    options: { maxLocalRpm?: number; windowMs?: number } = {},
  ) {
    this.models = models.length > 0 ? [...models] : [...DEFAULT_VOICE_MODELS];
    this.maxLocalRpm = options.maxLocalRpm ?? MAX_LOCAL_RPM_PER_MODEL;
    this.windowMs = options.windowMs ?? RATE_LIMIT_WINDOW_MS;
  }

  private pruneCalls(model: string, now: number): number[] {
    const cutoff = now - this.windowMs;
    const active = (this.recentCalls.get(model) || []).filter((ts) => ts > cutoff);
    this.recentCalls.set(model, active);
    return active;
  }

  getOrderedCandidates(now = Date.now()): string[] {
    const n = this.models.length;
    const start = this.cursor % n;
    this.cursor = (this.cursor + 1) % n;

    const rotated = Array.from({ length: n }, (_, i) => this.models[(start + i) % n]);

    const healthyUnderCap: Array<{ model: string; count: number; order: number }> = [];
    const healthyOverCap: Array<{ model: string; count: number; order: number }> = [];
    const coolingDown: Array<{ model: string; until: number; order: number }> = [];

    rotated.forEach((model, order) => {
      const until = this.cooldownUntil.get(model) ?? 0;
      if (until > now) {
        coolingDown.push({ model, until, order });
        return;
      }
      const calls = this.pruneCalls(model, now).length;
      if (calls < this.maxLocalRpm) {
        healthyUnderCap.push({ model, count: calls, order });
      } else {
        healthyOverCap.push({ model, count: calls, order });
      }
    });

    healthyUnderCap.sort((a, b) => a.count - b.count || a.order - b.order);
    healthyOverCap.sort((a, b) => a.count - b.count || a.order - b.order);
    coolingDown.sort((a, b) => a.until - b.until || a.order - b.order);

    const primary = [
      ...healthyUnderCap.map((x) => x.model),
      ...healthyOverCap.map((x) => x.model),
    ];

    // If every model is currently in cooldown, fall back to the one closest to expiry
    return primary.length > 0 ? primary : coolingDown.slice(0, 2).map((x) => x.model);
  }

  recordAttempt(model: string, now = Date.now()): void {
    const active = this.pruneCalls(model, now);
    active.push(now);
    this.recentCalls.set(model, active);
  }

  recordFailure(model: string, kind: GeminiFailureKind, now = Date.now()): void {
    if (kind === 'rate_limit') {
      this.cooldownUntil.set(model, now + COOLDOWN_429_MS);
    } else if (kind === 'transient') {
      this.cooldownUntil.set(model, now + COOLDOWN_503_MS);
    } else if (kind === 'model_unavailable') {
      this.cooldownUntil.set(model, now + COOLDOWN_UNAVAILABLE_MS);
    }
  }
}

const defaultRouter = new GeminiModelRouter(
  parseVoiceModelPool(process.env.GEMINI_VOICE_MODELS, process.env.GEMINI_VOICE_MODEL),
);

/**
 * Calls Gemini across a multi-model pool on the server to extract a strictly typed
 * JSON intent and entities from Hindi, Hinglish, or English voice transcriptions,
 * spreading RPM across models and failing over automatically on 429/503/404.
 * Gemini NEVER executes SQL, NEVER writes to DB, and NEVER computes final totals.
 */
async function extractVoiceIntentWithGemini(
  text: string,
  preferredLanguage: 'Hindi' | 'English' | 'Hinglish',
  productNames: string[],
  customerNames: string[],
): Promise<ParsedVoiceIntent> {
  const ai = createGeminiClient();

  const systemInstruction = `You are DukaanMitra's strict voice intent parser for Indian kirana shops.
Extract ONLY the user's intent and entities into JSON.
Never invent prices, stock levels, or balances.
Recognize Hindi, Hinglish, and English commands.
Examples:
- "Aaj 10 Maggi bechi hain, sale add kar do" -> intent: CREATE_SALE, product_query: "Maggi", quantity: 10
- "5 kilo chawal bike" -> intent: CREATE_SALE, product_query: "chawal", quantity: 5
- "50 kilo chawal ka stock add karo" -> intent: ADD_STOCK, product_query: "chawal", quantity: 50
- "Maggi ka stock kitna bacha hai?" -> intent: CHECK_STOCK, product_query: "Maggi"
- "Ramesh ne 500 rupaye udhaar liye" -> intent: ADD_KHATA_CREDIT, customer_query: "Ramesh", amount: 500
- "Ramesh ne 200 rupaye wapas kar diye" -> intent: RECORD_KHATA_PAYMENT, customer_query: "Ramesh", amount: 200
- "Aaj ki total sale kitni hui?" -> intent: GET_TODAY_SALES
- "Jo products kam stock mein hain unki list dikhao" -> intent: GET_LOW_STOCK
- "Kitna udhaar baaki hai?" -> intent: GET_KHATA_SUMMARY

Known products in this shop: ${productNames.slice(0, 60).join(', ') || 'None'}
Known customers in this shop: ${customerNames.slice(0, 60).join(', ') || 'None'}
Preferred language: ${preferredLanguage}`;

  const candidates = defaultRouter.getOrderedCandidates();
  let lastFailure: { kind: GeminiFailureKind; status?: number; message: string } | null = null;

  for (const model of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
    defaultRouter.recordAttempt(model);

    try {
      const response = await ai.models.generateContent({
        model,
        contents: text,
        config: {
          abortSignal: controller.signal,
          httpOptions: { timeout: GEMINI_TIMEOUT_MS },
          systemInstruction,
          ...(model.startsWith('gemini-4') ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              intent: {
                type: Type.STRING,
                enum: [...ALLOWLISTED_VOICE_INTENTS],
              },
              detected_language: {
                type: Type.STRING,
                enum: ['Hindi', 'Hinglish', 'English'],
              },
              product_query: { type: Type.STRING, nullable: true },
              customer_query: { type: Type.STRING, nullable: true },
              quantity: { type: Type.NUMBER, nullable: true },
              amount: { type: Type.NUMBER, nullable: true },
              payment_method: {
                type: Type.STRING,
                enum: ['cash', 'UPI', 'card', 'credit', 'other'],
                nullable: true,
              },
              notes: { type: Type.STRING, nullable: true },
              confidence: { type: Type.NUMBER },
            },
            required: ['intent', 'detected_language', 'confidence'],
          },
        },
      });

      const rawText = (response.text || '').trim();
      if (!rawText) {
        throw new AppError(502, 'GEMINI_EMPTY_RESPONSE', 'Gemini returned an empty intent response.');
      }

      return JSON.parse(rawText) as ParsedVoiceIntent;
    } catch (err) {
      const classified = classifyGeminiError(err);
      lastFailure = classified;
      if (classified.kind === 'invalid_key') {
        throw new AppError(502, 'GEMINI_INVALID_KEY', 'GEMINI_API_KEY is invalid or unauthorized.');
      }
      defaultRouter.recordFailure(model, classified.kind);
      console.warn(`[geminiVoice] Model ${model} failed (${classified.kind}); trying next candidate.`);
    } finally {
      clearTimeout(timer);
    }
  }

  if (lastFailure?.kind === 'rate_limit' || lastFailure?.kind === 'transient') {
    throw new AppError(
      429,
      'GEMINI_RATE_LIMITED',
      'AI voice models are temporarily busy or rate-limited. Please wait a few seconds and try again.',
    );
  }

  throw new AppError(
    502,
    'AI_PARSE_ERROR',
    lastFailure?.message || 'Unable to parse voice command across available Gemini models.',
  );
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export interface VoiceCommandExecutionOutput {
  command: VoiceCommandRecord;
  reply: string;
  status: VoiceCommandRecord['execution_status'];
  requires_confirmation?: boolean;
  confirmation_prompt?: string;
  verified_data?: Record<string, unknown>;
}

/**
 * End-to-end voice command pipeline:
 * 1) Receive transcribed text
 * 2) Parse intent/entities via Gemini structured JSON
 * 3) Validate against real PostgreSQL shop inventory & customers
 * 4) Clarify if ambiguous or request confirmation if high-impact
 * 5) Execute ONLY allowlisted backend/DB atomic operation
 * 6) Persist execution status in voice_commands
 * 7) Return natural-language reply grounded 100% in verified DB results
 */
export async function processVoiceCommand(
  auth: AuthContext,
  shop: Shop,
  input: {
    text: string;
    language: 'Hindi' | 'English' | 'Hinglish';
    idempotencyKey?: string;
    confirmed?: boolean;
  },
): Promise<VoiceCommandExecutionOutput> {
  const [products, customers] = await Promise.all([
    dataService.listProducts(auth, shop.id),
    dataService.listCustomers(auth, shop.id),
  ]);

  let parsed: ParsedVoiceIntent;
  try {
    parsed = await extractVoiceIntentWithGemini(
      input.text,
      input.language,
      products.map((p) => p.name),
      customers.map((c) => c.name),
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to parse voice command with Gemini.';
    const failedRecord = await dataService.logVoiceCommand(auth, {
      shop_id: shop.id,
      user_id: auth.userId,
      original_text: input.text,
      detected_language: input.language,
      interpreted_intent: 'UNKNOWN',
      extracted_entities: {},
      execution_status: 'failed',
      execution_result: { reply: message },
      error_message: message,
    });
    if (err instanceof AppError) throw err;
    throw new AppError(502, 'AI_PARSE_ERROR', `${message} (logged as ${failedRecord.id})`);
  }

  const safety = evaluateVoiceSafetyGate(parsed, {
    products,
    customers,
    confirmed: input.confirmed,
  });

  if (safety.action === 'clarify') {
    const reply = safety.clarification_question || 'Kripya thoda aur detail batayein.';
    const record = await dataService.logVoiceCommand(auth, {
      shop_id: shop.id,
      user_id: auth.userId,
      original_text: input.text,
      detected_language: parsed.detected_language || input.language,
      interpreted_intent: parsed.intent,
      extracted_entities: parsed as unknown as Record<string, unknown>,
      execution_status: 'clarification_needed',
      execution_result: { reply },
      error_message: null,
    });
    return { command: record, reply, status: 'clarification_needed' };
  }

  if (safety.action === 'confirm') {
    const prompt = safety.reason || 'Please confirm this financial operation.';
    const record = await dataService.logVoiceCommand(auth, {
      shop_id: shop.id,
      user_id: auth.userId,
      original_text: input.text,
      detected_language: parsed.detected_language || input.language,
      interpreted_intent: parsed.intent,
      extracted_entities: parsed as unknown as Record<string, unknown>,
      execution_status: 'confirmation_required',
      execution_result: { reply: prompt, estimated_impact_amount: safety.estimated_impact_amount },
      error_message: null,
    });
    return {
      command: record,
      reply: prompt,
      status: 'confirmation_required',
      requires_confirmation: true,
      confirmation_prompt: prompt,
    };
  }

  if (safety.action === 'reject') {
    const msg = safety.reason || 'This action is not permitted.';
    const record = await dataService.logVoiceCommand(auth, {
      shop_id: shop.id,
      user_id: auth.userId,
      original_text: input.text,
      detected_language: parsed.detected_language || input.language,
      interpreted_intent: parsed.intent,
      extracted_entities: parsed as unknown as Record<string, unknown>,
      execution_status: 'failed',
      execution_result: { reply: msg },
      error_message: msg,
    });
    return { command: record, reply: msg, status: 'failed' };
  }

  // Execute ONLY the allowlisted backend operation and verify database confirmation
  try {
    let reply = '';
    let verifiedData: Record<string, unknown> = {};
    let isDuplicate = false;

    switch (parsed.intent) {
      case 'CREATE_SALE': {
        const product = products.find((p) => p.id === safety.matched_product_id)!;
        const paymentMethod = parsed.payment_method || 'cash';
        const paymentStatus = paymentMethod === 'credit' ? 'unpaid' : 'paid';
        const result = await dataService.createSale(auth, shop.id, {
          customer_id: safety.matched_customer_id ?? null,
          items: [{ product_id: product.id, quantity: parsed.quantity! }],
          discount: 0,
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          notes: `Voice: ${input.text}`,
          idempotency_key: input.idempotencyKey,
        });
        isDuplicate = result.duplicate;
        const updatedProduct = await dataService.getProduct(auth, shop.id, product.id);
        verifiedData = {
          sale_id: result.sale.id,
          sale_number: result.sale.sale_number,
          total_amount: result.sale.total_amount,
          remaining_stock: updatedProduct.stock_quantity,
          duplicate: isDuplicate,
        };
        reply = isDuplicate
          ? `Ye sale (${result.sale.sale_number}) pehle hi record ho chuki hai. Duplicate entry roka gaya.`
          : `Sale recorded successfully (#${result.sale.sale_number}). ${parsed.quantity} ${product.unit} ${product.name} sold for ${formatInr(result.sale.total_amount)}. Remaining stock: ${updatedProduct.stock_quantity} ${product.unit}.`;
        break;
      }

      case 'ADD_STOCK': {
        const product = products.find((p) => p.id === safety.matched_product_id)!;
        const result = await dataService.adjustProductStock(
          auth,
          shop.id,
          product.id,
          parsed.quantity!,
          input.idempotencyKey,
        );
        isDuplicate = result.duplicate;
        verifiedData = {
          product_id: result.product.id,
          new_stock: result.product.stock_quantity,
          unit: result.product.unit,
          duplicate: isDuplicate,
        };
        reply = isDuplicate
          ? `Ye stock update pehle hi apply ho chuka hai. Current stock of ${result.product.name} is ${result.product.stock_quantity} ${result.product.unit}.`
          : `${parsed.quantity} ${result.product.unit} ${result.product.name} successfully added. Current stock is ${result.product.stock_quantity} ${result.product.unit}.`;
        break;
      }

      case 'CHECK_STOCK': {
        const product = await dataService.getProduct(auth, shop.id, safety.matched_product_id!);
        verifiedData = {
          product_id: product.id,
          name: product.name,
          stock_quantity: product.stock_quantity,
          low_stock_threshold: product.low_stock_threshold,
          unit: product.unit,
        };
        const statusNote =
          product.stock_quantity <= 0
            ? ' (Out of stock!)'
            : product.stock_quantity <= product.low_stock_threshold
              ? ` (Low stock — min ${product.low_stock_threshold} ${product.unit})`
              : '';
        reply = `${product.name} ka current stock ${product.stock_quantity} ${product.unit} hai${statusNote}.`;
        break;
      }

      case 'ADD_KHATA_CREDIT': {
        const customer = customers.find((c) => c.id === safety.matched_customer_id)!;
        const result = await dataService.recordKhata(auth, shop.id, {
          customer_id: customer.id,
          transaction_type: 'CREDIT',
          amount: parsed.amount!,
          description: parsed.notes || 'Udhaar (voice)',
          reference_sale_id: null,
          idempotency_key: input.idempotencyKey,
        });
        isDuplicate = result.duplicate;
        verifiedData = {
          customer_id: customer.id,
          outstanding_balance: result.outstanding_balance,
          duplicate: isDuplicate,
        };
        reply = isDuplicate
          ? `Ye udhaar entry pehle hi record ho chuki hai. ${customer.name} ka balance ${formatInr(result.outstanding_balance)} hai.`
          : `${formatInr(result.transaction.amount)} credit added for ${customer.name}. Outstanding balance is ${formatInr(result.outstanding_balance)}.`;
        break;
      }

      case 'RECORD_KHATA_PAYMENT': {
        const customer = customers.find((c) => c.id === safety.matched_customer_id)!;
        const result = await dataService.recordKhata(auth, shop.id, {
          customer_id: customer.id,
          transaction_type: 'PAYMENT',
          amount: parsed.amount!,
          description: parsed.notes || 'Payment received (voice)',
          reference_sale_id: null,
          idempotency_key: input.idempotencyKey,
        });
        isDuplicate = result.duplicate;
        verifiedData = {
          customer_id: customer.id,
          outstanding_balance: result.outstanding_balance,
          duplicate: isDuplicate,
        };
        reply = isDuplicate
          ? `Ye payment pehle hi record ho chuki hai. ${customer.name} ka remaining balance ${formatInr(result.outstanding_balance)} hai.`
          : `${formatInr(result.transaction.amount)} payment recorded for ${customer.name}. Remaining balance is ${formatInr(result.outstanding_balance)}.`;
        break;
      }

      case 'GET_TODAY_SALES': {
        const summary = await dataService.getDashboardSummary(auth, shop.id, 1);
        verifiedData = {
          today_sales: summary.today_sales,
          today_transactions: summary.today_transactions,
        };
        reply = `Aaj ki total sale ${formatInr(summary.today_sales)} hui hai (${summary.today_transactions} transactions).`;
        break;
      }

      case 'GET_LOW_STOCK': {
        const lowItems = await dataService.listLowStockProducts(auth, shop.id);
        verifiedData = {
          count: lowItems.length,
          items: lowItems.map((p) => ({ name: p.name, stock: p.stock_quantity, unit: p.unit })),
        };
        if (lowItems.length === 0) {
          reply = 'Sabhi products ka stock adequate hai. Koi low-stock alert nahi hai.';
        } else {
          const listStr = lowItems
            .slice(0, 6)
            .map((p) => `${p.name} (${p.stock_quantity} ${p.unit})`)
            .join(', ');
          reply = `${lowItems.length} products kam stock mein hain: ${listStr}.`;
        }
        break;
      }

      case 'GET_KHATA_SUMMARY': {
        const summary = await dataService.getDashboardSummary(auth, shop.id, 7);
        verifiedData = {
          outstanding_khata: summary.outstanding_khata,
          pending_customers_count: summary.pending_customers_count,
        };
        reply = `Total outstanding Khata ${formatInr(summary.outstanding_khata)} hai (${summary.pending_customers_count} customers pending).`;
        break;
      }

      default:
        throw new AppError(400, 'UNSUPPORTED_INTENT', 'Unsupported voice command intent.');
    }

    const status = isDuplicate ? 'duplicate' : 'executed';
    const record = await dataService.logVoiceCommand(auth, {
      shop_id: shop.id,
      user_id: auth.userId,
      original_text: input.text,
      detected_language: parsed.detected_language || input.language,
      interpreted_intent: parsed.intent,
      extracted_entities: parsed as unknown as Record<string, unknown>,
      execution_status: status,
      execution_result: { reply, ...verifiedData },
      error_message: null,
    });

    return {
      command: record,
      reply,
      status,
      verified_data: verifiedData,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Database operation failed.';
    const record = await dataService.logVoiceCommand(auth, {
      shop_id: shop.id,
      user_id: auth.userId,
      original_text: input.text,
      detected_language: parsed.detected_language || input.language,
      interpreted_intent: parsed.intent,
      extracted_entities: parsed as unknown as Record<string, unknown>,
      execution_status: 'failed',
      execution_result: { reply: errMsg },
      error_message: errMsg,
    });
    return {
      command: record,
      reply: `Operation complete nahi ho paya: ${errMsg}`,
      status: 'failed',
    };
  }
}

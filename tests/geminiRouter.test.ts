import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyGeminiError,
  DEFAULT_VOICE_MODELS,
  GeminiModelRouter,
  parseVoiceModelPool,
} from '../server/lib/geminiVoice.ts';

test('parseVoiceModelPool supports env override, single priority model, and deduplication', () => {
  assert.deepEqual(parseVoiceModelPool(), [...DEFAULT_VOICE_MODELS]);
  assert.deepEqual(
    parseVoiceModelPool('gemini-3.6-flash, gemini-3.8-flash, gemini-3.6-flash'),
    ['gemini-3.6-flash', 'gemini-3.8-flash'],
  );
  const withSingle = parseVoiceModelPool(undefined, 'gemini-3.8-flash');
  assert.equal(withSingle[0], 'gemini-3.8-flash');
  assert.equal(new Set(withSingle).size, withSingle.length);
});

test('GeminiModelRouter distributes requests across models and avoids rate-limited models', () => {
  const router = new GeminiModelRouter(['m1', 'm2', 'm3'], { maxLocalRpm: 2, windowMs: 60_000 });
  const t0 = 1_000_000;

  // Spread across m1 -> m2 -> m3 on consecutive requests
  const firstPick = router.getOrderedCandidates(t0)[0];
  router.recordAttempt(firstPick, t0);
  const secondPick = router.getOrderedCandidates(t0 + 100)[0];
  router.recordAttempt(secondPick, t0 + 100);
  const thirdPick = router.getOrderedCandidates(t0 + 200)[0];
  router.recordAttempt(thirdPick, t0 + 200);

  assert.deepEqual(new Set([firstPick, secondPick, thirdPick]), new Set(['m1', 'm2', 'm3']));

  // Mark m1 rate-limited; it should be excluded while m2 and m3 remain available
  router.recordFailure('m1', 'rate_limit', t0 + 300);
  const afterRateLimit = router.getOrderedCandidates(t0 + 400);
  assert.equal(afterRateLimit.includes('m1'), false);
  assert.equal(afterRateLimit.length, 2);

  // After cooldown expires (65s+), m1 returns cleanly
  const afterCooldown = router.getOrderedCandidates(t0 + 70_000);
  assert.equal(afterCooldown.includes('m1'), true);
});

test('classifyGeminiError distinguishes 429 rate limits, 503 transient errors, 404s, and 401 invalid keys', () => {
  assert.equal(classifyGeminiError({ status: 429, message: 'RESOURCE_EXHAUSTED' }).kind, 'rate_limit');
  assert.equal(classifyGeminiError({ status: 503, message: 'high demand' }).kind, 'transient');
  assert.equal(classifyGeminiError({ status: 404, message: 'models/foo is not found' }).kind, 'model_unavailable');
  assert.equal(classifyGeminiError({ status: 401, message: 'API_KEY_INVALID' }).kind, 'invalid_key');
});

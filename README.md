# DukaanMitra (दुकानमित्र) 🏪🎙️

> **Next-Generation Voice-First AI Kirana Management System**  
> *Transforming Indian retail through conversational AI (Hindi, Hinglish, English), atomic ledger transactions, and real-time business intelligence.*

[![TypeScript](https://img.shields.io/badge/TypeScript-7.0%2B-blue?logo=typescript)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.3-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4.21-lightgrey?logo=express)](https://expressjs.com/)
[![PostgreSQL & Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_15%2B-3ECF8E?logo=supabase)](https://supabase.com/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-4_Hydrogen-8E75B2?logo=google)](https://ai.google.dev/)
[![Tests](https://img.shields.io/badge/Tests-Node.js_Native_Test_Runner-success)](https://nodejs.org/)

---

## 📑 Table of Contents

1. [Executive Overview](#-executive-overview)
2. [Key Value Propositions & Features](#-key-value-propositions--features)
3. [System Architecture](#-system-architecture)
   - [High-Level Architecture Diagram](#high-level-architecture-diagram)
   - [Voice Processing Pipeline](#voice-processing-pipeline)
   - [Dual Execution Modes (Demo vs Supabase)](#dual-execution-modes-demo-vs-supabase)
4. [Folder & Directory Structure](#-folder--directory-structure)
   - [Full Project Tree](#full-project-tree)
   - [Detailed Module Walkthrough](#detailed-module-walkthrough)
5. [Database Architecture & Data Model](#-database-architecture--data-model)
   - [Entity-Relationship Diagram](#entity-relationship-diagram)
   - [Database Schemas & Tables](#database-schemas--tables)
   - [PostgreSQL Triggers & Stored Procedures](#postgresql-triggers--stored-procedures)
   - [Row-Level Security (RLS) Policies](#row-level-security-rls-policies)
6. [Voice Assistant & Safety Gate Specification](#-voice-assistant--safety-gate-specification)
   - [Supported Intent Taxonomy](#supported-intent-taxonomy)
   - [Strict Guardrail & Validation Rules](#strict-guardrail--validation-rules)
7. [REST API Documentation](#-rest-api-documentation)
   - [Endpoints Summary](#endpoints-summary)
   - [Idempotency & Concurrency Guarantees](#idempotency--concurrency-guarantees)
8. [Domain Logic & Financial Precision](#-domain-logic--financial-precision)
9. [Getting Started & Local Development](#-getting-started--local-development)
   - [Prerequisites](#prerequisites)
   - [Installation Steps](#installation-steps)
   - [Environment Variables](#environment-variables)
   - [Running the App](#running-the-app)
   - [Running the Test Suite](#running-the-test-suite)
10. [Deployment Guide](#-deployment-guide)
11. [Roadmap](#-roadmap)
12. [License & Acknowledgments](#-license--acknowledgments)

---

## 🌟 Executive Overview

In India, over **12 million Kirana (corner grocery) stores** form the backbone of everyday retail commerce. Despite rapid digitization through UPI payments, the daily operational lifecycle of a Kirana store remains manual, fragmented, and vulnerable to errors:

* **Pen-and-paper Bahi-Khata (ledger books)** lead to uncollected debts, missing bills, and lost revenue.
* **Peak rush hours** make typing into conventional desktop or mobile POS software impossible while managing queues of customers.
* **Language barriers**: Most retail billing software is strictly in English with steep learning curves, ignoring the natural Hindi and Hinglish dialects spoken across Indian markets.
* **Complex inventory reconciliation**: Overstocking perishables leads to spoilage, while stock-outs of high-demand essentials lead to immediate revenue loss.

**DukaanMitra (दुकानमित्र)** is engineered to solve these exact friction points. It is a **voice-first, AI-augmented shop operating system** built specifically for Indian retail merchants. Merchants can speak naturally into their phone, tablet, or counter laptop in **Hindi, Hinglish, or English**, and DukaanMitra handles the rest: creating sales bills, updating stock levels, managing customer udhaar (credit) ledgers, logging operational expenses, and alerting the merchant when stock runs low.

---

## 🚀 Key Value Propositions & Features

### 1. 🎙️ Multilingual Voice-First Command Center
* **Natural Conversational Processing**: Handles colloquial Hindi and Hinglish commands such as:
  * *"Aaj 10 Maggi bechi hain, sale add kar do"* (Creates a sale for 10 units of Maggi)
  * *"Ramesh ne 500 rupaye udhaar liye"* (Records ₹500 credit in Ramesh's Khata)
  * *"50 kilo chawal ka stock add karo"* (Restocks 50 kg of rice)
  * *"Kitna udhaar baaki hai?"* (Fetches total outstanding Khata balances)
  * *"Kam stock wale products dikhao"* (Lists low-stock inventory alerts)
* **Dual Feedback Loop**: Visual interactive interface + browser-native Speech Synthesis (Text-to-Speech) with customizable playback speeds (0.8x, 1.0x, 1.2x).
* **Push-to-Talk & Keyboard Support**: One-click microphone toggle or natural text input for loud shop environments.

### 2. 🛡️ Dual-Layer Voice Safety Gate (Zero-Hallucination Guarantee)
* **Decoupled LLM Architecture**: Google Gemini 4 Hydrogen is used exclusively for structured intent and entity extraction.
* **Strict SQL & Write Barrier**: Gemini **never** writes directly to PostgreSQL, **never** generates unvalidated SQL, and **never** invents prices or customer balances.
* **High-Impact Confirmation Safeguards**: Any command involving more than ₹2,000 or customer credit exceeding ₹500 requires explicit merchant confirmation before database commitment.
* **Conversational Clarifications**: If an item name or customer match is ambiguous, DukaanMitra proactively asks clarifying questions rather than guessing.

### 3. ⚡ Rapid Point of Sale (POS) Billing Counter
* Real-time product search with SKU and barcode support.
* Single-click customer attachment for instant credit billing.
* Authoritative server-side price computation: client-side price overrides are strictly rejected.
* Support for multiple tender modes: **Cash**, **UPI** (PhonePe, Google Pay, Paytm), **Card**, **Credit (Khata)**, and **Other**.
* Instant bill receipt rendering with print support and transaction history.

### 4. 📒 Digital Khata (Customer Udhaar Book)
* Automatic customer balance tracking computed from an immutable ledger of `CREDIT` and `PAYMENT` transactions.
* **One-Click WhatsApp Reminders**: Generates formatted, polite payment reminder messages pre-filled with the customer's balance and shop details.
* Customer profile management with phone number, transaction timeline, and running balance calculation.

### 5. 📦 Intelligent Inventory & Restock Automation
* Real-time stock decrement upon sale execution with atomic row-level locking (`FOR UPDATE`).
* Low-stock warnings and out-of-stock badges based on merchant-configured thresholds.
* **Algorithmic Restocking Suggestions**: Dynamic calculation of optimal replenishment orders based on sales velocity and safety stock buffers.

### 6. 💸 Expense Logging & Cashflow Tracking
* Track daily shop overheads: Shop Rent, Electricity, Supplier Payments, Logistics, Staff Salaries, and Miscellaneous expenses.
* Net cash collection reconciliations: (Cash Sales + Khata Cash Recoveries) minus Daily Cash Expenses.

### 7. 📈 Business Intelligence & Real-Time Analytics
* Interactive visualization via **Recharts**:
  * 7-day, 14-day, and 30-day revenue trends.
  * Payment method breakdown (Cash vs UPI vs Credit).
  * Top-selling products by quantity and revenue.
  * Estimated Gross Profit calculation based on historical purchase price snapshots.

### 8. 🔄 Dual Backend Execution Engine
* **Supabase Cloud Mode**: Production-ready enterprise architecture powered by managed PostgreSQL, Row-Level Security (RLS), and JWT Auth.
* **In-Memory Demo Workspace**: Instant, zero-credential evaluation mode pre-seeded with authentic Indian retail items (Tata Salt, Aashirvaad Atta, Fortune Mustard Oil, Amul Butter, Maggi Noodles) and realistic Khata ledgers.

---

## 🏗️ System Architecture

### High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Client ["Client Tier (Browser / PWA)"]
        UI["React 19 + Tailwind v4 UI"]
        SpeechIn["Web Speech API (Speech Recognition)"]
        SpeechOut["Browser Web Speech (Synthesis TTS)"]
        Router["Client Navigation (App.tsx Shell)"]
    end

    subgraph Server ["Server Tier (Node.js / Express / TypeScript)"]
        App["Express 4 App (app.ts)"]
        Cors["Strict CORS & Security Middleware"]
        AuthMiddleware["Auth Middleware (requireAuth, requireShop)"]
        ApiRouter["REST API Router (routes/api.ts)"]
        
        subgraph Services ["Application & Domain Services"]
            VoiceEngine["Gemini Voice Engine (geminiVoice.ts)"]
            SafetyGate["Voice Safety Gate (domainLogic.ts)"]
            DomainLogic["Paise-Precision Calculator (domainLogic.ts)"]
            Validation["Zod Request Schemas (validation.ts)"]
            DataService["Unified Data Service (dataService.ts)"]
        end
    end

    subgraph AI ["AI Intelligence Layer"]
        GeminiAPI["Google Gemini 4 Hydrogen (@google/genai)"]
    end

    subgraph Data ["Storage Tier (Dual Mode)"]
        DemoStore["In-Memory Store (demoStore.ts)\n*Zero Config / Testing*"]
        SupabaseDB["Supabase PostgreSQL 15+\n*Atomic Functions & RLS*"]
    end

    SpeechIn -->|Transcribed Audio| UI
    UI -->|HTTP Requests / Auth Bearer| App
    App --> Cors --> AuthMiddleware --> ApiRouter
    ApiRouter --> Validation --> DataService
    
    ApiRouter -->|Voice Audio Text| VoiceEngine
    VoiceEngine -->|Strict Schema Prompt| GeminiAPI
    GeminiAPI -->|Structured JSON Intent| VoiceEngine
    VoiceEngine --> SafetyGate
    SafetyGate -->|Validated Operation| DataService
    
    DataService -->|Demo Mode| DemoStore
    DataService -->|Production Mode| SupabaseDB
    
    DataService --> DomainLogic
    DataService -->|Verified State| ApiRouter
    ApiRouter -->|JSON Response| UI
    UI -->|Natural Speech Output| SpeechOut
```

---

### Voice Processing Pipeline

The voice interaction in DukaanMitra is architected around the **Zero-Trust AI Principle**. Large Language Models are prone to hallucinations, precision drift, and unpredictable outputs. In financial retail, an error in balance deduction or sale recording is catastrophic. DukaanMitra isolates the AI completely from the persistence layer.

```mermaid
sequenceDiagram
    autonumber
    actor Merchant as Shop Owner (Kirana Merchant)
    participant UI as React Frontend (VoiceAssistantView)
    participant Server as Express Server (/api/voice/command)
    participant Gemini as Google Gemini 4 Hydrogen
    participant Gate as Voice Safety Gate (Domain Logic)
    participant DB as PostgreSQL (Supabase / Atomic RPC)

    Merchant->>UI: Speaks: "Aaj Ramesh ne 500 ka udhaar liya"
    UI->>UI: SpeechRecognition captures Hindi/Hinglish text
    UI->>Server: POST /api/voice/command { text, language: "Hinglish", idempotencyKey }
    
    Server->>DB: Fetch active product & customer directory for shop
    DB-->>Server: Return known names (Ramesh Kumar, Maggi, etc.)
    
    Server->>Gemini: generateContent(systemPrompt, knownEntities, userText)
    Note over Gemini: ThinkingLevel: LOW<br/>Response MIME: application/json<br/>Strict JSON Schema Validation
    Gemini-->>Server: { intent: "ADD_KHATA_CREDIT", customer_query: "Ramesh", amount: 500 }
    
    Server->>Gate: evaluateVoiceSafetyGate(parsedIntent, context)
    Note over Gate: Checks entity fuzzy match,<br/>checks amount limits (>₹500 requires confirm),<br/>validates customer ownership
    
    alt Needs Confirmation (e.g., Credit > ₹500)
        Gate-->>Server: action: "confirm", reason: "Confirm credit of ₹500 for Ramesh Kumar?"
        Server-->>UI: { status: "confirmation_required", confirmation_prompt: "..." }
        UI-->>Merchant: Visual confirmation dialog + TTS voice prompt
        Merchant->>UI: Clicks "Confirm"
        UI->>Server: POST /api/voice/command { confirmed: true, ... }
    end

    Server->>DB: CALL record_khata_transaction_atomic(shop_id, customer_id, 'CREDIT', 500.00)
    Note over DB: Atomically records ledger entry,<br/>updates balance, enforces RLS
    DB-->>Server: Transaction committed, running balance: ₹1,850.00
    
    Server->>DB: INSERT INTO voice_commands (audit log)
    Server-->>UI: 200 OK: "Ramesh Kumar ke khate mein ₹500 udhaar darj ho gaya. Naya balance ₹1,850 hai."
    UI-->>Merchant: Displays success badge & speaks natural confirmation
```

---

### Dual Execution Modes (Demo vs Supabase)

DukaanMitra is designed with a **pluggable storage architecture** through `dataService.ts`:

| Aspect | Zero-Config Demo Mode (`demoStore.ts`) | Production Supabase Mode (`supabase.ts`) |
| :--- | :--- | :--- |
| **Trigger Condition** | `SUPABASE_URL` or `SUPABASE_ANON_KEY` is not set or set to dummy value. | Valid `SUPABASE_URL` and `SUPABASE_ANON_KEY` configured in environment. |
| **Data Persistence** | In-Memory thread-safe JavaScript store with clone-on-write semantics. | Supabase PostgreSQL 15+ persistent relational tables. |
| **Initial Seed Data** | Pre-seeded Sharma Kirana Store with 12 popular Indian products and 4 customers. | Populated via `seed.sql` migration or upon initial merchant shop onboarding. |
| **Authentication** | Demo session token bypass (`demo-session-token`) with mock merchant profile. | Supabase Auth (JWT bearer tokens, email/password or phone auth). |
| **Security Layer** | Simulated tenant isolation checks in memory. | Native PostgreSQL Row-Level Security (RLS) policies evaluated at database level. |
| **Transactions** | JavaScript synchronous atomic updates with rollback simulation. | True ACID SQL transactions using `BEGIN ... COMMIT` and stored procedures. |

---

## 📁 Folder & Directory Structure

### Full Project Tree

```
dukaanmitra/
└── DukaanMItra/
    ├── .aistudio/                          # AI Studio project descriptors & state
    │   └── artifacts/
    │       └── brain/
    │           └── ece43925-.../           # Workspace session metadata
    ├── api/                                # Serverless wrapper entry points
    │   └── index.mjs                       # Vercel Serverless Function export
    ├── public/                             # Static frontend public assets
    │   ├── assets/                         # SVG icons, branding & image files
    │   └── favicon.svg                     # Application favicon
    ├── server/                             # Node.js Express Backend Service
    │   ├── lib/                            # Core backend logic & services
    │   │   ├── dataService.ts              # Unified data abstraction (Demo vs Supabase)
    │   │   ├── demoStore.ts                # In-memory realistic Kirana dataset
    │   │   ├── domainLogic.ts              # Integer-paise math, safety gates & restock algorithms
    │   │   ├── geminiVoice.ts              # Gemini 4 Hydrogen structured intent pipeline
    │   │   ├── supabase.ts                 # Supabase client pool & environment checker
    │   │   ├── supabaseDemo.ts             # Ephemeral demo user generator for live Supabase
    │   │   └── validation.ts               # Zod validation schemas for all inputs
    │   ├── middleware/                     # Express middlewares
    │   │   └── auth.ts                     # JWT authentication & shop ownership validator
    │   ├── routes/                         # Express REST API routes
    │   │   └── api.ts                      # Route controllers for all CRUD & Voice endpoints
    │   └── app.ts                          # Express application factory & security headers
    ├── src/                                # Frontend React Application (SPA)
    │   ├── components/                     # Feature-specific view components
    │   │   ├── AnalyticsView.tsx           # Charts, revenue trends, top items & profit KPIs
    │   │   ├── AuthScreen.tsx              # Login, Registration & Password recovery
    │   │   ├── DashboardView.tsx           # Main merchant cockpit, daily metrics & alerts
    │   │   ├── ExpensesView.tsx            # Daily overhead logging & expense category charts
    │   │   ├── InventoryView.tsx           # Stock management, low stock badges & replenishment
    │   │   ├── KhataView.tsx               # Udhaar ledger, payment entries & WhatsApp reminders
    │   │   ├── LandingPage.tsx             # Marketing showcase, demo launcher & feature list
    │   │   ├── Layout.tsx                  # Sidebar navigation, top header, status pills
    │   │   ├── SalesView.tsx               # POS checkout, product catalog, cart & receipts
    │   │   ├── SettingsView.tsx            # Shop profile, theme toggle, API keys status
    │   │   └── VoiceAssistantView.tsx      # Push-to-talk orb, speech transcript & audit log
    │   ├── contexts/                       # React Context Providers
    │   │   └── AuthContext.tsx             # Auth state, session lifecycle & shop switching
    │   ├── lib/                            # Client-side utility functions
    │   │   ├── api.ts                      # Typed HTTP client communicating with backend
    │   │   ├── format.ts                   # INR currency formatting, Indian dates, initials
    │   │   └── supabase.ts                 # Browser Supabase JS client instantiation
    │   ├── types/                          # Shared TypeScript domain contracts
    │   │   └── dukaan.ts                   # Models for Shop, Product, Sale, Khata, etc.
    │   ├── App.tsx                         # Top-level shell & view orchestrator
    │   ├── index.css                       # Tailwind CSS directives & global resets
    │   └── main.tsx                        # DOM mount entry point
    ├── supabase/                           # Supabase Database Migrations & Config
    │   ├── migrations/                     # Production SQL migrations
    │   │   ├── 20261128000001_initial_schema.sql         # Tables, constraints & indexes
    │   │   ├── 20261128000002_rls_policies.sql           # Multi-tenant RLS policies
    │   │   ├── 20261128000003_functions_and_views.sql    # Atomic stored procedures & views
    │   │   └── 20261128000004_grants.sql                 # Permissions & role grants
    │   ├── config.toml                     # Supabase CLI local development configuration
    │   └── seed.sql                        # Demonstration seed dataset for local testing
    ├── tests/                              # Automated Test Suite (Native Node.js Test Runner)
    │   ├── api.integration.test.ts         # Full HTTP API route tests with live Express server
    │   ├── domainLogic.test.ts             # Unit tests for financial math, safety & restock
    │   └── sqlValidation.test.ts           # DDL & SQL syntax static checks
    ├── .gitignore                          # Git exclusions (node_modules, dist, .env)
    ├── bun.lock                            # Bun lockfile
    ├── index.html                          # Single Page Application HTML root
    ├── metadata.json                       # AI Studio project capabilities manifest
    ├── package.json                        # NPM package configuration & scripts
    ├── README.md                           # Comprehensive documentation (this file)
    ├── server.ts                           # Server execution entry point (Vite Dev / Prod Static)
    ├── tsconfig.json                       # TypeScript compiler configuration
    ├── vercel.json                         # Vercel edge deployment configuration
    └── vite.config.ts                      # Vite build configuration with Tailwind plugin
```

---

### Detailed Module Walkthrough

#### 1. Backend Server Modules (`server/`)
* **`server.ts`**: The execution entrypoint. In development mode (`process.env.NODE_ENV !== 'production'`), it mounts Vite middlewares into Express for instant Hot Module Replacement (HMR). In production mode, it serves precompiled static assets from `dist/` and falls back to `index.html` for client routing.
* **`server/app.ts`**: Express application factory. Configures strict CORS policies (restricting access to authorized origins), security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`), JSON body parsers with payload size caps, and mounts `/api` routes.
* **`server/middleware/auth.ts`**: Extracts `Authorization: Bearer <token>` headers. Detects whether the token is a standard Supabase Auth JWT or the in-memory `DEMO_ACCESS_TOKEN`. Populates `req.auth` with user metadata and verifies multi-tenant shop access via `requireShop`.
* **`server/routes/api.ts`**: Houses 20+ REST endpoints covering authentication, shop profile, inventory, POS sales, digital Khata, expenses, analytics, and voice intent processing.
* **`server/lib/dataService.ts`**: The central data access layer. Implements dynamic dispatch: if Supabase credentials exist, queries PostgreSQL; otherwise, reads and mutates the in-memory `demoStore.ts`.
* **`server/lib/domainLogic.ts`**: Pure mathematical calculations. Contains integer-paise financial arithmetic to avoid floating-point drift, safety stock restocking algorithms, and the Voice Safety Gate logic.
* **`server/lib/geminiVoice.ts`**: Connects to `@google/genai` targeting the `gemini-4-hydrogen` model. Enforces a strict JSON Schema returning only allowlisted intents and extracted entities.
* **`server/lib/validation.ts`**: Zod validation schemas guarding every route against invalid input types, negative monetary amounts, negative stock, or SQL injection vectors.

#### 2. Frontend Client Modules (`src/`)
* **`src/App.tsx`**: Top-level application shell. Reads authentication state and toggles between the public `LandingPage`, `AuthScreen`, and the authenticated merchant cockpit.
* **`src/contexts/AuthContext.tsx`**: Provides global authentication and shop state across the component tree. Handles token storage in `localStorage`, demo mode entry, password updates, and session expiration.
* **`src/components/DashboardView.tsx`**: The main landing cockpit for the shopkeeper. Surfaces quick revenue stats, pending Khata balances, inventory warnings, and one-click voice suggestion pills.
* **`src/components/VoiceAssistantView.tsx`**: The centerpiece voice UI. Contains the animated voice orb, push-to-talk mic trigger, audio wave effects, real-time transcription, confirmation prompt modals, and historical voice command logs.
* **`src/components/SalesView.tsx`**: Fast POS billing counter. Supports typing product queries, choosing units (kg, pkt, litre), attaching customers, adding discounts, and printing receipts.
* **`src/components/KhataView.tsx`**: Customer credit ledger book. Displays each customer's outstanding balance, running ledger transactions, and provides a direct button to send pre-formatted WhatsApp reminders.
* **`src/components/InventoryView.tsx`**: Complete stock catalog with low-stock badges, quick quantity adjustments (+ / - buttons), search filters, and automatic restock suggestion order generators.
* **`src/components/ExpensesView.tsx`**: Operational expense tracker categorized into Rent, Utilities, Suppliers, Logistics, Staff, and Other.
* **`src/components/AnalyticsView.tsx`**: Visual reports utilizing Recharts for daily revenue, sales count, payment mode distribution, and gross margin analysis.
* **`src/components/SettingsView.tsx`**: Merchant configuration for shop details, preferred language (Hindi, Hinglish, English), currency, theme (light/dark), and system status check.

---

## 🗄️ Database Architecture & Data Model

### Entity-Relationship Diagram

```mermaid
erDiagram
    PROFILES ||--o{ SHOPS : "owns"
    SHOPS ||--o{ PRODUCTS : "stocks"
    SHOPS ||--o{ CUSTOMERS : "serves"
    SHOPS ||--o{ SALES : "records"
    SHOPS ||--o{ KHATA_TRANSACTIONS : "tracks"
    SHOPS ||--o{ EXPENSES : "logs"
    SHOPS ||--o{ VOICE_COMMANDS : "audits"
    SHOPS ||--o{ IDEMPOTENCY_KEYS : "guards"

    CUSTOMERS ||--o{ SALES : "purchases"
    CUSTOMERS ||--o{ KHATA_TRANSACTIONS : "owes/pays"

    SALES ||--|{ SALE_ITEMS : "contains"
    PRODUCTS ||--o{ SALE_ITEMS : "referenced_in"
    SALES ||--o| KHATA_TRANSACTIONS : "generates_credit"

    PROFILES {
        uuid id PK "auth.users FK"
        text full_name
        text phone
        text email
        timestamptz created_at
        timestamptz updated_at
    }

    SHOPS {
        uuid id PK
        uuid owner_id FK "profiles.id"
        text shop_name
        text address
        text phone
        text preferred_language "Hindi | English | Hinglish"
        text currency "INR"
        timestamptz created_at
        timestamptz updated_at
    }

    PRODUCTS {
        uuid id PK
        uuid shop_id FK "shops.id"
        text name
        text description
        text category
        text sku UK
        text barcode
        numeric purchase_price "Cost price"
        numeric selling_price "Retail price"
        numeric stock_quantity "Available stock"
        numeric low_stock_threshold "Alert level"
        text unit "pkt | kg | litre | pcs"
        timestamptz created_at
        timestamptz updated_at
    }

    CUSTOMERS {
        uuid id PK
        uuid shop_id FK "shops.id"
        text name
        text phone
        text address
        timestamptz created_at
        timestamptz updated_at
    }

    SALES {
        uuid id PK
        uuid shop_id FK "shops.id"
        uuid customer_id FK "customers.id nullable"
        text sale_number "Unique bill no."
        numeric total_amount "Authoritative final amount"
        numeric discount "Discount applied"
        text payment_method "cash | UPI | card | credit | other"
        text payment_status "paid | partially_paid | unpaid"
        text notes
        timestamptz created_at
    }

    SALE_ITEMS {
        uuid id PK
        uuid sale_id FK "sales.id"
        uuid shop_id FK "shops.id"
        uuid product_id FK "products.id"
        text product_name_snapshot "Historical name"
        numeric quantity "Sold quantity"
        numeric unit_price "Selling price snapshot"
        numeric purchase_price_snapshot "Cost price snapshot"
        numeric subtotal "quantity * unit_price"
        timestamptz created_at
    }

    KHATA_TRANSACTIONS {
        uuid id PK
        uuid shop_id FK "shops.id"
        uuid customer_id FK "customers.id"
        text transaction_type "CREDIT | PAYMENT"
        numeric amount "Transaction value"
        text description "Reason or bill ref"
        uuid reference_sale_id FK "sales.id nullable"
        timestamptz created_at
    }

    EXPENSES {
        uuid id PK
        uuid shop_id FK "shops.id"
        text title
        text category "Rent | Electricity | Supplier | Staff | Other"
        numeric amount
        text description
        date expense_date
        timestamptz created_at
        timestamptz updated_at
    }

    VOICE_COMMANDS {
        uuid id PK
        uuid shop_id FK "shops.id"
        uuid user_id FK "profiles.id"
        text original_text "Spoken transcript"
        text detected_language "Hindi | Hinglish | English"
        text interpreted_intent "Allowlisted intent"
        jsonb extracted_entities "Entities extracted"
        text execution_status "executed | confirmation_required | failed"
        jsonb execution_result "Result or reply message"
        text error_message
        timestamptz created_at
    }

    IDEMPOTENCY_KEYS {
        uuid id PK
        uuid shop_id FK "shops.id"
        text operation
        text idempotency_key UK
        jsonb response_payload
        timestamptz created_at
    }
```

---

### Database Schemas & Tables

1. **`profiles`**: Linked 1:1 with Supabase `auth.users`. Contains user name, phone, email, and timestamps.
2. **`shops`**: Represents the Kirana store. All data tables reference `shop_id` to guarantee clean multi-tenant isolation.
3. **`products`**: Inventory catalog. Contains check constraints ensuring prices and stock levels are never negative (`selling_price >= 0`, `stock_quantity >= 0`).
4. **`customers`**: Store directory for regular patrons.
5. **`sales` & `sale_items`**: The financial transactional core. `sale_items` captures snapshots of product name and purchase price at the exact moment of sale so historical profit analytics remain immutable even if the product's catalog price changes later.
6. **`khata_transactions`**: Append-only ledger recording every credit extension (`CREDIT`) and payment settlement (`PAYMENT`). Balance is derived dynamically to prevent synchronization discrepancies.
7. **`expenses`**: Merchant overhead tracking.
8. **`voice_commands`**: Comprehensive audit trail of every voice interaction, parsed parameters, execution status, and safety checks.
9. **`idempotency_keys`**: Prevents duplicate charge execution when mobile networks retry failed HTTP POST requests.

---

### PostgreSQL Triggers & Stored Procedures

DukaanMitra shifts all critical financial and inventory transactions from the client into ACID-compliant PostgreSQL functions located in `supabase/migrations/20261128000003_functions_and_views.sql`:

#### 1. `create_sale_atomic`
* **Row-Level Locking**: Executes `SELECT ... FOR UPDATE` on all affected `products` rows in ascending ID order to prevent concurrent deadlocks.
* **Stock Verification**: Verifies that `available_stock >= requested_quantity`.
* **Authoritative Price Computation**: Multiplies quantity by the database's current `selling_price`, calculates total gross and applies discount server-side.
* **Automatic Inventory Decrement**: Subtracts quantity directly inside the transaction.
* **Automatic Khata Posting**: If `payment_method = 'credit'`, immediately inserts a matching `CREDIT` row into `khata_transactions`.
* **Idempotency Caching**: Saves the result payload to `idempotency_keys` inside the same commit.

#### 2. `record_khata_transaction_atomic`
* Inserts a transaction into `khata_transactions`.
* Computes the new running balance dynamically and returns it in the response payload.

#### 3. `adjust_stock_atomic`
* Allows incrementing (restock) or decrementing (spoilage/damage) inventory with validation preventing negative final stock.

#### 4. `customer_khata_balances` (SQL View)
* A high-performance SQL view defined with `WITH (security_invoker = true)` that aggregates total credit, total payments, and computes:
  $$\text{outstanding\_balance} = \sum(\text{CREDIT}) - \sum(\text{PAYMENT})$$

#### 5. `get_dashboard_analytics`
* Computes daily sales, transactions count, cash collected, pending Khata balances, low-stock counts, and top 5 products in a single database round-trip.

---

### Row-Level Security (RLS) Policies

Every single table in DukaanMitra has PostgreSQL Row-Level Security enabled. Multi-tenancy is verified via the security helper function:

```sql
CREATE OR REPLACE FUNCTION public.is_shop_owner(lookup_shop_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.shops
    WHERE id = lookup_shop_id AND owner_id = auth.uid()
  );
$$;
```

RLS policies guarantee that even if a malicious user attempts to forge a request with another shop's ID, PostgreSQL rejects the operation at the engine level with zero rows returned or a permission denied error.

---

## 🎙️ Voice Assistant & Safety Gate Specification

### Supported Intent Taxonomy

The Gemini 4 Hydrogen model is constrained via strict schema to recognize only the following nine allowlisted intents:

| Intent Identifier | Description | Required / Extracted Entities | Example Voice Command |
| :--- | :--- | :--- | :--- |
| `CREATE_SALE` | Records a new product sale & adjusts stock | `product_query`, `quantity`, `payment_method`, `customer_query` | *"5 kilo chawal becha cash mein"* |
| `ADD_STOCK` | Restocks inventory for an existing product | `product_query`, `quantity` | *"10 packet Maggi stock mein jodo"* |
| `CHECK_STOCK` | Inquires current inventory level of an item | `product_query` | *"Tata Namak ka stock kitna hai?"* |
| `ADD_KHATA_CREDIT` | Records credit borrowed by a customer | `customer_query`, `amount` | *"Ramesh ne 300 rupaye udhaar liye"* |
| `RECORD_KHATA_PAYMENT`| Records debt repayment by a customer | `customer_query`, `amount` | *"Ramesh ne 300 rupaye wapas diye"* |
| `GET_TODAY_SALES` | Inquires total sales & revenue today | None | *"Aaj ki total bikri kitni hui?"* |
| `GET_LOW_STOCK` | Requests list of products below threshold | None | *"Kaunse items khatam hone wale hain?"* |
| `GET_KHATA_SUMMARY` | Inquires total shop udhaar outstanding | None | *"Market mein kitna udhaar phasa hai?"* |
| `RECORD_EXPENSE` | Logs a daily operational expenditure | `amount`, `notes` | *"Bijli ka bill 1200 rupaye bhara"* |

---

### Strict Guardrail & Validation Rules

The `evaluateVoiceSafetyGate` function in `server/lib/domainLogic.ts` executes before any state change:

1. **Entity Resolution**:
   * Product names and customer names are matched against known database records using case-insensitive substring and token matching.
   * If an entity cannot be identified, the assistant prompts: *"Kripya product ka sahi naam batayein"* (Clarification Needed).
2. **Negative and Zero Value Guards**:
   * Quantities and amounts must be finite numbers $> 0$. Commands with negative or null values are rejected immediately.
3. **High-Impact Financial Confirmation Gate**:
   * Any `CREATE_SALE` where estimated value exceeds **₹2,000**.
   * Any `ADD_KHATA_CREDIT` exceeding **₹500**.
   * Any `RECORD_KHATA_PAYMENT` exceeding **₹2,000**.
   * Any `RECORD_EXPENSE` exceeding **₹1,000**.
   * *Behavior*: The API responds with `status: "confirmation_required"` and does not touch the database until the merchant confirms via UI modal or voice confirmation.
4. **Audit Trail**: Every interaction (success, clarification, confirmation, or failure) is immutably logged into `voice_commands` with execution time and error messages.

---

## 📡 REST API Documentation

### Endpoints Summary

Base URL: `/api`  
All authenticated requests must include `Authorization: Bearer <token>` in the header.

| Category | Method | Endpoint | Description | Idempotency |
| :--- | :--- | :--- | :--- | :---: |
| **System** | `GET` | `/health` | Check server status, Supabase readiness & Gemini key configuration | No |
| **Auth** | `POST`| `/auth/demo` | Launch in-memory demo session or provision Supabase demo user | No |
| **Profile**| `GET` | `/profile` | Retrieve authenticated merchant profile | No |
| | `PUT` | `/profile` | Update profile information (name, phone) | No |
| **Shop** | `GET` | `/shop` | Retrieve current shop details | No |
| | `POST`| `/shop` | Create initial shop during onboarding | No |
| | `PUT` | `/shop` | Update shop settings (name, language, currency) | No |
| **Products**| `GET` | `/products` | List all inventory products | No |
| | `POST`| `/products` | Create a new inventory product | Yes |
| | `PUT` | `/products/:id` | Update product details | No |
| | `POST`| `/products/:id/adjust-stock`| Manually adjust stock count (restock/damage) | Yes |
| | `DELETE`| `/products/:id` | Remove a product from catalog | No |
| **Sales** | `GET` | `/sales` | Retrieve recent sales history (query: `limit`) | No |
| | `POST`| `/sales` | Atomically execute a sale transaction & update stock | Yes |
| **Khata** | `GET` | `/khata` | Get complete Khata overview and customer balances | No |
| | `GET` | `/khata/:customerId` | Get ledger transaction history for specific customer | No |
| | `POST`| `/khata/transaction` | Record credit extension or payment settlement | Yes |
| | `POST`| `/customers` | Create a new customer record | No |
| | `PUT` | `/customers/:id` | Update customer contact details | No |
| **Expenses**| `GET` | `/expenses` | List shop expenses (query: `days`) | No |
| | `POST`| `/expenses` | Log a new operational expense | Yes |
| | `DELETE`| `/expenses/:id` | Delete an expense entry | No |
| **Analytics**| `GET`| `/analytics` | Retrieve KPI metrics, sales charts, top items (query: `days`) | No |
| **Voice** | `POST`| `/voice/command` | Parse transcribed voice command and execute action | Yes |
| | `GET` | `/voice/history` | Retrieve past voice command audit history | No |

---

### Idempotency & Concurrency Guarantees

Indian retail environments often suffer from unstable mobile network connectivity. If a shopkeeper submits a sale and the network drops before receiving the response, an automatic retry could double-charge inventory or credit.

DukaanMitra implements **Idempotency Protection** on all state-modifying endpoints:
* Merchants can send an `X-Idempotency-Key: <unique-uuid-or-timestamp>` header (or supply it in the JSON body).
* The backend inspects `idempotency_keys` in PostgreSQL or the in-memory demo store.
* If a duplicate key is detected, the database does not re-execute the business logic; instead, it immediately returns the original response payload with `duplicate: true`.

---

## 💰 Domain Logic & Financial Precision

### Integer-Paise Precision Arithmetic

JavaScript's standard 64-bit binary floating-point representation (`IEEE-754`) is notorious for rounding errors:
$$0.1 + 0.2 = 0.30000000000000004$$

In a retail accounting system handling thousands of transactions, fractional paise errors compound quickly into balance discrepancies.

DukaanMitra's `domainLogic.ts` guarantees absolute precision:
1. All monetary values are immediately converted into integer **Paise** ($1\text{ Rupee} = 100\text{ Paise}$) during calculations:
   $$\text{paise} = \text{Math.round}((\text{amount} + \epsilon) \times 100)$$
2. All operations (subtotals, discounts, running balances, gross profits) are calculated using pure integer arithmetic.
3. Quantities with fractional units (e.g., $1.25\text{ kg}$ of sugar) are rounded to $3$ decimal places using:
   $$\text{qty} = \text{Math.round}((\text{qty} + \epsilon) \times 1000) / 1000$$

### Algorithmic Replenishment Formula

When stock falls below threshold, DukaanMitra dynamically computes the recommended order quantity:

$$\text{Order Qty} = \max\left(2 \times \text{Threshold} - \text{Current Stock},\; \text{Threshold}\right)$$

This guarantees that a restock order covers lead-time consumption and restores the shelf to a healthy safety stock margin.

---

## 🛠️ Getting Started & Local Development

### Prerequisites

Ensure you have the following installed on your development workstation:
* **Node.js**: `v20.x` or `v22.x` (LTS recommended)
* **npm**: `v10.x+` (or **Bun** `v1.1+`)
* **Git**
* *(Optional)* **Supabase CLI** if developing migrations locally.

---

### Installation Steps

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/dukaanmitra.git
   cd dukaanmitra/DukaanMItra
   ```

2. **Install project dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` or `.env.local` file in the root of `DukaanMItra/`:
   ```bash
   cp .env.example .env
   ```
   *(Or create `.env` manually with the template provided below).*

---

### Environment Variables

| Variable | Description | Required? | Default / Example |
| :--- | :--- | :---: | :--- |
| `PORT` | Local HTTP server port | Optional | `3000` |
| `NODE_ENV` | Runtime environment (`development` \| `production`) | Optional | `development` |
| `GEMINI_API_KEY` | Google AI Studio API key for voice intent parsing | **Required for Voice** | `AIzaSy...` |
| `SUPABASE_URL` | Supabase project URL | Optional *(Uses Demo Mode if empty)* | `https://xyzcompany.supabase.co` |
| `SUPABASE_ANON_KEY` | Supabase public anonymous API key | Optional *(Uses Demo Mode if empty)* | `eyJhbGciOi...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase elevated key (for demo user provisioning) | Optional | `eyJhbGciOi...` |
| `ALLOWED_ORIGINS` | Comma-separated list of authorized CORS origins | Optional | `http://localhost:3000,http://localhost:5173` |

> [!TIP]
> **Zero-Config Evaluation**: If you leave `SUPABASE_URL` and `SUPABASE_ANON_KEY` blank, DukaanMitra automatically starts in **Demo Mode**. You can click "Try Interactive Demo" on the landing page and immediately test the entire system without setting up a database!

---

### Running the App

#### Development Mode (with Hot Module Replacement)
```bash
npm run dev
```
Open your browser and navigate to:
```
http://localhost:3000
```

#### Production Build & Execution
```bash
# 1. Build the frontend client bundle
npm run build

# 2. Start the production Express server
npm run start
```

---

### Running the Test Suite

DukaanMitra includes a comprehensive test suite built with Node.js's native test runner (`node:test`) and assertion library (`node:assert/strict`):

```bash
npm test
```

#### What the Test Suite Validates:
1. **`domainLogic.test.ts`**:
   * Pure integer paise calculations for sales subtotals and discounts.
   * Duplicate item merging in POS carts.
   * Voice Safety Gate authorization and confirmation thresholds.
   * Restock quantity algorithms.
2. **`api.integration.test.ts`**:
   * Spins up a real, ephemeral Express HTTP server on a random port.
   * Tests health checks, authentication rejections (401), invalid JSON payloads (400).
   * Validates idempotency headers and duplicate sale prevention.
   * Exercises product creation, POS checkout, Khata ledger entries, and expense tracking.
3. **`sqlValidation.test.ts`**:
   * Static analysis of SQL migration files to guarantee idempotent DDL, valid RLS policies, and trigger definitions.

---

## 🚢 Deployment Guide

### Deploying to Vercel

DukaanMitra is configured for Vercel deployment out-of-the-box via `vercel.json` and `api/index.mjs`:

1. Push your repository to GitHub.
2. Import the project into your **Vercel Dashboard**.
3. Configure Environment Variables in Vercel Project Settings:
   * `GEMINI_API_KEY`: Your Gemini API key.
   * `SUPABASE_URL`: Your Supabase project URL.
   * `SUPABASE_ANON_KEY`: Your Supabase public anon key.
4. Set Build Command: `npm run build`
5. Set Output Directory: `dist`
6. Click **Deploy**.

---

### Deploying to Docker / Cloud Run / VPS

Create a `Dockerfile` in `DukaanMItra/`:
```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
COPY --from=builder /app/server.ts ./
EXPOSE 3000
CMD ["npx", "tsx", "server.ts"]
```

Build and run:
```bash
docker build -t dukaanmitra .
docker run -p 3000:3000 -e GEMINI_API_KEY="your-key" dukaanmitra
```

---

## 🗺️ Roadmap

- [ ] **Offline-First Synchronization (PWA + SQLite/IndexedDB)**: Allow full offline billing with automatic conflict-free synchronization when internet connectivity resumes.
- [ ] **WhatsApp Cloud API Integration**: Direct one-click automated dispatch of digital bills and monthly ledger statements to customer WhatsApp accounts.
- [ ] **Thermal Bluetooth Printer Support**: Direct ESC/POS printing support for standard 2-inch and 3-inch wireless receipt printers.
- [ ] **OCR Camera Bill Scanning**: Photograph paper supplier invoices and automatically populate inventory restocks using Gemini Vision.
- [ ] **Multi-Counter & Cashier RBAC**: Granular permissions allowing the shop owner to restrict employee access to profit margins and ledger deletions.

---

## 📄 License & Acknowledgments

This project is licensed under the **MIT License**.

### Special Acknowledgments
* **Google DeepMind & Google AI Studio** for the Gemini 4 Hydrogen model and developer platform.
* **Supabase** for PostgreSQL developer infrastructure and Row-Level Security.
* The hardworking **Kirana merchants of India**, who inspire every line of this codebase.

---

<div align="center">
  <sub>Built with ❤️ for Indian Retailers by the DukaanMitra Team.</sub>
</div>

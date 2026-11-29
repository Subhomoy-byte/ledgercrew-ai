<div align="center">

![LedgerCrew AI — Five specialist AI agents. One ledger.](docs/images/hero-banner.jpg)

# LedgerCrew AI

**A multi-agent AI financial back-office for Indian MSMEs** — five specialist agents read invoices, draft GST filings, chase overdue payments with tone guardrails, and forecast cash flow, coordinated by an Orchestrator.

[![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_&_RLS-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-B8791E?style=flat-square)](LICENSE)

[Quick Start](#-getting-started-local-setup) · [Architecture](#%EF%B8%8F-architecture--data-flow) · [Agent Crew](#-the-agent-crew) · [Commands](#-required-commands) · [Implementation Status](#-implementation-status)

</div>

---

## Why LedgerCrew AI

Over **60M+ Indian MSMEs** spend hours every month sorting receipts for GST, following up awkwardly with late-paying clients, and guessing whether incoming receivables will cover upcoming payroll. Existing invoicing tools digitize records—they leave compliance checks, follow-ups, and cash-flow planning to the business owner.

**LedgerCrew AI** automates the follow-through using a coordinated crew of **5 specialist agents + 1 Orchestrator**, built on multi-tenant **Supabase Auth, PostgreSQL RLS, and Storage**, with a **"Ledger + Crew"** editorial UI (warm paper light mode & near-black `#07090A` dark mode).

---

## 🏗️ Architecture & Data Flow

![LedgerCrew AI Multi-Agent Architecture](docs/images/agent-architecture.jpg)

### Implemented Request, Auth, Database & Storage Flow

```mermaid
flowchart TD
    Browser["Browser (Next.js 15 App Router)"] -->|"Request"| MW["middleware.ts\n(@supabase/ssr session refresh + route guard)"]
    MW -->|"Public: /, /login, /api/*, /auth/*"| AuthUI["/login & /auth/callback\n(Email/Password + Google OAuth PKCE)"]
    MW -->|"Protected routes (requires session)"| Dash["(dashboard) Shell\n/dashboard, /profile, /ledger, /collections,\n/crew, /privacy, /resources, /settings"]

    AuthUI -->|"signUp / OAuth"| SupaAuth["Supabase Auth"]
    SupaAuth -->|"AFTER INSERT trigger:\nhandle_new_user()"| DB[("Supabase Postgres\npublic.businesses + public.profiles\n(RLS + column-level GRANTs)")]

    Dash -->|"/profile CRUD + GSTIN/PAN validation"| DB
    Dash -->|"/profile Avatar & Document Vault"| Store["Supabase Storage\navatars (public, 2MB) · documents (private, 10MB)"]
    Dash -->|"/settings deleteAccountAction()"| Admin["Service-Role Admin Client\n(server-only cleanup: Storage → Business → User)"]
```

### Multi-Tenant Database & Security Model

Derived from [`supabase/migrations/`](supabase/migrations/0001_core_schema.sql) and mapped in the project knowledge graph ([`graphify-out/GRAPH_REPORT.md`](graphify-out/GRAPH_REPORT.md)):

- **Auto-Provisioning Trigger (`0001` & `0003`):** Every new signup in `auth.users` fires `public.handle_new_user()`, creating a `businesses` row and an `'owner'` row in `profiles` inside a single `SECURITY DEFINER` transaction.
- **Recursion-Free Row-Level Security:** `public.current_business_id()` and `public.current_user_role()` (`SECURITY DEFINER STABLE`) isolate every row by `business_id`, restricting `businesses` mutations to `role = 'owner'`.
- **Column-Level Defense in Depth:** Default privileges are revoked from `anon` and `authenticated`; `authenticated` can only `SELECT` own-business rows and `UPDATE` safe descriptive columns (`name`, `gstin`, `pan`, `business_type`, `address`, `registration_number`, `full_name`, `phone`, `avatar_url`).
- **Database-Enforced Tax Rules (`0003_profile_rules.sql`):** Postgres `CHECK` constraints validate GSTIN format, PAN format, field lengths, and `substr(gstin, 3, 10) = pan`—mirrored client-side in [`apps/web/lib/profile-fields.ts`](apps/web/lib/profile-fields.ts) with mod-36 check-digit and GST state-code detection.
- **Scoped File Storage (`0002_storage.sql`):**
  - `avatars` bucket: public read, `2 MB` limit (`png`/`jpeg`/`webp`), write/delete restricted to `<userId>/`.
  - `documents` bucket: private, `10 MB` limit (`pdf`/`png`/`jpeg`/`webp`), access restricted to `<businessId>/` via `current_business_id()`, downloaded through `60s` signed URLs.

---

## 🤖 The Agent Crew

LedgerCrew AI is scoped to **5 specialist agents + 1 Orchestrator** (detailed in [`docs/PROJECT_DOCUMENTATION.md`](docs/PROJECT_DOCUMENTATION.md) and [`docs/ledgercrew-ai-prd.pdf`](docs/ledgercrew-ai-prd.pdf)):

| Badge | Agent | Responsibility | Planned Stack | Current Code Status |
| :---: | :--- | :--- | :--- | :--- |
| **`Or`** | **Orchestrator** | Plans agent execution order, holds shared state, streams reasoning, generates daily Business Brief & "Ask your crew" Q&A | LangGraph / CrewAI | UI drawer & mock replies built; [`agents/orchestrator/index.ts`](agents/orchestrator/index.ts) & [`agents/graph.ts`](agents/graph.ts) scaffolded |
| **`In`** | **Intake** | OCR-extracts vendor, amount, date, and GST/HSN fields from photos, PDFs, or WhatsApp forwards; handles multilingual STT | Claude API + Groq Whisper + Twilio Sandbox | UI traces built; [`agents/intake/index.ts`](agents/intake/index.ts) & [`process-invoice`](supabase/functions/process-invoice/index.ts) scaffolded |
| **`Co`** | **Compliance** | Classifies transactions, detects GSTIN/HSN mismatches, drafts filing-ready GSTR-1/3B returns, owns tax-deadline reminders | Claude API | UI traces & GST proof built; [`agents/compliance/index.ts`](agents/compliance/index.ts) scaffolded |
| **`Cl`** | **Collections** | **Generator** — drafts staged payment reminders (`polite → firm → final`) as invoices age | Groq / Gemini Flash + Resend + Twilio | Timeline UI built; [`agents/collections/index.ts`](agents/collections/index.ts) & [`send-reminder`](supabase/functions/send-reminder/index.ts) scaffolded |
| **`Gu`** | **Guardrail** | **Critic** — reviews every Collections draft for aggressive or risky tone before dispatch; enforces human-in-the-loop gate | Fast LLM critic | Critic timeline & approval queue UI built; [`agents/guardrail/index.ts`](agents/guardrail/index.ts) scaffolded |
| **`Ca`** | **Cash-flow** | Forecasts 30/60/90-day cash position, flags crunch windows, owns payment-date reminders (e.g., payroll) | Forecasting + rules | 7-week forecast chart & sparkline UI built; [`agents/cash-flow/index.ts`](agents/cash-flow/index.ts) scaffolded |

---

## 🚀 Getting Started (Local Setup)

### 1. Prerequisites

- **Node.js** `20+` and **npm**
- A **Supabase** project (free tier works: Postgres, Auth, Storage)

### 2. Install Dependencies

```bash
cd apps/web
npm install --no-audit --no-fund --legacy-peer-deps
```

### 3. Configure Environment Variables

Copy [`apps/web/.env.example`](apps/web/.env.example) to `apps/web/.env.local`:

```bash
# macOS / Linux
cp apps/web/.env.example apps/web/.env.local

# Windows (PowerShell)
Copy-Item apps/web/.env.example apps/web/.env.local
```

Fill in the keys from **Supabase Dashboard → Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
# Server-side only (required for account deletion in /settings)
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
```

> **Security:** Never prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`, and never commit `.env.local`.

### 4. Apply Database & Storage Migrations

Run the three SQL migrations in **Supabase → SQL Editor** in exact numerical order:

1. [`supabase/migrations/0001_core_schema.sql`](supabase/migrations/0001_core_schema.sql) — `businesses`, `profiles`, `handle_new_user()`, RLS & column grants
2. [`supabase/migrations/0002_storage.sql`](supabase/migrations/0002_storage.sql) — `avatars` and `documents` buckets + `storage.objects` policies
3. [`supabase/migrations/0003_profile_rules.sql`](supabase/migrations/0003_profile_rules.sql) — Owner-only business edit RLS, GSTIN/PAN `CHECK` constraints, hardened signup trigger

*(Optional for Google OAuth)*: Enable **Google** in **Supabase → Authentication → Providers** and add `http://localhost:3000/auth/callback` to your redirect URLs.

### 5. Run the Application

```bash
cd apps/web
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)**.

---

## 🛠️ Required Commands

Run all web commands from `apps/web/`:

| Command | Purpose | Notes |
|---|---|---|
| `npm run dev` | Start Next.js development server | Serves app at `http://localhost:3000` |
| `npm run build` | Build production Next.js bundle | Verifies server/client compilation |
| `npm run start` | Start production server | Requires `npm run build` first |
| `npx tsc --noEmit` | Run TypeScript typecheck (`strict: true`) | Passes cleanly across `apps/web` |
| `npm run lint` | Run `next lint` | Currently prompts for ESLint setup (no `.eslintrc.*` / `eslint.config.*` committed yet) |

### Knowledge Graph Commands (Optional)

A persistent Graphify knowledge graph of the codebase (`476` nodes, `703` edges, `60` communities) lives in `graphify-out/`:

```bash
# Query the knowledge graph from repo root
python -m graphify query "ProfilePage deleteAccount Supabase RLS"

# Refresh after code/doc changes
python -m graphify update .
```

---

## 📊 Implementation Status

| Route / Module | Implementation Status | Details |
| :--- | :--- | :--- |
| `/` (Landing) | **UI Built** | Vanta HALO hero, GSAP reveals, crew showcase, pricing cards |
| `/login` & `/auth/callback` | **Live (Supabase Auth)** | Email/password Server Actions, Google OAuth PKCE, open-redirect protection; WhatsApp button is a stub |
| `middleware.ts` | **Live (Supabase SSR)** | Cookie session refresh + default-deny route protection |
| `/profile` | **Live (Supabase DB + Storage)** | Personal, Business & GSTIN/PAN forms, avatar upload, private Document Vault with signed downloads |
| `/settings` | **Partial (Auth Live / Prefs Local)** | Real Sign-out & Service-Role Account Deletion (`DELETE` confirmation + Storage cleanup); Theme persists via `localStorage`; Automation/Notifications/Team are local UI |
| `/dashboard`, `/ledger`, `/collections`, `/crew`, `/resources`, `/privacy` | **UI Built (Demo Data)** | Full interactive UI, animations, and light/dark theme; awaiting live `invoices` / `agent_activity_log` tables |
| `/onboarding`, `/ledger/[invoiceId]`, `/cash-flow`, `/trust-score`, `/billing` | **Stubs** | Placeholder pages (`"coming in a later step."`) |
| `/api/agents/[agentName]`, `/api/webhooks/{whatsapp,payments}` | **Stubs (`501`)** | Return `{ status: "not implemented yet" }` |
| `agents/`, `integrations/`, `supabase/functions/`, `packages/shared-types/` | **Scaffolded (`0 B`)** | Directory layout ready for multi-agent runtime & Edge Functions |

---

## 📁 Repository Structure

```text
ledgercrew-ai/
├── apps/
│   └── web/                          # Next.js 15 + React 19 + TypeScript + Tailwind frontend
│       ├── app/
│       │   ├── (marketing)/page.tsx  # Landing page (/)
│       │   ├── (auth)/
│       │   │   ├── login/            # Email/password Server Actions + Google OAuth + Vanta/GSAP UI
│       │   │   └── onboarding/       # Stub
│       │   ├── (dashboard)/
│       │   │   ├── layout.tsx        # Sticky nav, GSAP tab indicator, theme toggle, duty strip
│       │   │   ├── dashboard/        # Hero brief, priority queue, chat drawer, live feed, gauge, calendar
│       │   │   ├── profile/          # Live Supabase profile/business/GST forms + avatar & document vault
│       │   │   ├── ledger/           # Invoice table (+ [invoiceId] stub)
│       │   │   ├── collections/      # Generator → Guardrail staged reminder timeline
│       │   │   ├── crew/             # 5-agent reasoning trace cards + 90-day forecast bars
│       │   │   ├── resources/        # Compliance Q&A, government portal links, GST breakdown
│       │   │   ├── privacy/          # DPDP Act 2023 draft privacy policy
│       │   │   ├── settings/         # Theme picker, automation prefs, real sign-out & account deletion
│       │   │   └── billing/, cash-flow/, trust-score/   # Stubs
│       │   ├── api/                  # agents/[agentName], webhooks/{payments,whatsapp} (501 stubs)
│       │   └── auth/callback/        # OAuth PKCE session exchange route
│       ├── lib/                      # Supabase clients (browser/server/admin), profile/GST rules, storage, deletion, theme
│       ├── middleware.ts             # Auth session refresh & protected route enforcement
│       └── .env.example              # Required Supabase environment variable template
├── supabase/
│   ├── migrations/                   # 0001_core_schema.sql, 0002_storage.sql, 0003_profile_rules.sql
│   └── functions/                    # daily-brief, heartbeat, process-invoice, send-reminder (scaffolds)
├── agents/                           # orchestrator, intake, compliance, collections, guardrail, cash-flow (scaffolds)
├── integrations/                     # whatsapp, email, gst, voice STT/TTS (scaffolds)
├── packages/shared-types/            # Shared TypeScript contracts (scaffold)
├── prototypes/                       # Original standalone HTML/GSAP/Vanta prototypes (app.html, landing.html)
├── docs/                             # PROJECT_DOCUMENTATION.md, PRD/docs PDFs, README images
└── graphify-out/                     # Persistent knowledge graph (graph.html, graph.json, GRAPH_REPORT.md)
```

---

## 🧰 Tech Stack

- **Frontend:** Next.js `15`, React `19`, TypeScript `5`, Tailwind CSS `3.4`, GSAP `3.15`, Three.js + Vanta.js (`HALO`), Google Fonts (`Fraunces`, `IBM Plex Sans`, `IBM Plex Mono`)
- **Backend & Storage (Active):** Supabase Auth (Email/Password + Google OAuth), Supabase PostgreSQL with RLS & column-level grants, Supabase Storage (`avatars` & `documents`)
- **Planned Agent & Integration Layer:** Supabase Edge Functions + `pgvector`, LangGraph / CrewAI, Claude API (OCR & compliance), Groq Whisper (STT) / Gemini Flash, Twilio WhatsApp Sandbox, Resend

---

## 📄 License

MIT — see [LICENSE](LICENSE).

# Graph Report - ledgercrew-ai  (2026-11-29)

## Corpus Check
- Corpus is ~35,956 words - fits in a single context window. You may not need a graph.

## Summary
- 476 nodes · 703 edges · 60 communities (18 shown, 42 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 69 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Profile Page & Validation
- API Stubs & Supabase Auth
- PRD Agent Architecture Spec
- Web Dependencies & Vanta
- Collections Crew & Resources
- Dashboard Nav & Settings
- Project Docs & Crew Spec
- Dashboard UI & Mock Data
- Storage Client & Path Rules
- Multi-Tenant Backend Blueprint
- TypeScript Config & Options
- Account Deletion & Cleanup
- HTML Prototype Interactivity
- Profile Section Form Hook
- Product Strategy & Origins
- Privacy Policy Page
- Vanta Type Declarations
- Design System & Prototypes
- Unused Login Types File
- Next.js Config
- Trust Score & Priorities
- Agent Audit & Reasoning
- Risks & Heartbeat Mitigation
- Setup Script Scaffold
- Avatars Bucket & Policies
- Per-Tenant Vector Memory
- PRD Open Questions
- Success Metrics Spec
- Prototype Ledger View

## God Nodes (most connected - your core abstractions)
1. `ProfilePage()` - 33 edges
2. `compilerOptions` - 16 edges
3. `SettingsPage()` - 13 edges
4. `next` - 12 edges
5. `react` - 12 edges
6. `LoginPage()` - 11 edges
7. `deleteAccount()` - 10 edges
8. `gsap` - 10 edges
9. `normalizeGst()` - 9 edges
10. `createClient()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `documents storage bucket` --shares_data_with--> `Intake Agent`  [INFERRED]
  supabase/migrations/0002_storage.sql → docs/ledgercrew-ai-documentation.pdf
- `businesses check constraints (length, GSTIN, PAN, GSTIN-PAN match)` --conceptually_related_to--> `Compliance Agent`  [INFERRED]
  supabase/migrations/0003_profile_rules.sql → docs/ledgercrew-ai-documentation.pdf
- `businesses RLS policies` --implements--> `Supabase Row-Level Security Multi-Tenancy`  [INFERRED]
  supabase/migrations/0001_core_schema.sql → docs/ledgercrew-ai-documentation.pdf
- `profiles RLS policies` --implements--> `Supabase Row-Level Security Multi-Tenancy`  [INFERRED]
  supabase/migrations/0001_core_schema.sql → docs/ledgercrew-ai-documentation.pdf
- `documents storage.objects RLS policies` --implements--> `Supabase Row-Level Security Multi-Tenancy`  [INFERRED]
  supabase/migrations/0002_storage.sql → docs/ledgercrew-ai-documentation.pdf

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Five-Agent Back-Office Crew & Orchestrator** — docs_project_documentation_orchestrator, docs_project_documentation_intake_agent, docs_project_documentation_compliance_agent, docs_project_documentation_collections_agent, docs_project_documentation_guardrail_agent, docs_project_documentation_cash_flow_agent [EXTRACTED 1.00]
- **Generator + Critic Collections & Human Approval Flow** — docs_project_documentation_collections_agent, docs_project_documentation_guardrail_agent, docs_project_documentation_human_in_loop, prototypes_app_collections_view [INFERRED 0.95]
- **Ledger + Crew Shared Visual Design System** — docs_project_documentation_design_system, prototypes_app_applytheme, prototypes_app_vanta_effect, prototypes_landing_design_tokens, prototypes_landing_hero [INFERRED 0.95]
- **Five-Agent Crew + Orchestrator Architecture** — docs_ledgercrew_ai_documentation_orchestrator, docs_ledgercrew_ai_documentation_intake_agent, docs_ledgercrew_ai_documentation_compliance_agent, docs_ledgercrew_ai_documentation_collections_agent, docs_ledgercrew_ai_documentation_guardrail_agent, docs_ledgercrew_ai_documentation_cashflow_agent [EXTRACTED 1.00]
- **Safe Collections Generator-Critic + HITL Flow** — docs_ledgercrew_ai_documentation_collections_agent, docs_ledgercrew_ai_documentation_guardrail_agent, docs_ledgercrew_ai_documentation_generator_critic_pattern, docs_ledgercrew_ai_documentation_hitl_toggle [EXTRACTED 1.00]
- **Supabase Multi-Tenant RLS & Defense-in-Depth Model** — supabase_migrations_0001_core_schema_businesses, supabase_migrations_0001_core_schema_profiles, supabase_migrations_0001_core_schema_current_business_id, supabase_migrations_0001_core_schema_column_privileges, supabase_migrations_0002_storage_documents_policies, supabase_migrations_0003_profile_rules_current_user_role, supabase_migrations_0003_profile_rules_update_own_business_policy [EXTRACTED 1.00]

## Communities (60 total, 42 thin omitted)

### Community 0 - "Profile Page & Validation"
Cohesion: 0.10
Nodes (49): CardHeader(), CONFIGURED, fileIcon(), formatDate(), initialsFor(), notReady(), ProfilePage(), handleDownload() (+41 more)

### Community 1 - "API Stubs & Supabase Auth"
Cohesion: 0.06
Nodes (30): GET(), readCredentials(), signInAction(), signUpAction(), AuthState, initialAuthState, CREW_INITIALS, FLOAT_POSITIONS (+22 more)

### Community 2 - "PRD Agent Architecture Spec"
Cohesion: 0.07
Nodes (40): Cash-flow Agent, Coding Agent Division of Labor, Collections Agent, Compliance Agent, Free-Tier Tech Stack, GST Auto-Draft (GSTR-1/3B), Guardrail Agent, Intake Agent (+32 more)

### Community 3 - "Web Dependencies & Vanta"
Cohesion: 0.06
Nodes (41): initVanta(), dependencies, next@^15.0.3, react-dom@^19.0.0, @supabase/supabase-js@^2.117.2, three@^0.186.0, vanta@^0.5.24, devDependencies (+33 more)

### Community 4 - "Collections Crew & Resources"
Cohesion: 0.06
Nodes (28): Stage, STAGES, Agent, AGENTS, CrewPage(), FORECAST_BARS, FORECAST_LABELS, Invoice (+20 more)

### Community 5 - "Dashboard Nav & Settings"
Cohesion: 0.11
Nodes (28): DashboardLayout(), toggleTheme(), DUTY, DutyDot(), TABS, AdminClient, adminDeps(), deleteAccountAction() (+20 more)

### Community 6 - "Project Docs & Crew Spec"
Cohesion: 0.09
Nodes (18): Cash-flow Agent, Collections Agent, Compliance Agent, GST Auto-Draft (Tier 1), Guardrail Agent, Intake Agent, Orchestrator, addEntry() Live Activity Simulator (+10 more)

### Community 7 - "Dashboard UI & Mock Data"
Cohesion: 0.10
Nodes (18): ACTIVITY_POOL, activityBoxClass, ActivityEntry, ActivityType, ATTN_ITEMS, AttnItem, botReplyFor(), CAL_DOT_CLASS (+10 more)

### Community 8 - "Storage Client & Path Rules"
Cohesion: 0.18
Nodes (20): handleAvatarChange(), AVATAR_BUCKET, AVATAR_MAX_BYTES, AVATAR_TYPES, avatarPathFromPublicUrl(), buildAvatarPath(), buildDocumentPath(), DocItem (+12 more)

### Community 9 - "Multi-Tenant Backend Blueprint"
Cohesion: 0.10
Nodes (14): Live Agent Reasoning Panel (Tier 1), billmatic (Prior Invoicing Project), Event-Driven Edge Function Orchestration, MedPilot AI (Prior OCR & Voice Project), Supabase Multi-Tenancy & RLS Architecture, Multilingual Voice Interface (Tier 3), Per-Tenant Agent Memory (pgvector), Crew View (+6 more)

### Community 10 - "TypeScript Config & Options"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 11 - "Account Deletion & Cleanup"
Cohesion: 0.27
Nodes (5): DbResult, deleteAccount(), DeletionDeps, DeletionResult, fail()

### Community 12 - "HTML Prototype Interactivity"
Cohesion: 0.25
Nodes (8): animateView(view), enterApp(), Login Screen (#loginScreen), switchTo(name), VANTA.HALO Login Backdrop (#vantaBg), Landing Hero & VANTA.HALO (#vantaHero), Landing Navigation, IntersectionObserver Scroll Reveal

### Community 14 - "Product Strategy & Origins"
Cohesion: 0.40
Nodes (4): billmatic, LedgerCrew AI, MedPilot AI, Multilingual Voice Interface

### Community 15 - "Privacy Policy Page"
Cohesion: 0.67
Nodes (3): PrivacyPage(), Section(), TOC

### Community 16 - "Vanta Type Declarations"
Cohesion: 0.50
Nodes (3): vanta/dist/vanta.halo.min, VantaEffect, VantaHaloOptions

### Community 17 - "Design System & Prototypes"
Cohesion: 0.50
Nodes (4): Ledger + Crew Design System, ledgercrew-landing.html, ledgercrew-ui-v2.html, Design & UX Requirements (13 Pages)

### Community 20 - "Trust Score & Priorities"
Cohesion: 0.67
Nodes (3): Cross-Business Trust/Risk Score, Privacy Policy & DPDP Act Rights, Prioritized Feature Requirements (P0/P1/P2)

## Knowledge Gaps
- **42 isolated node(s):** `billmatic (Prior Invoicing Project)`, `Cash-flow Agent`, `GST Auto-Draft (Tier 1)`, `Per-Tenant Agent Memory (pgvector)`, `Event-Driven Edge Function Orchestration` (+37 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 198 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **42 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Collections Crew & Resources` to `Profile Page & Validation`, `API Stubs & Supabase Auth`, `Web Dependencies & Vanta`, `Dashboard Nav & Settings`, `Dashboard UI & Mock Data`?**
  _High betweenness centrality (0.122) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `ProfilePage()` (e.g. with `normalizeBusiness()` and `normalizeGst()`) actually correct?**
  _`ProfilePage()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **What connects `billmatic (Prior Invoicing Project)`, `Cash-flow Agent`, `GST Auto-Draft (Tier 1)` to the rest of the system?**
  _42 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Profile Page & Validation` be split into smaller, more focused modules?**
  _Cohesion score 0.10030165912518854 - nodes in this community are weakly interconnected._
- **Why does `next` connect `API Stubs & Supabase Auth` to `Web Dependencies & Vanta`, `Dashboard Nav & Settings`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `API Stubs & Supabase Auth` be split into smaller, more focused modules?**
  _Cohesion score 0.061224489795918366 - nodes in this community are weakly interconnected._
- **Why does `gsap` connect `Collections Crew & Resources` to `API Stubs & Supabase Auth`, `Web Dependencies & Vanta`, `Dashboard Nav & Settings`, `Dashboard UI & Mock Data`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
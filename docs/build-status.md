# NexaCore AI — Build Status

Last updated: 2026-08-11 (Production readiness Phase 1 complete — real auth, error boundaries,
durable webhook idempotency; see "Production Readiness" section below. Phase 2, the actual live
deployment, is a guided runbook at `docs/production-deployment.md`, not yet executed.)

Legend: **DONE** · **IN PROGRESS** · **NOT STARTED** · **BLOCKED**

## Phase 0 — Repository Review
**DONE.** Built as a new, isolated Next.js 16 app (`nexacore-ai/`) inside the existing
`pyra-website` (Siesie Cleaning) worktree, per explicit user decision — does not touch or import
from the sibling app.

## Phase 1 — Foundation
**DONE**, including Supabase schema (moved up from originally NOT STARTED — see Phase 1.5 below).
- Next.js 16 (App Router, TypeScript strict, Turbopack), Tailwind v4, hand-rolled shadcn-style UI
  primitives (button/card/badge/input/textarea/label/separator/tabs/dialog).
- Domain types (`src/lib/types/domain.ts`), Zod schemas at trust boundaries
  (`src/lib/schemas/concierge.ts`).
- Provider interfaces + mock/internal implementations for Voice, Messaging, LLM, Calendar,
  Sales Scheduling, Human Handoff — **plus real implementations for LLM (Anthropic), Messaging
  and Voice webhooks (Telnyx), and Sales Scheduling (Cal.com)**, each activating automatically
  when its credentials are set (see `.env.example` and the per-provider `config.ts` files).
- The in-memory, globalThis-cached data store (`src/lib/demo-data/store.ts`) remains the
  **source of truth the dashboard reads from** even when Supabase is configured — see Phase 1.5.

## Phase 1.5 — Supabase (added this pass)
**PARTIAL — schema + write-through DONE and runtime-verified, dashboard read-path NOT STARTED.**
- `supabase/migrations/20260808000000_init_schema.sql`: full schema mirroring `domain.ts`
  (organizations, leads, calls, appointments, web_conversations, services, service areas,
  business hours, customers, sales_walkthroughs, callback_requests, knowledge_base_entries,
  webhook_events), RLS enabled on every tenant-scoped table with an `organization_members`-based
  policy helper, and a Postgres exclusion constraint preventing double-booked appointments at the
  database level (defense in depth on top of the application check).
- `src/lib/supabase/{client,server,config}.ts`: browser/server/admin Supabase clients following
  the current `@supabase/ssr` pattern, plus `isSupabaseConfigured()` feature detection.
- `src/lib/services/supabase-sync.ts`: best-effort write-through — new leads (concierge + contact
  form), web conversations, appointments, and calls sync to Postgres in addition to the demo store
  once Supabase is configured. Runtime-created IDs are now real UUIDs (`newId()` in `store.ts`)
  and the two seed organizations use fixed UUIDs so they match rows pushed by `npm run db:seed`.
- **Runtime-verified**: a real Supabase project (`nexacore-ai`, org Pyraclean, `us-east-1`) was
  created, the migration above was run against it via the SQL editor, and `npm run db:seed` pushed
  demo data successfully (all tables except `appointments`, which failed on the overlap-exclusion
  constraint — a pre-existing bug in the seed data's generated time windows, not a wiring issue;
  see "Known issues" below). A real lead created via the live P0 concierge scenario (see Phase 5)
  was confirmed present in the `leads` table with correct extracted fields.
- **NOT STARTED**: migrating the admin dashboard's reads off the demo store onto Supabase. This
  was scoped out as too large to do safely without a live project to test against — see
  `docs/architecture.md` for the reasoning. `scripts/seed-supabase.ts` pushes the same seed data
  into a real project once one exists.

## Phase 2 — Demo Data & Admin Dashboard
**DONE.**
- Seed data: 2 organizations (NexaCore Heating & Air — Charlotte, NC, US; NexaCore Plumbing
  Canada — Toronto, ON, CA), 16 services, 12 service areas, 24+ calls, 13+ leads, 8+ appointments,
  1 web conversation (the full signature scenario), 1 sales walkthrough.
- Dashboard: Overview (KPIs + recent calls + date range), Calls (list + detail with transcript/AI
  analysis/appointment/lead link), Leads (list + detail with **unified timeline**), Appointments,
  Web Conversations (list + detail with captured facts), Live Calls (empty-state only — no
  real-time polling yet), Analytics (charts via Recharts + ROI snapshot), Knowledge, Settings
  (read-only configuration snapshot with **live** FUNCTIONAL/DEMO/NOT_ENABLED integration status
  per provider, driven by each provider's `isXConfigured()` check).
- Org switching (cookie-based — see "Notable fix" below) and date-range filtering (URL search
  params).

## Phase 3 — Premium Public Website
**DONE** for the homepage and core conversion pages; **PARTIAL** on the full page list in the
original spec. Homepage repositioned into a 16-section acquisition-story flow in Phase H (below)
— see that section for the current structure.
- Built: `/` (16 sections, see Phase H), `/ai-receptionist`, `/industries/hvac`,
  `/how-it-works`, `/integrations`, `/pricing`, `/demo`, `/contact`, `/privacy`, `/terms`,
  `/lp/[slug]` and `/[service]/[city]` (Phase E, landing pages + local-market pages).
- **NOT STARTED**: `/industries/plumbing`, `/industries/electrical`, `/industries/roofing` as
  distinct pages (currently the nav/footer route Plumbing/Electrical/Roofing to `/demo` instead of
  a thin duplicate page — an explicit scope simplification, not an oversight).
- **NOT STARTED**: Higgsfield video pipeline. No `/docs/higgsfield-shot-list.md` and no
  hero video — the hero uses a CSS/motion treatment instead. `/public/media/hero-*` placeholders
  were not created.
- Framer Motion used for hero/section entrance animation; `prefers-reduced-motion` is respected
  globally via `globals.css`.

## Phase 4 — Core Business Logic
**DONE** for what Demo Mode needs.
- Service area, business hours (`business-hours-service.ts`), availability + double-booking
  prevention (`internal-calendar-provider.ts`, plus a DB-level exclusion constraint once
  Supabase is configured), deterministic lead qualification scoring (`lead-service.ts`).
- Booking now sends a real SMS confirmation via `TelnyxMessagingProvider` when configured,
  `ConsoleMessagingProvider` otherwise (see `internal-calendar-provider.ts`).
- **NOT STARTED**: admin CRUD for services/hours/service areas/routing rules (Settings is
  read-only in this pass).

## Phase 5 — Web Concierge
**DONE**, including the full P0 signature scenario, with a real LLM option.
- Streaming-style chat UI (`concierge-widget.tsx`), session memory via `web_conversations` +
  `knownFacts`, progressive lead capture, contextual CTA cards (Call the AI Receptionist / Speak
  to a Person / Book a Walkthrough), rate limiting, org inference from message content.
- `src/lib/providers/llm/anthropic-llm-provider.ts`: real Claude calls (default model
  `claude-haiku-4-5`, configurable via `LLM_MODEL`) using forced tool use (`emit_response`) so
  the reply, extracted facts, and CTAs are structurally validated with Zod before anything
  touches the CRM — activates automatically once `LLM_API_KEY` is set
  (`concierge-service.ts` picks the provider via `isLlmConfigured()`).
- `MockLLMProvider` (heuristic/regex-based) remains the Demo Mode default with zero credentials.
  **The Anthropic provider is now runtime-verified**: with a real `LLM_API_KEY` set, the exact P0
  signature scenario ("I own a 12-truck plumbing company in Ontario and we miss around 20 calls
  every week") produced a genuine Claude-generated reply and correctly extracted
  industry/country/province/truck count/missed-call volume via forced tool use, and the resulting
  lead was confirmed synced to Supabase (see Phase 1.5).

## Phase 6 — Sales Scheduling & Human Handoff
**DONE**, with a real Cal.com option.
- `src/lib/providers/sales-scheduling/calcom-sales-scheduling-provider.ts`: Cal.com API v2
  (`GET/POST https://api.cal.com/v2/{slots,bookings}`, per-endpoint `cal-api-version` headers) —
  activates once `CALCOM_API_KEY` + `CALCOM_EVENT_TYPE_ID` are set
  (`/api/walkthrough` picks the provider via `isCalComConfigured()`). **Runtime-verified**: created
  a real "NexaCore AI Walkthrough" (30 min) event type via the Cal.com API, confirmed
  `checkAvailability()` returns real slots from that calendar, and confirmed `bookDemo()` creates a
  real booking (verified via the Cal.com API, then cancelled as a test-cleanup step).
- `MockSalesSchedulingProvider` remains the Demo Mode default.
- `MockHumanHandoffProvider` reports availability based on business hours (never claims a human
  is available when it can't confirm it) — a real `PhoneHumanHandoffProvider` is **NOT STARTED**.

## Phase 7 — Mock Voice
**DONE.** `/demo` lets a visitor pick an industry + scenario and either call a demo number or run
the scenario live (`/api/demo` → `MockVoiceProvider`), which produces a real transcript, books a
real appointment, and appears immediately in the dashboard.

## Phase 8 — Real Telnyx Voice
**PARTIAL.**
- `TelnyxMessagingProvider` (SMS): implemented against the official `telnyx` Node SDK
  (`client.messages.send`), confirmed against the SDK's own TypeScript source in
  `node_modules/telnyx` rather than guessed. Activates when `TELNYX_API_KEY` +
  `TELNYX_FROM_NUMBER` are set.
- Webhook receivers: `POST /api/webhooks/telnyx/call` and `POST /api/webhooks/telnyx/message`,
  both using `client.webhooks.unwrap()` (Ed25519 signature verification against
  `TELNYX_PUBLIC_KEY`, confirmed against the SDK source) plus idempotency
  (`src/lib/security/webhook-idempotency.ts`, in-memory — see its comment for the Supabase
  `webhook_events` table as the multi-instance alternative). The call webhook updates/creates
  `Call` records in the demo store on `call.initiated` / `call.answered` / `call.hangup` /
  `call.conversation.ended`.
- `POST /api/telnyx/tools`: a single dispatch endpoint intended to be configured as one or more
  "webhook" tools on a Telnyx AI Assistant (`check_service_area`, `check_availability`,
  `book_appointment`, `create_lead`), reusing the exact same deterministic services the web
  concierge and `/demo` use.
- **NOT STARTED / genuinely out of scope for this pass**: actually provisioning a Telnyx AI
  Assistant, or a custom real-time media-streaming voice pipeline. Telnyx's AI Assistant product
  hosts the conversational loop server-side (comparable to how the web concierge works), but
  creating one programmatically requires exact request-schema details this session could not
  fully verify via documentation (the Telnyx docs site did not render for automated fetching).
  Configuring the assistant through the Telnyx dashboard and pointing its webhook tools at
  `/api/telnyx/tools` is the documented path in `.env.example` — this has **not been done or
  tested** (no Telnyx account in this session). None of the Telnyx code in this phase has been
  runtime-verified against a real Telnyx account.

## Phase 9 — Omnichannel Context
**DONE** for web → voice → sales. `timeline-service.ts` merges web conversation, voice calls,
appointments, and walkthrough into one sorted lead timeline. Lead dedup on repeat contact info is
**NOT STARTED** (each new email/phone is treated as an update to the current conversation's lead
only — no cross-session merge yet).

## Phase 10 — Reliability & Security
**PARTIAL.**
- Done: Zod validation on all public API routes, in-memory rate limiting on
  `/api/concierge`, `/api/demo`, `/api/walkthrough`, `/api/contact`; web concierge tool surface is
  narrow (no arbitrary DB access); knowledge visibility levels modeled; Telnyx webhook signature
  verification + idempotency (see Phase 8); Supabase RLS policies defined (see Phase 1.5, though
  unused until a login system reads via the anon key instead of the service role).
- **NOT STARTED**: automated tests, prompt-injection-specific hardening beyond the narrow tool
  surface, a login UI (so RLS policies are exercised).

## Phase 11 — Performance & Polish
**PARTIAL.** `next/font`, `prefers-reduced-motion`, responsive layout via Tailwind. Lighthouse/Core
Web Vitals **not measured**. No image assets to optimize yet (no Higgsfield pipeline).

## Phase 12 — Production Deployment
**NOT STARTED.** No Vercel/Supabase/Telnyx production configuration performed in this pass.

## Phases A–H — Client Acquisition OS Repositioning
**DONE.** A full repositioning from "AI phone receptionist" to "Client Acquisition OS for
Local Home-Service Businesses" — the AI Voice Receptionist stays the flagship feature but now
sits inside a wider capture → qualify → book → follow-up → recover → reactivate → attribute
loop. See `docs/architecture.md` for the data-model and automation-engine detail.

- **Phase A — Data model.** `Lead.status` renamed to `Lead.pipelineStage` (10 stages, exported as
  `PIPELINE_STAGES`), new `acquisitionSource` field (16-value traffic-origin axis, kept
  deliberately separate from the existing capture-channel `LeadSource`), revenue/attribution/
  speed-to-lead fields added to `Lead`. 14 new tables (campaigns, campaign spend, attribution
  touchpoints, tracking numbers, landing pages, estimates, jobs, revenue events, automation
  workflows + runs, reactivation campaigns, review requests, referrals) — `opportunities`,
  `pipeline_stages`, `lead_activities`, `marketing_events`, and `campaign_attribution` were
  deliberately **not** built as separate tables (see "Known simplifications").
- **Phase B — Nav + Command Center shell.** 8-group admin nav (`nav-sections.ts`); `/admin` is now
  the Growth Command Center (was a bare redirect to `/admin/overview`, which is demoted to
  "Analytics" under Intelligence). `<DataLabel kind="actual"|"estimated"|"demo">` used on every
  dollar figure to keep real vs. projected revenue visually distinct everywhere.
- **Phase C — Pipeline/attribution/opportunity UI.** Visual pipeline board, opportunities table,
  campaigns dashboard (manual spend entry, computed CPL/CPA/ROAS), landing pages list, attribution
  customer-journey view (extends the existing `buildLeadTimeline` rather than a parallel
  assembler). Per-service opportunity values (`opportunity-service.ts`) auto-populate every new
  lead's `estimatedValue`.
- **Phase D — Automation engine.** `automation-engine.ts`: a small curated dispatcher (5 seeded
  workflows — instant new-lead response, missed-call recovery, estimate follow-up, database
  reactivation, review-on-completion), **not** a general workflow builder. Every dispatch is
  cooldown- and maximum-runs-guarded against `automation_runs` (the audit trail), verified live to
  actually block repeat sends rather than just reviewed in code.
- **Phase E — Landing pages.** One shared template + `/lp/[slug]`, campaign-aware concierge
  greeting (a landing page's opening message is fetched client-side by pathname via
  `/api/landing-pages/[slug]`, since the concierge widget lives in the shared marketing layout
  and can't reach page-specific data via React context). `/[service]/[city]` local-market pages
  are gated by a hand-authored copy map — unmapped combinations 404, deliberately preventing
  auto-generated doorway pages.
- **Phase F — Growth AI + Lost Revenue Intelligence.** A second, business-owner-facing assistant
  (`growth-assistant-service.ts`, distinct from the customer-facing concierge) that only answers
  from real aggregated tenant data via forced tool use with a `citedNumbers` map — never invents a
  figure. "Opportunities You May Be Losing," a Growth Brief card, and a deterministic Revenue
  Actions priority queue on the Command Center.
- **Phase G — Rebuilt `/demo` acquisition story.** Replaced the phone-call-only demo with a
  scripted, real-POST narrative: a Google Ads lead lands with an opportunity value → instant
  automated response → AI voice call qualifies + books (attaches to the same lead, confirmed no
  duplicate) → a second caller is shown missed-call-recovered → a stale estimate is reactivated →
  a job completes with real actual revenue → a review request fires → Command Center totals
  update. Two new thin endpoints (`/api/demo/estimate-followup`, `/api/demo/job-complete`) mirror
  the existing `/api/demo` pattern. The old phone-only `DemoExperience` component is left in place,
  unused, rather than deleted.
- **Phase H — Homepage repositioning.** New hero copy/CTAs ("Turn More Local Leads Into Booked
  Jobs" / See NexaCore in Action → `/demo`, Talk to NexaCore AI → concierge widget, tertiary
  `tel:` link), reordered into a 16-section flow. 7 new section components; `ProblemSection`,
  `WorkflowSection`, `CapabilityGrid`, `IndustriesSection`, `RoiCalculator`, `FaqSection`, and
  `FinalCta` reused as-is in their new slots rather than rebuilt.

### Bugs found and fixed during this pass
- **Seed-data name collision**: `seed-growth.ts` looked up the "stale estimate" leads (Marcus
  Bell, Grace Liu) by first/last name, but those same names also appear in `seed.ts`'s
  `CUSTOMER_NAMES` (used by `callToLead()` to generate ~14 additional leads from calls, pushed
  onto the `leads` array *before* the intentional stale-lead entries). `.find()` silently matched
  the wrong lead, so the seeded $6,500 estimate was attached to an unrelated call-derived lead —
  invisible on the Follow-Ups page and unreachable from the acquisition-story demo. Fixed by
  matching on the leads' unique emails instead of names. Found via live end-to-end testing of the
  Phase G demo, not code review.
- **`EXTRA_LEADS` org assignment**: only special-cased index 2 as the CA org; Grace Liu (a
  Toronto/CA lead) fell through to the US org, colliding with Marcus Bell as "the" stale
  US lead. Fixed to key off each entry's own `country` field.
- **Mock voice provider never attached to a lead**: `MockVoiceProvider.runDemoScenario` accepted
  an optional `leadId` and used it to attach the resulting call afterward, but never passed
  `leadId` into `internalCalendarProvider.bookAppointment()`, so `appointment.booked` never
  dispatched and the lead's `pipelineStage`/`qualificationScore` never updated from a demo call.
  Fixed — verified the acquisition-story demo's voice-call step now correctly qualifies and books
  against the same lead created by the prior step.
- **`/api/contact` never dispatched `lead.created`**: only the web-concierge path fired the
  instant-new-lead automation; form-submitted leads (including the acquisition-story demo's
  Google Ads lead) got no automated response. Fixed to dispatch the same trigger the concierge
  uses, and to populate `estimatedValue` via `estimateOpportunityValue()` on creation (previously
  only the concierge path did this).
- **Admin sidebar duplicate React key**: the horizontal (mobile) nav flattens all `NAV_SECTIONS`
  into one list keyed by `item.href`, but "Reviews" (Automation) and "Reputation" (Growth)
  deliberately both link to `/admin/reviews` — a real duplicate-key warning, not a stale
  dev-server artifact (confirmed by isolating it to a fresh browser tab after a hard server
  restart + `.next` cache clear ruled out HMR staleness as the cause). Fixed by keying on
  `${section.id}-${item.href}` instead.

## Notable fix during this pass
The admin org switcher and sidebar nav originally read the current org via
`useSearchParams()` inside `admin/layout.tsx`, wrapped in `<Suspense>` (required for
`next build`'s static-shell generation). That combination — a `useSearchParams()` client
component living in a persistent **layout** rather than a page — never resolved past its
Suspense fallback on either `next dev` or `next start` in this environment, silently
leaving the sidebar/org-switcher blank. Fixed by moving org selection to a cookie
(`nexacore_admin_org`, set via `POST /api/admin/set-org`) read server-side in the layout
via `cookies()`, so `OrgSwitcher` and `AdminSidebar` no longer need `useSearchParams()` or
`Suspense` at all. `DateRangeTabs` (same hook, but used inside individual **pages**, not the
layout) was unaffected and needed no change.

## Verified working (manually, via browser, this session)
- `npm run lint`, `npm run typecheck`, `npm run build` all pass clean after every phase,
  including all four new integrations.
- Signature scenario end-to-end **on the real Anthropic provider** (`LLM_API_KEY` set): concierge
  chat extracts industry/country/province/truck count/missed calls via a genuine Claude reply →
  surfaces CTAs → creates a lead → lead confirmed present in the real Supabase `leads` table with
  correct fields.
- `/demo` "Run This Scenario Live" produces a real call + appointment that appears in
  `/admin/calls` immediately (on `MockVoiceProvider` — no Telnyx AI Assistant provisioned).
- Contact form creates a lead visible in the dashboard.
- Walkthrough booking flow **on the real Cal.com provider**: real availability slots returned from
  a live Cal.com calendar, a real booking created and confirmed via the Cal.com API, then
  cancelled as test cleanup.
- Org switching, mobile nav, and the cookie-based org-persistence fix (above).

## NOT runtime-verified this session
- **Telnyx (voice + SMS)**: the user is creating this account separately; no `TELNYX_API_KEY` was
  available in this session. Implemented against the installed `telnyx` SDK's own TypeScript
  source (read directly, since the public docs site did not render for automated fetching) and
  passes typecheck/lint/build, with graceful fallback to `MockVoiceProvider` /
  `ConsoleMessagingProvider` confirmed working. Set `TELNYX_API_KEY` (+ related vars — see
  `.env.example`) in `.env.local` and manually verify a real SMS/call before relying on it in a
  demo.
- Supabase, Anthropic, and Cal.com are now wired with real credentials in `.env.local` and were
  runtime-verified as described above (see Phase 1.5, 5, and 6).

## Production Readiness — Phase 1 (auth + hygiene, code-complete this pass)
**DONE** for what's achievable without external dashboard access; **Phase 2 (actual deployment)
NOT STARTED** — see `docs/production-deployment.md`, a guided runbook for the user to execute
with the assistant, since it requires GitHub/Vercel/Supabase/DNS access the assistant doesn't
have. Full context on why this was scoped this way (not the entire original 64-section directive)
is in that runbook and in the approved plan this phase was built against.

- **Real authentication.** `/admin/*` was completely open before this pass — org selection was an
  unauthenticated cookie, and `POST /api/admin/set-org` accepted any valid org id with zero
  identity check. Now gated by real Supabase Auth (magic link + password) via
  `src/proxy.ts` (**not** `proxy.ts` at the repo root — see "Notable fix" below),
  `src/lib/services/session.ts`, and `/admin/login` + `/admin/auth/callback` +
  `/admin/logout`. `resolveOrgId` (`src/lib/services/current-org.ts`) keeps its exact existing
  signature — all ~30 admin pages needed zero changes — but now scopes the org param/cookie
  against the caller's real `organization_members` rows instead of accepting any org id that
  merely existed in the demo store. `POST /api/admin/set-org` now 403s for a non-member org id.
  When Supabase isn't configured (local dev with no credentials), the gate is skipped entirely —
  same fully-open behavior as before this pass, matching every other `isXConfigured()`-gated
  fallback in this codebase.
- **`organization_members` finally populated.** The table and its RLS self-read policy
  ("members can read their membership rows") already existed in the schema but nothing ever wrote
  to it — every write went through the service-role client. No new UI was built for this
  (deliberately, per the plan) — granting access is a two-step manual runbook (Supabase Dashboard
  → Invite User, then one SQL insert) documented in `docs/production-deployment.md`.
- **Durable webhook idempotency.** `markWebhookProcessed()` was an in-memory `Set` — correct for a
  single dev process, silently wrong on Vercel's serverless model (cold starts wipe it, concurrent
  instances don't share it, so a retried Telnyx webhook could double-process). Switched to insert
  into the already-migrated `webhook_events` table (unique `(provider, event_id)` constraint),
  falling back to the old in-memory guard only when Supabase isn't configured.
- **Customer-safe error boundaries.** Added `src/app/error.tsx` and `src/app/admin/error.tsx` —
  branded fallback UI instead of Next's default production error page. (API routes were already
  confirmed clean of raw error-message leakage in the audit that preceded this phase.)
- **Demo Workspace polish.** `Organization.isDemo` (new, defaults unset/false for real future
  customer orgs) drives a discreet "Demo Workspace" badge near the org switcher, and
  `POST /api/admin/reset-demo` + a confirm-gated button in Settings wire up
  `resetDemoStore()` (which already existed, unused) so the same demo workspace can be reused
  across multiple prospect presentations.
- **Rate limiting was deliberately left in-memory** (same serverless-instance limitation as the
  webhook guard had) — fixing it durably needs a new external dependency (Redis/Upstash), not
  justified before real production traffic exists. Documented as a known limitation, not silently
  ignored.

### Notable fix during this pass
The original `proxy.ts` placeholder (present since early in the build, before real auth existed)
lived at the **repository root** (`nexacore-ai/proxy.ts`). This app uses a `src/` directory
(`src/app/`), and Next.js's convention is that `proxy.ts` (the renamed `middleware.ts`) must live
**inside** `src/` when a `src/` directory is in use, not at the root — so the placeholder had
*never* actually been invoked by Next.js, for the entire build up to this point. It was harmless
before (a no-op that was never called is indistinguishable from a no-op that runs), but once it
became the real auth guard, this silently meant **zero enforcement** — confirmed by watching
`GET /admin` return a raw `200` with no redirect even after implementing the guard correctly, then
proving it via a temporary debug log that never printed, then via `next build`'s output literally
omitting `ƒ Proxy (Middleware)` from the route list. Moving the file to `src/proxy.ts` fixed it
immediately (confirmed by the same debug log printing, and `next build` then listing `ƒ Proxy
(Middleware)`). A second, related bug surfaced immediately after: `/admin/login` is itself a
`page.tsx` nested under `app/admin/`, so it inherits `admin/layout.tsx` — meaning the layout's own
session gate was blocking the login page from ever rendering for a logged-out visitor. Fixed by
having the proxy forward the current pathname via an `x-pathname` request header (the standard
App Router pattern for a Server Component layout to know the current path), which
`admin/layout.tsx` checks to bypass its own gate specifically for `/admin/login`.

## Known issues
- ~~`npm run db:seed`'s generated `appointments` rows could collide with the database-level
  `appointments_no_overlap` exclusion constraint~~ **Fixed.** The seed generator
  (`src/lib/demo-data/seed.ts`) previously picked each appointment's (day offset, hour) via
  modular arithmetic on the call index, which could produce identical or overlapping time ranges
  for the same organization — including a collision with the fixed-time signature-scenario
  appointment. Replaced with `nextApptSlot()`, a per-organization cursor that always advances past
  the previous appointment's end (plus a buffer), making overlaps structurally impossible.
  Re-ran `npm run db:seed` against the live Supabase project: all 12 tables, including
  `appointments` (7 rows), now load with zero errors.

## Known simplifications (see docs/architecture.md for detail)
1. NexaCore's own sales pipeline and the two demo customer tenants share data model — not
   separated as a real deployment would.
2. No Supabase read-path migration — the dashboard reads the demo store even when Supabase is
   configured; only writes go to both.
3. Telnyx voice is limited to webhook receiving + a tool-dispatch endpoint; provisioning and
   testing an actual Telnyx AI Assistant was not done.
4. `opportunities`, `pipeline_stages`, `lead_activities`, `marketing_events`, and
   `campaign_attribution` are not separate tables — folded into `Lead` fields, a static
   `PIPELINE_STAGES` array, the existing `LeadTimelineEvent` log, `attribution_touchpoints` with a
   type discriminator, and a derived rollup function, respectively. See `docs/architecture.md`.
5. `ad_groups` is schema-only (no UI) — campaigns are managed at the campaign level, not ad-group
   level, in this pass.
6. Tracking numbers are simulated (a `tracking_numbers` table exists and campaigns can reference
   one) — no real number-provisioning integration.
7. The email provider is mock-only (`ConsoleEmailProvider`, `isEmailConfigured()` always `false`)
   — automations that send email log to the console instead of delivering.
8. The automation engine is a small curated dispatcher over 5 seeded workflow types, not a
   general-purpose workflow builder — trigger/action vocabularies are fixed enums.
9. The `/demo` acquisition story is scoped to a single organization (NexaCore Heating & Air, US)
   and reuses one seeded stale-estimate lead (Marcus Bell) for the reactivation/job-completion
   beats. Since the demo mutates real store state, re-running it after that lead has already been
   won will skip those two beats gracefully (no second stale lead is seeded) rather than repeat
   the same scripted moment — everything else in the story (new lead, voice call, missed-call
   recovery) reruns cleanly every time.
10. No customer self-serve provisioning UI, onboarding wizard, or platform-admin screen exists —
    granting a real user access to an organization is a manual two-step runbook (see
    `docs/production-deployment.md` §5). Real multi-tenant self-serve is future work, blocked on
    the Supabase read-path migration in item 2.
11. Rate limiting (`src/lib/security/rate-limit.ts`) remains in-memory, unlike webhook idempotency
    (fixed this pass) — correct on a single dev process, degrades to per-instance-only limiting
    across Vercel's multiple serverless instances. Not fixed this pass; would require a new
    external dependency (Redis/Upstash).
12. No automated test suite exists (no `test` script, no framework installed) — every phase in
    this build, including this one, has been verified by live browser testing instead.

# NexaCore AI — Architecture

## Overview

NexaCore AI is a single Next.js 16 (App Router, TypeScript, Turbopack) application split into a
premium public marketing site and an internal admin dashboard, backed by a provider-abstracted
service layer. In Demo Mode (the current build), every provider has a mock/internal
implementation and all data lives in an in-memory store — the entire product is demonstrable with
zero external credentials.

## Two channels, one CRM

```mermaid
flowchart TD
    subgraph Web
        V[Website Visitor] --> WC[Web Concierge]
        WC --> TL[Tool Layer]
    end
    subgraph Voice
        C[Caller] --> VP[Voice Provider]
        VP --> TL
    end
    TL --> SVC[Lead / Knowledge / Calendar / Messaging Services]
    SVC --> DS[(Demo Data Store / Supabase)]
    DS --> CRM[Shared CRM]
    CRM --> Timeline[Unified Customer Timeline]
```

Every interaction — a web chat, a voice call, a contact form, a demo booking, a callback request
— resolves to one `Lead` record with a merged, time-sorted timeline (`timeline-service.ts`). This
is the core product claim: conversation → lead → voice → human → appointment → CRM, all as one
system.

## The acquisition loop

NexaCore is positioned as a Client Acquisition OS, not just an AI phone receptionist — the voice
receptionist is one capture channel feeding a larger loop that carries every lead through to
tracked revenue:

```mermaid
flowchart LR
    T[Traffic: Google Ads / Meta / Referral / Organic] --> LP[Landing Page or Homepage]
    LP --> CAP[Capture: Concierge / Voice / Contact Form]
    CAP --> QUAL[AI Qualification + Opportunity Value]
    QUAL --> BOOK[Booked Appointment]
    BOOK --> JOB[Job Completed]
    JOB --> REV[Actual Revenue]
    QUAL -.stalls.-> AUTO[Automation Engine]
    AUTO -->|follow-up / recovery / reactivation| BOOK
    REV --> ATTR[Attribution rollup]
    ATTR --> T
```

Every stage of this loop is a real, queryable record — not a marketing description. A lead's
`acquisitionSource` and `attribution` (campaign/landing page/gclid/fbclid) are set at capture and
never overwritten; its `pipelineStage` advances as it moves through the loop; its
`estimatedValue`/`actualRevenue` are kept deliberately distinct (see "Actual vs. estimated" below).

### `acquisitionSource` vs. `LeadSource`

These are two intentionally separate axes on `Lead`, easy to conflate but answering different
questions:
- **`LeadSource`** — the *capture channel*: `AI_WEB_CONCIERGE`, `VOICE_RECEPTIONIST`,
  `CONTACT_FORM`, `DEMO_BOOKING`, etc. How did this lead reach us?
- **`AcquisitionSource`** — the *traffic origin*: `GOOGLE_ADS`, `META_ADS`, `REFERRAL`, `DIRECT`,
  `WEBSITE`, `PHONE`, etc. Why did they come to us in the first place?

A lead can be `LeadSource: "AI_WEB_CONCIERGE"` with `acquisitionSource: "GOOGLE_ADS"` (found us via
a Google ad, then talked to the web concierge) or `LeadSource: "VOICE_RECEPTIONIST"` with
`acquisitionSource: "REFERRAL"` (a referred customer who called in). Conflating them into one field
would have broken the existing capture-channel logic throughout the app.

### Automation engine

`src/lib/services/automation-engine.ts` is a small, curated dispatcher — **not** a general
workflow builder. `automation_workflows` rows (seeded config, 5 per org) each declare a fixed
`trigger` (`lead.created` | `call.missed` | `estimate.unanswered` | `lead.inactive` |
`job.completed` | …), a simple key/value `conditions` predicate, and an ordered list of `actions`
from a fixed vocabulary (`send_sms`, `send_email`, `update_stage`, `request_review`,
`start_reactivation`, …). `dispatchTrigger(trigger, ctx)` is called from the real mutation sites
(lead creation, missed-call handling, appointment booking, job completion) and:

1. Matches enabled workflows for that trigger + org whose conditions match the context.
2. Checks `cooldownMinutes` (time since the workflow's last **success** for this lead) and
   `maximumRuns` (count of prior successes for this lead) against `automation_runs` — the
   workflow's own audit log is the source of truth for both checks, not a separate counter.
3. Runs each action, or records `skipped_cooldown` / `skipped_max_runs` / `failed` instead.
4. **Always** appends an `automation_runs` row, regardless of outcome — this is the audit trail
   that makes "why didn't this lead get a second text" answerable, and is what prevents runaway
   duplicate-message loops. Verified live (not just by code review): triggering the same missed
   call five times in a row produces exactly one `success` row and four `skipped_*` rows.

### Landing pages and campaign-aware context

`/lp/[slug]` renders one shared template (`landing-page-template.tsx`) from a `landing_pages` row.
The concierge widget lives in the shared marketing layout, one level above any specific landing
page in the tree — it cannot read a specific page's data via React context, since it isn't that
page's descendant. Instead, `ConciergeWidget` fetches `/api/landing-pages/[slug]` client-side,
keyed off the current pathname, to get that page's `conciergeOpeningMessage` and campaign id. When
a campaign id is present, the concierge also switches its system prompt from "NexaCore's own sales
concierge" to "this tenant's own AI receptionist talking to their customer" (`businessContext` on
`ConciergeTurnInput`) — without this, a real LLM call on a tenant's landing page would occasionally
try to sell NexaCore back to the tenant's own customer.

`/[service]/[city]` local-market pages are gated by a hand-authored copy map
(`src/lib/content/local-market-copy.ts`) — only entries present in that map render; every other
combination 404s. This is the explicit mechanism preventing auto-generated thin doorway pages.

### Actual vs. estimated revenue

`Lead.estimatedValue` (and its rollups across pipeline/campaign/source) is a **projection** —
computed from per-service opportunity values (`opportunity-service.ts`) or the org's average job
value, and always rendered with `<DataLabel kind="estimated">`. `Lead.actualRevenue` /
`Job.actualRevenue` / `RevenueEvent.amount` are **never derived from the estimate** — they're only
ever set from an explicit value at job-completion time (a real integration or a human entering the
number), and always rendered with `<DataLabel kind="actual">`. Demo-simulated figures (e.g. cost
per lead computed from manually-entered campaign spend) use `<DataLabel kind="demo">`. This
distinction is enforced by convention at every call site, not by a type-level guarantee — see
`src/components/admin/data-label.tsx`.

## Provider architecture

Every third-party capability is behind an interface in `src/lib/providers/<domain>/types.ts`, with
a mock/internal implementation used in Demo Mode:

| Domain | Interface | Demo implementation | Real implementation | Activates when |
|---|---|---|---|---|
| Voice (webhooks + tools) | `VoiceProvider` + webhook routes | `MockVoiceProvider` | Telnyx webhook receivers (`/api/webhooks/telnyx/call`) + tool dispatch (`/api/telnyx/tools`) | `TELNYX_API_KEY` set — but see docs/build-status.md, no AI Assistant has actually been provisioned |
| Messaging | `MessagingProvider` | `ConsoleMessagingProvider` | `TelnyxMessagingProvider` (official `telnyx` SDK) | `TELNYX_API_KEY` + `TELNYX_FROM_NUMBER` |
| LLM | `LLMProvider` | `MockLLMProvider` (heuristic extraction) | `AnthropicLLMProvider` (`@anthropic-ai/sdk`, forced tool use) | `LLM_API_KEY` |
| Calendar | `CalendarProvider` | `InternalCalendarProvider` | — (internal calendar is the permanent implementation; no external calendar planned) | always |
| Sales Scheduling | `SalesSchedulingProvider` | `MockSalesSchedulingProvider` | `CalComSalesSchedulingProvider` (Cal.com API v2) | `CALCOM_API_KEY` + `CALCOM_EVENT_TYPE_ID` |
| Human Handoff | `HumanHandoffProvider` | `MockHumanHandoffProvider` | `PhoneHumanHandoffProvider` (not yet built) | — |

No route or component ever imports a concrete provider directly outside of a small composition
point (e.g. `concierge-service.ts` picks LLM provider via `isLlmConfigured()`, `/api/walkthrough`
picks sales-scheduling provider via `isCalComConfigured()`) — swapping providers is a one-line
change at that composition point, never a change to call-handling or booking logic itself. See
each provider's neighboring `config.ts` for its `isXConfigured()` check, and
docs/build-status.md for which of these have actually been runtime-verified (none of the four
external integrations have — no credentials were available in the session that wired them up).

## Data layer

`src/lib/demo-data/store.ts` is an in-memory, globalThis-cached store seeded from
`src/lib/demo-data/seed.ts`. It exposes the same read/write shape a Supabase-backed
`*Service` layer would (`leadsFor(orgId)`, `upsertLead()`, `addLeadTimelineEvent()`, etc.), so
migrating to Supabase means reimplementing `store.ts` against Postgres — the rest of the app
(routes, components, providers) does not need to change.

Domain types live in `src/lib/types/domain.ts` and mirror the intended Supabase schema
(organizations, leads, calls, appointments, web_conversations, etc. — see section 15 of the
original build spec for the full table list). Zod schemas at trust boundaries
(`src/lib/schemas/concierge.ts`) validate anything derived from free-text conversation before it
touches the CRM.

## The signature flow (P0)

1. Visitor opens **Talk to NexaCore AI** (`src/features/web-concierge/concierge-widget.tsx`).
2. Each message posts to `POST /api/concierge` → `concierge-service.ts`, which runs
   `MockLLMProvider.runConciergeTurn()` — a heuristic (not a real LLM call) that extracts
   structured facts (industry, country/province, truck count, missed-call volume, contact info)
   from free text, remembers them across turns, and decides which of the three signature CTAs
   (Call the AI Receptionist / Speak to a Person / Book a Walkthrough) to surface.
3. As soon as enough signal exists, a `Lead` is created/updated via `lead-service.ts`
   (deterministic qualification scoring — never left to the LLM).
4. **Call the AI Receptionist** either dials the org's demo number or runs a live scenario via
   `POST /api/demo` → `MockVoiceProvider.runDemoScenario()`, which checks real availability
   (`InternalCalendarProvider`) and books a real appointment.
5. **Book a Walkthrough** hits `GET/POST /api/walkthrough` → `MockSalesSchedulingProvider`,
   prefilled with anything already captured (name/email/company/leadId passed through the CTA
   link).
6. All of the above attach to the same `leadId`. `admin/leads/[id]` renders the merged timeline.

## Admin dashboard

`src/app/admin/*` is a server-rendered dashboard reading directly from the demo store (no client
data-fetching layer yet). Nav is grouped by acquisition-loop stage
(`src/components/admin/nav-sections.ts`) rather than by feature area — Command Center →
Acquisition → Conversations → Bookings → Automation → Intelligence → Growth → Settings — rendered
as labeled sections by `AdminSidebar`. `/admin` (the Growth Command Center) is the default landing
page; the original KPI dashboard survives as "Analytics" under Intelligence
(`/admin/overview`). Date-range filtering uses URL search params (`?range=`, read via
`useSearchParams()` inside each **page**, wrapped in `<Suspense>`). Organization selection instead
uses a cookie (`nexacore_admin_org`, set via `POST /api/admin/set-org`) read server-side in
`admin/layout.tsx` — a `?org=` override is still honored by `resolveOrgId()` where internal links
pass it explicitly. This split exists because a `useSearchParams()` client component living in the
persistent layout (rather than a page) reliably failed to hydrate past its Suspense fallback; see
docs/build-status.md.

## What's simplified in this pass

- **One tenant-hierarchy simplification**: the two seeded organizations (NexaCore Heating & Air /
  NexaCore Plumbing Canada) double as both "what a customer's own dashboard looks like" and the
  destination for the public site's own sales leads. A production build would keep NexaCore's own
  sales pipeline (prospects buying NexaCore) fully separate from tenant operational data.
- **`MockLLMProvider` is still the default**: regex/heuristic-based, tuned to pass the exact P0
  acceptance scenario. `AnthropicLLMProvider` exists and activates with `LLM_API_KEY`, but has
  not been runtime-tested.
- **Supabase is write-only**: the admin dashboard always reads the in-memory demo store, even
  once Supabase is configured — see docs/build-status.md Phase 1.5.
- **Telnyx voice is receivers + tools, not a working phone number**: nothing in this build
  provisions or configures an actual Telnyx AI Assistant. Real voice answering requires doing
  that by hand in the Telnyx dashboard, per the README.

# NexaCore AI

The Client Acquisition OS for home-service businesses (HVAC, plumbing, electrical, roofing, and
more) across the US and Canada. NexaCore captures, qualifies, and follows up with every lead
across phone, web, and SMS, then carries it through booking, job completion, and revenue
attribution — one pipeline instead of a phone system, a CRM, and a follow-up spreadsheet. The AI
Voice Receptionist ("Talk to NexaCore AI") is the flagship capture channel, not the whole product.

This is a **Demo Mode** build: the entire product — public marketing site, AI web concierge, live
acquisition-story simulation, and internal admin dashboard (Command Center, pipeline, campaigns,
automation, Growth AI) — runs with zero external credentials.

See [`docs/architecture.md`](docs/architecture.md) for how it fits together and
[`docs/build-status.md`](docs/build-status.md) for what's done vs. not yet started.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (or whatever port `next dev` picks). No
environment variables are required to run the full demo.

## What to try

1. **`/demo`** — click **Play the Acquisition Story** and watch a Google Ads lead move through
   capture, instant AI response, a qualifying voice call, booking, missed-call recovery, a stale
   estimate getting reactivated, and a completed job — as real records, not an animation.
2. **Homepage** (`/`) — click **Talk to NexaCore AI** (bottom-right) and try:
   > I own a 12-truck plumbing company in Ontario and we miss around 20 calls every week.

   The concierge extracts industry/country/province/fleet size/missed-call volume, asks one
   qualification question, and surfaces **Call the AI Receptionist / Speak to a Person / Book a
   Walkthrough**. Give it a name/email/phone and a lead is created live.
3. **`/admin`** — the Growth Command Center. Use the org switcher (top-left) to flip between the
   two seeded organizations. Open **Leads** → any lead to see the **unified timeline** merging
   attribution, web conversation, voice calls, appointments, and sales walkthroughs into one
   record. Try **Growth AI** (under Growth in the nav) and ask "Which leads should I call today?"

## Scripts

```bash
npm run dev         # start dev server (Turbopack)
npm run build        # production build
npm run start         # run the production build
npm run lint          # ESLint
npm run typecheck     # tsc --noEmit
```

## Project structure

```
src/
  app/
    (marketing)/     # public site: homepage, /demo, /pricing, /contact, etc.
    admin/           # internal dashboard
    api/             # route handlers: concierge, demo, walkthrough, contact
  components/
    ui/              # design-system primitives (button, card, badge, ...)
    marketing/       # nav, footer, homepage sections
    admin/           # sidebar, org switcher, KPI cards, charts
  features/
    web-concierge/   # concierge widget + orchestration service
    voice/           # live demo-scenario UI
    sales/           # contact form, walkthrough booker
  lib/
    providers/       # VoiceProvider, LLMProvider, CalendarProvider, ... + mock impls
    services/        # lead scoring, timeline building, analytics, business hours
    demo-data/       # seed data + in-memory store (stands in for Supabase)
    schemas/         # Zod schemas at trust boundaries
    types/           # domain types (mirrors intended Supabase schema)
```

## Demo Mode data

All data lives in an in-memory store (`src/lib/demo-data/store.ts`), seeded from
`src/lib/demo-data/seed.ts` on first request and cached on `globalThis` so it survives Next.js dev
HMR. **Restarting the server process resets it back to seed data.** The admin dashboard always
reads from this store, even once Supabase is configured (see below) — only writes go to both.

## Provider architecture

Every third-party capability (voice, SMS, LLM, calendar, sales scheduling, human handoff) is
behind an interface in `src/lib/providers/<domain>/types.ts`, with a mock/internal implementation
next to it that Demo Mode uses by default. Each provider also has a `config.ts` with an
`isXConfigured()` check — the app picks the real implementation automatically once its
credentials are set, no code changes needed. Settings → Integrations shows live status for each.

**Supabase, Anthropic, and Cal.com have been runtime-verified against live accounts (real project
provisioned, real Claude replies, real Cal.com booking created and cancelled as a test) — see
`docs/build-status.md` for details. Telnyx has not been runtime-tested (no credentials available
yet); it was implemented against the installed SDK's own source and passes typecheck/build, but
verify manually once a Telnyx account is connected.**

### Connecting Supabase (persistence)

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Run `supabase/migrations/20260808000000_init_schema.sql` (SQL editor, or `supabase db push`).
3. Copy the Project URL + anon key + service_role key into `.env.local`
   (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).
4. `npm run db:seed` pushes the same demo data into Postgres.

Leads, calls, appointments, and web conversations then sync to Supabase in addition to the demo
store (`src/lib/services/supabase-sync.ts`) — the dashboard itself keeps reading the demo store.

### Connecting a real LLM (Anthropic)

Get a key at [console.anthropic.com](https://console.anthropic.com/settings/keys), set
`LLM_API_KEY` in `.env.local`. The concierge switches from the heuristic `MockLLMProvider` to
real Claude calls (`claude-haiku-4-5` by default — fast/cheap, override with `LLM_MODEL`),
using forced tool use so replies are structurally validated before touching the CRM.

### Connecting Cal.com (sales scheduling)

Create an API key at your Cal.com developer settings and an event type for the NexaCore
walkthrough. Set `CALCOM_API_KEY` and `CALCOM_EVENT_TYPE_ID` (the event type's numeric ID).
`/api/walkthrough` then books against your real calendar instead of the mock provider.

### Connecting Telnyx (voice + SMS)

1. Create an account and buy a number at [telnyx.com](https://telnyx.com).
2. Set `TELNYX_API_KEY` and `TELNYX_PUBLIC_KEY` (Mission Control → API Keys / Public Key).
3. **SMS**: set `TELNYX_FROM_NUMBER` (+ `TELNYX_MESSAGING_PROFILE_ID` if using a number pool or
   alphanumeric sender). Booking confirmations then send as real SMS. Point the messaging
   profile's inbound webhook at `POST /api/webhooks/telnyx/message`.
4. **Voice**: this build implements webhook receiving (`POST /api/webhooks/telnyx/call`, signature
   verified + idempotent) and a tool-dispatch endpoint (`POST /api/telnyx/tools`) for
   check_service_area / check_availability / book_appointment / create_lead. Actually answering
   calls requires configuring a Telnyx AI Assistant (Mission Control → AI Assistants) with its
   webhook tools pointed at `/api/telnyx/tools` and its call webhook at
   `/api/webhooks/telnyx/call` — **this has not been provisioned or tested in this build**. Both
   webhook URLs need to be publicly reachable (use a tunnel like ngrok for local testing).

## A note on scope

This app was built inside a worktree that also contains an unrelated Next.js app (a cleaning-
services marketing site) at the repo root, per an explicit decision to keep them fully isolated —
`nexacore-ai/` has its own `package.json`, `next.config.ts`, and `proxy.ts`.

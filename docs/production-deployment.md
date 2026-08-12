# Production Deployment

A step-by-step runbook for taking `nexacore-ai/` from this local worktree to a real,
HTTPS, customer-shareable URL on `nexacoreai.net`. Written for the person actually doing the
clicking — every external step (GitHub, Vercel, Supabase, Telnyx, Cal.com) is done by you in your
own browser session; nothing here requires giving anyone your credentials.

This is Phase 2 of the production-readiness plan (see `docs/build-status.md` for what Phase 1 —
real auth, error boundaries, durable webhook idempotency, Demo Workspace polish — already shipped
in code). Do these steps in order; later steps depend on earlier ones.

## 0. Why extract to a standalone repo first

`nexacore-ai/` currently lives as a subfolder inside a different, real, live business's website
repo (`siesiecleaningservicesllc/pyra-website`). That repo almost certainly already has its own
Vercel project serving that business's actual site. Deploying NexaCore from inside it risks
nothing about that other site directly (Vercel projects are opt-in per-repo), but it's the wrong
long-term home for a real product — a standalone repo means NexaCore's history, issues, and CI
are its own, and nobody touching the Siesie Cleaning site needs to know NexaCore exists.

## 1. Extract `nexacore-ai/` into its own repo

From this worktree:

```bash
cp -r nexacore-ai ../nexacore-ai-standalone
cd ../nexacore-ai-standalone
rm -rf .git node_modules .next
git init
git add .
git commit -m "Initial commit: extract NexaCore AI into its own repository"
```

Then, in GitHub (github.com/new), create a new repository — private is the safer default until
you're ready to make it public — named e.g. `nexacore-ai`. Do **not** initialize it with a
README/`.gitignore` (you already have one). Push:

```bash
git remote add origin https://github.com/<your-account>/nexacore-ai.git
git branch -M main
git push -u origin main
```

Copy `.env.local`'s values somewhere safe (a password manager, not another commit) — you'll paste
them into Vercel in step 3. Confirm `.env.local` is listed in `.gitignore` before pushing (it
already is in this codebase) so no secrets end up in the new repo's history.

## 2. Create the Vercel project

1. Go to [vercel.com/new](https://vercel.com/new) and import the `nexacore-ai` GitHub repo you
   just created. Vercel will detect it as a Next.js project automatically — no config needed.
2. Click **Deploy**. This first deployment becomes your Production deployment automatically (this
   is intentional Vercel behavior for a brand-new project) and gets a free `*.vercel.app` URL —
   useful to confirm the build works before touching DNS at all.

## 3. Add environment variables

In the new project: **Settings → Environment Variables**. Add every variable from your saved
`.env.local`, scoped to **Production** (and Preview too, if you want preview deployments to also
run against real services rather than falling back to mock providers):

- `NEXT_PUBLIC_APP_URL` — set this to `https://app.nexacoreai.net` (or `https://nexacoreai.net` if
  you're using the single-domain structure — see step 4) now, even before DNS is connected.
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `TELNYX_API_KEY`, `TELNYX_CONNECTION_ID`, `TELNYX_PUBLIC_KEY`, `TELNYX_FROM_NUMBER`,
  `TELNYX_MESSAGING_PROFILE_ID` (if set)
- `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`
- `CALCOM_API_KEY`, `CALCOM_EVENT_TYPE_ID`, `NEXT_PUBLIC_CALCOM_BOOKING_URL` (if set)
- `WEBHOOK_SIGNING_SECRET`

Environment variable changes only apply to **new** deployments (per Vercel's own docs) — after
saving these, trigger a redeploy (**Deployments** tab → latest deployment → **Redeploy**) rather
than assuming they're already live.

## 4. Connect the domain

Decide between the two structures from the original spec:

- **Split** (recommended): `www.nexacoreai.net` for marketing, `app.nexacoreai.net` for the
  product. Since this is one Next.js app serving both today, the simplest version of "split" is:
  point `app.nexacoreai.net` at this Vercel project now, and decide later whether the marketing
  site moves to `www.nexacoreai.net` as a separate project or redirects here.
- **Single domain**: just `nexacoreai.net` (+ `www.nexacoreai.net` redirecting to it, which Vercel
  offers automatically when you add an apex domain).

In the Vercel project: **Settings → Domains → Add Domain**, enter the domain, and Vercel will show
you the exact DNS record to add at your registrar:

- **Apex domain** (`nexacoreai.net`) → an **A** record.
- **Subdomain** (`app.nexacoreai.net`) → a **CNAME** record, pointing at a per-project value
  Vercel generates and shows you on that screen (something like `xxxxx.vercel-dns-xxx.com`) — copy
  it exactly from the dashboard rather than reusing an example from these docs, since it's unique
  per project.

Add that record in your DNS provider's dashboard (wherever `nexacoreai.net` is registered/managed
— not something this doc can tell you without knowing your registrar). Vercel polls for the
record and marks the domain "Ready" once it verifies, typically within minutes but can take up to
48 hours for DNS propagation worst-case. **Don't touch any other existing DNS records** for this
domain while you're in there.

Once the domain is verified, update `NEXT_PUBLIC_APP_URL` (step 3) to match if you haven't
already, and redeploy.

## 5. Supabase production Auth config

In the Supabase dashboard for the project already wired into `.env.local`: **Authentication → URL
Configuration**.

- **Site URL**: set to your production origin, e.g. `https://app.nexacoreai.net`.
- **Redirect URLs**: add `https://app.nexacoreai.net/admin/auth/callback`. If you also want
  Vercel Preview deployments to support real sign-in, add
  `https://*-<your-vercel-team-or-account-slug>.vercel.app/admin/auth/callback` — Supabase
  supports `*`/`**` wildcards here.
- Keep `http://localhost:3100/admin/auth/callback` in the list too so local dev keeps working.

Then: **Authentication → Users → Invite user** — this is how you create the first real login for
yourself (or anyone else who needs admin access). It creates the `auth.users` row and emails an
invite link; no code or API call needed.

After the invite is accepted, grant that user access to an organization by running this in the
**SQL Editor** (replace both values — the org id is one of the two seeded UUIDs in
`src/lib/demo-data/seed.ts`, `ORG_US_ID`/`ORG_CA_ID`, or a real customer org's id once one exists):

```sql
insert into organization_members (organization_id, user_id, role)
select '<organization-uuid>', id, 'owner'
from auth.users
where email = '<invited-user-email>';
```

Without this row, a signed-in user will see "No organizations assigned" instead of a dashboard —
this is expected, not a bug (see `src/app/admin/layout.tsx`).

## 6. Telnyx and Cal.com production webhooks

Both were already configured against your Telnyx/Cal.com accounts during earlier development —
this step just repoints them at the real domain instead of a local tunnel:

- **Telnyx** (Mission Control → your AI Assistant / Messaging Profile): update the webhook URL to
  `https://www.nexacoreai.net/api/webhooks/telnyx/call` (voice) and
  `https://www.nexacoreai.net/api/webhooks/telnyx/message` (SMS). Use `www.nexacoreai.net`, not the
  apex `nexacoreai.net` — the apex 308-redirects to `www`, and webhook providers shouldn't be made
  to follow a redirect on every delivery. If you haven't provisioned a Telnyx AI Assistant yet, see
  the detailed steps already written in `.env.example` — that's still accurate and hasn't changed
  in this pass.
- **Cal.com**: if you configured a webhook for booking events, update its target URL the same way.
  Booking itself (`/api/walkthrough`) doesn't need a webhook to function — it calls the Cal.com
  API directly — this only matters if you added a Cal.com-side webhook for something extra.

## 7. Smoke test against the live domain

Run through this on `https://www.nexacoreai.net`, not localhost:

1. `/` and `/demo` load and work fully logged out.
2. `/admin` redirects to `/admin/login` when logged out.
3. Request a magic link (or sign in with a password, if you've set one) and confirm you land back
   on `/admin`, authenticated.
4. The `OrgSwitcher` shows only orgs you were granted via step 5's SQL insert.
5. Sign out, then hit `/admin` directly again — confirm it redirects to login again (session
   actually cleared, not just hidden client-side).
6. Re-run the P0 acceptance-test walkthrough from `docs/build-status.md` Phase I end-to-end,
   authenticated, against the live domain — this is the same walkthrough already verified against
   localhost; running it again here is what proves nothing broke in the move to production.

## What's still simplified after this deployment

See `docs/build-status.md`'s "Known simplifications" for the full list. The two most relevant
here: the admin dashboard still reads from an in-memory store that resets on every cold
start/redeploy (real customer data entered after this deployment is not yet durably persisted —
see that doc's Phase 3 notes), and rate limiting is in-memory and not correctly shared across
Vercel's multiple serverless instances (webhook idempotency was fixed to use Supabase in this
pass; rate limiting was deliberately left as-is rather than adding a new Redis/Upstash dependency
before real traffic justifies it).

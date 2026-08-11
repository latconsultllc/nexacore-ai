-- NexaCore AI — initial schema
-- Mirrors src/lib/types/domain.ts. Run via `supabase db push` (or the
-- Supabase SQL editor) against a fresh project. See nexacore-ai/README.md
-- for setup steps.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Organizations & membership
-- ---------------------------------------------------------------------------

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  industry text not null,
  country text not null check (country in ('US', 'CA')),
  currency text not null check (currency in ('USD', 'CAD')),
  timezone text not null,
  website text,
  main_phone text,
  support_email text,
  logo_url text,
  status text not null default 'active' check (status in ('active', 'trial', 'paused')),
  average_job_value numeric not null default 0,
  estimated_close_rate numeric not null default 0,
  city text,
  region text,
  demo_us_phone text,
  demo_ca_phone text,
  ai_disclosure_enabled boolean not null default true,
  ai_disclosure_text text,
  recording_enabled boolean not null default false,
  recording_disclosure_enabled boolean not null default true,
  recording_disclosure_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'viewer' check (role in ('owner', 'admin', 'manager', 'staff', 'viewer')),
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Services, service areas, business hours
-- ---------------------------------------------------------------------------

create table services (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  duration_minutes integer not null default 60,
  is_emergency_service boolean not null default false,
  booking_enabled boolean not null default true,
  pricing_type text not null default 'call_for_quote' check (pricing_type in ('fixed_price', 'starting_price', 'call_for_quote')),
  price_value numeric,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table service_areas (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  city text not null,
  region text not null,
  postal_prefixes text[] not null default '{}'
);

create table business_hours (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  day text not null check (day in ('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun')),
  open_time time,
  close_time time,
  closed boolean not null default false,
  unique (organization_id, day)
);

-- ---------------------------------------------------------------------------
-- Customers & leads
-- ---------------------------------------------------------------------------

create table customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  first_name text,
  last_name text,
  phone text,
  email text,
  service_address text,
  city text,
  region text,
  postal_code text,
  country text check (country in ('US', 'CA')),
  is_existing_customer boolean not null default false,
  sms_consent boolean not null default false,
  sms_consent_at timestamptz,
  email_marketing_consent boolean not null default false,
  email_marketing_consent_at timestamptz,
  privacy_acknowledged_at timestamptz,
  created_at timestamptz not null default now()
);

create table leads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  customer_id uuid references customers(id) on delete set null,
  first_name text,
  last_name text,
  business_name text,
  email text,
  phone text,
  country text check (country in ('US', 'CA')),
  region_or_province text,
  city text,
  website text,
  industry text,
  number_of_locations integer,
  team_size text,
  truck_count integer,
  approximate_call_volume text,
  missed_call_volume text,
  current_answering_method text,
  current_crm text,
  primary_problem text,
  desired_solution text,
  timeline text,
  notes text,
  source text not null check (source in ('AI_WEB_CONCIERGE', 'VOICE_RECEPTIONIST', 'CONTACT_FORM', 'DEMO_BOOKING', 'CALLBACK', 'MANUAL')),
  status text not null default 'NEW' check (status in ('NEW', 'QUALIFIED', 'APPOINTMENT_BOOKED', 'NEEDS_FOLLOW_UP', 'CLOSED_WON', 'CLOSED_LOST')),
  temperature text not null default 'UNKNOWN' check (temperature in ('HOT', 'WARM', 'COLD', 'UNKNOWN')),
  qualification_score integer not null default 0,
  qualification_reasons text[] not null default '{}',
  utm jsonb,
  landing_page text,
  referrer text,
  ai_summary text,
  recommended_demo_focus text,
  web_conversation_id uuid,
  walkthrough_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index leads_organization_id_idx on leads(organization_id);
create index leads_email_idx on leads(organization_id, lower(email));
create index leads_phone_idx on leads(organization_id, phone);

create table lead_timeline_events (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  type text not null,
  label text not null,
  detail text,
  occurred_at timestamptz not null default now()
);

create index lead_timeline_events_lead_id_idx on lead_timeline_events(lead_id);

-- ---------------------------------------------------------------------------
-- Calls
-- ---------------------------------------------------------------------------

create table calls (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  customer_id uuid references customers(id) on delete set null,
  provider text not null default 'mock',
  provider_call_id text not null,
  direction text not null check (direction in ('inbound', 'outbound')),
  from_number text,
  to_number text,
  caller_name text,
  started_at timestamptz not null default now(),
  answered_at timestamptz,
  ended_at timestamptz,
  duration_seconds integer not null default 0,
  status text not null default 'COMPLETED',
  disposition text not null default 'OTHER',
  urgency_level text not null default 'NORMAL' check (urgency_level in ('LOW', 'NORMAL', 'HIGH', 'EMERGENCY')),
  lead_temperature text not null default 'UNKNOWN',
  qualification_score integer not null default 0,
  appointment_booked boolean not null default false,
  appointment_id uuid,
  transferred boolean not null default false,
  transfer_destination text,
  after_hours boolean not null default false,
  recording_url text,
  transcript jsonb not null default '[]',
  analysis jsonb,
  created_at timestamptz not null default now(),
  unique (provider, provider_call_id)
);

create index calls_organization_id_idx on calls(organization_id, started_at desc);

-- ---------------------------------------------------------------------------
-- Appointments
-- ---------------------------------------------------------------------------

create table appointments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  customer_id uuid references customers(id) on delete set null,
  lead_id uuid references leads(id) on delete set null,
  service_id uuid references services(id) on delete set null,
  customer_name text not null,
  customer_phone text,
  service_name text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  timezone text not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'confirmed', 'completed', 'cancelled', 'no_show')),
  source text not null default 'AI Receptionist',
  notes text,
  external_calendar_id text,
  created_at timestamptz not null default now()
);

create index appointments_organization_id_idx on appointments(organization_id, start_at);
-- Prevent double-booking the same organization for overlapping windows at
-- the database level (defense in depth on top of the application check in
-- InternalCalendarProvider).
create extension if not exists btree_gist;
alter table appointments
  add constraint appointments_no_overlap
  exclude using gist (
    organization_id with =,
    tstzrange(start_at, end_at) with &&
  )
  where (status != 'cancelled');

-- ---------------------------------------------------------------------------
-- Web concierge
-- ---------------------------------------------------------------------------

create table web_conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  anonymous_visitor_id text not null,
  lead_id uuid references leads(id) on delete set null,
  status text not null default 'ANONYMOUS',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  summary text,
  intent text,
  lead_score integer not null default 0,
  last_message_at timestamptz not null default now(),
  landing_page text,
  utm jsonb,
  known_facts jsonb not null default '{}'
);

create index web_conversations_organization_id_idx on web_conversations(organization_id, last_message_at desc);
create index web_conversations_visitor_id_idx on web_conversations(anonymous_visitor_id);

create table web_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references web_conversations(id) on delete cascade,
  role text not null check (role in ('visitor', 'assistant', 'system')),
  content text not null,
  tool_name text,
  created_at timestamptz not null default now()
);

create index web_messages_conversation_id_idx on web_messages(conversation_id, created_at);

create table conversation_handoffs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  from_channel text not null check (from_channel in ('web', 'voice', 'human')),
  to_channel text not null check (to_channel in ('web', 'voice', 'human')),
  context_summary text,
  handoff_token text not null unique,
  created_at timestamptz not null default now(),
  claimed_at timestamptz
);

create table callback_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  name text not null,
  phone text not null,
  timezone text,
  preferred_time text not null check (preferred_time in ('now', 'today', 'tomorrow')),
  reason text,
  status text not null default 'pending' check (status in ('pending', 'scheduled', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Sales (NexaCore's own pipeline — see docs/architecture.md for the
-- documented simplification in this build re: tenant vs. platform sales data)
-- ---------------------------------------------------------------------------

create table sales_walkthroughs (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads(id) on delete set null,
  name text not null,
  email text not null,
  company text,
  start_at timestamptz not null,
  end_at timestamptz not null,
  timezone text not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled')),
  provider text not null default 'mock' check (provider in ('calcom', 'mock')),
  provider_booking_id text,
  created_at timestamptz not null default now()
);

create table demo_sessions (
  id uuid primary key default gen_random_uuid(),
  visitor_session_id text not null,
  lead_id uuid references leads(id) on delete set null,
  industry text,
  scenario text,
  voice_call_id uuid references calls(id) on delete set null,
  web_conversation_id uuid references web_conversations(id) on delete set null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  outcome text,
  walkthrough_booked boolean not null default false
);

-- ---------------------------------------------------------------------------
-- Knowledge base
-- ---------------------------------------------------------------------------

create table knowledge_base_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  category text not null,
  visibility text not null default 'PUBLIC' check (visibility in ('PUBLIC', 'AGENT_INTERNAL', 'ADMIN_ONLY')),
  question text not null,
  answer text not null,
  created_at timestamptz not null default now()
);

create index knowledge_base_entries_org_visibility_idx on knowledge_base_entries(organization_id, visibility);

-- ---------------------------------------------------------------------------
-- Webhook idempotency (Telnyx, Cal.com, generic outbound)
-- ---------------------------------------------------------------------------

create table webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  event_type text,
  payload jsonb,
  processed_at timestamptz not null default now(),
  unique (provider, event_id)
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
-- The service role key (used server-side only — see
-- src/lib/supabase/server.ts createSupabaseAdminClient) bypasses RLS
-- entirely, which is what every route handler in this build currently uses.
-- These policies matter once a signed-in dashboard user queries via the
-- browser/server client with the anon key + their session, which this build
-- does not yet do (no login UI — see docs/build-status.md).

alter table organizations enable row level security;
alter table organization_members enable row level security;
alter table services enable row level security;
alter table service_areas enable row level security;
alter table business_hours enable row level security;
alter table customers enable row level security;
alter table leads enable row level security;
alter table lead_timeline_events enable row level security;
alter table calls enable row level security;
alter table appointments enable row level security;
alter table web_conversations enable row level security;
alter table web_messages enable row level security;
alter table conversation_handoffs enable row level security;
alter table callback_requests enable row level security;
alter table sales_walkthroughs enable row level security;
alter table demo_sessions enable row level security;
alter table knowledge_base_entries enable row level security;
alter table webhook_events enable row level security;

create or replace function is_member_of(org_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from organization_members
    where organization_id = org_id and user_id = auth.uid()
  );
$$;

create policy "members can read their organization" on organizations
  for select using (is_member_of(id));

create policy "members can read their membership rows" on organization_members
  for select using (user_id = auth.uid());

create policy "members can read services" on services
  for select using (is_member_of(organization_id));
create policy "members can read service areas" on service_areas
  for select using (is_member_of(organization_id));
create policy "members can read business hours" on business_hours
  for select using (is_member_of(organization_id));
create policy "members can read customers" on customers
  for select using (is_member_of(organization_id));
create policy "members can manage leads" on leads
  for all using (is_member_of(organization_id)) with check (is_member_of(organization_id));
create policy "members can read lead timeline" on lead_timeline_events
  for select using (is_member_of((select organization_id from leads where leads.id = lead_id)));
create policy "members can read calls" on calls
  for select using (is_member_of(organization_id));
create policy "members can manage appointments" on appointments
  for all using (is_member_of(organization_id)) with check (is_member_of(organization_id));
create policy "members can read web conversations" on web_conversations
  for select using (is_member_of(organization_id));
create policy "members can read web messages" on web_messages
  for select using (is_member_of((select organization_id from web_conversations where web_conversations.id = conversation_id)));
create policy "members can read handoffs" on conversation_handoffs
  for select using (is_member_of(organization_id));
create policy "members can read callback requests" on callback_requests
  for select using (is_member_of(organization_id));
create policy "members can read knowledge" on knowledge_base_entries
  for select using (is_member_of(organization_id) and visibility != 'ADMIN_ONLY' or is_member_of(organization_id));

-- sales_walkthroughs / demo_sessions / webhook_events are platform-level
-- (not organization-scoped in this build) — service role only until
-- NexaCore's own staff auth is built.

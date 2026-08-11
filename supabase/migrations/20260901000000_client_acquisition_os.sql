-- NexaCore AI — Client Acquisition OS expansion
-- Additive on top of 20260808000000_init_schema.sql. Mirrors
-- src/lib/types/domain.ts's PipelineStage/AcquisitionSource additions and
-- src/lib/types/growth.ts's new entities. See docs/architecture.md for the
-- modeling decisions (why estimates/jobs/revenue_events are separate tables
-- but opportunities/pipeline_stages/lead_activities are not).

-- ---------------------------------------------------------------------------
-- Leads: rename status -> pipeline_stage, extend values, add new columns
-- ---------------------------------------------------------------------------

alter table leads rename column status to pipeline_stage;
alter table leads drop constraint if exists leads_status_check;

-- Old status values map onto the new stage set as follows (applied to any
-- pre-existing rows from the prior migration/seed before the app-level
-- rename takes effect): NEW->NEW, QUALIFIED->QUALIFIED,
-- APPOINTMENT_BOOKED->APPOINTMENT_BOOKED, NEEDS_FOLLOW_UP->FOLLOW_UP,
-- CLOSED_WON->WON, CLOSED_LOST->LOST. Must run BEFORE the new check
-- constraint below, since the old constraint was just dropped and existing
-- rows may still hold the old values it used to enforce.
update leads set pipeline_stage = 'FOLLOW_UP' where pipeline_stage = 'NEEDS_FOLLOW_UP';
update leads set pipeline_stage = 'WON' where pipeline_stage = 'CLOSED_WON';
update leads set pipeline_stage = 'LOST' where pipeline_stage = 'CLOSED_LOST';

alter table leads add constraint leads_pipeline_stage_check
  check (pipeline_stage in (
    'NEW', 'CONTACTED', 'QUALIFIED', 'APPOINTMENT_BOOKED', 'ESTIMATE_SCHEDULED',
    'ESTIMATE_SENT', 'FOLLOW_UP', 'WON', 'LOST', 'REACTIVATION'
  ));

alter table leads
  add column acquisition_source text not null default 'UNKNOWN'
    check (acquisition_source in (
      'GOOGLE_ADS', 'GOOGLE_LSA', 'GOOGLE_BUSINESS_PROFILE', 'GOOGLE_ORGANIC',
      'META_ADS', 'FACEBOOK', 'INSTAGRAM', 'DIRECT', 'REFERRAL', 'WEBSITE',
      'AI_CHAT', 'PHONE', 'SMS', 'EMAIL', 'MANUAL', 'UNKNOWN'
    )),
  add column estimated_value numeric,
  add column actual_revenue numeric,
  add column won_at timestamptz,
  add column lost_at timestamptz,
  add column lost_reason text,
  add column referral_source_lead_id uuid references leads(id) on delete set null,
  add column lead_received_at timestamptz,
  add column first_ai_response_at timestamptz,
  add column first_human_response_at timestamptz,
  add column appointment_booked_at timestamptz,
  add column attribution jsonb;

alter table appointments add column appointment_type text
  check (appointment_type in ('service_call', 'estimate', 'installation', 'follow_up'));

-- ---------------------------------------------------------------------------
-- Campaigns, spend, attribution, tracking numbers, landing pages
-- ---------------------------------------------------------------------------

create table campaigns (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  channel text not null check (channel in ('GOOGLE_ADS', 'GOOGLE_LSA', 'META_ADS', 'ORGANIC', 'REFERRAL', 'OTHER')),
  status text not null default 'draft' check (status in ('draft', 'active', 'paused', 'completed')),
  start_date date,
  end_date date,
  is_demo_mode boolean not null default true,
  created_at timestamptz not null default now()
);

-- Schema-only this pass — no store/UI wiring yet; here so a future real
-- AdvertisingProvider (Google Ads / Meta Ads) has somewhere to write.
create table ad_groups (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns(id) on delete cascade,
  name text not null,
  status text not null default 'draft' check (status in ('draft', 'active', 'paused', 'completed'))
);

create table campaign_spend (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  campaign_id uuid not null references campaigns(id) on delete cascade,
  spend_date date not null,
  amount numeric not null,
  source text not null default 'manual' check (source in ('manual', 'import', 'webhook'))
);

create index campaign_spend_campaign_id_idx on campaign_spend(campaign_id, spend_date);

create table landing_pages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  slug text not null unique,
  title text not null,
  service_id uuid references services(id) on delete set null,
  city text not null,
  campaign_id uuid references campaigns(id) on delete set null,
  hero_headline text not null,
  hero_subhead text not null,
  offer text not null,
  benefits jsonb not null default '[]',
  trust_points jsonb not null default '[]',
  service_area_cities text[] not null default '{}',
  faqs jsonb not null default '[]',
  concierge_opening_message text not null,
  phone_cta_number text,
  booking_cta_enabled boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table tracking_numbers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  campaign_id uuid references campaigns(id) on delete set null,
  landing_page_id uuid references landing_pages(id) on delete set null,
  phone_number text not null,
  label text not null,
  acquisition_source text not null,
  created_at timestamptz not null default now()
);

create table attribution_touchpoints (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  visitor_id text,
  type text not null check (type in ('page_view', 'ad_click', 'form_submit', 'call', 'sms', 'web_chat', 'email_open')),
  acquisition_source text not null,
  campaign_id uuid references campaigns(id) on delete set null,
  landing_page_id uuid references landing_pages(id) on delete set null,
  tracking_number_id uuid references tracking_numbers(id) on delete set null,
  utm jsonb,
  gclid text,
  fbclid text,
  occurred_at timestamptz not null default now()
);

create index attribution_touchpoints_lead_id_idx on attribution_touchpoints(lead_id);
create index attribution_touchpoints_org_idx on attribution_touchpoints(organization_id, occurred_at desc);

-- ---------------------------------------------------------------------------
-- Estimates, jobs, revenue events
-- ---------------------------------------------------------------------------

create table jobs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  appointment_id uuid references appointments(id) on delete set null,
  customer_id uuid references customers(id) on delete set null,
  service_id uuid references services(id) on delete set null,
  service_name text not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'in_progress', 'completed', 'cancelled')),
  completed_at timestamptz,
  estimated_value numeric,
  actual_revenue numeric,
  created_at timestamptz not null default now()
);

create index jobs_organization_id_idx on jobs(organization_id, status);

create table estimates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  lead_id uuid not null references leads(id) on delete cascade,
  job_id uuid references jobs(id) on delete set null,
  appointment_id uuid references appointments(id) on delete set null,
  service_name text not null,
  estimated_value numeric not null,
  sent_at timestamptz not null default now(),
  status text not null default 'sent' check (status in ('sent', 'viewed', 'accepted', 'expired', 'declined')),
  follow_up_cadence_days int[] not null default '{1,3,7,14}',
  last_follow_up_at timestamptz,
  next_follow_up_at timestamptz,
  created_at timestamptz not null default now()
);

create index estimates_org_next_followup_idx on estimates(organization_id, next_follow_up_at);

create table revenue_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  job_id uuid references jobs(id) on delete set null,
  type text not null check (type in ('won', 'lost', 'reactivated', 'refund')),
  amount numeric not null,
  occurred_at timestamptz not null default now(),
  note text
);

create index revenue_events_org_idx on revenue_events(organization_id, occurred_at desc);

-- ---------------------------------------------------------------------------
-- Automation engine
-- ---------------------------------------------------------------------------

create table automation_workflows (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  key text not null,
  name text not null,
  trigger text not null check (trigger in (
    'lead.created', 'call.missed', 'call.completed', 'appointment.booked',
    'appointment.completed', 'estimate.created', 'estimate.unanswered',
    'job.completed', 'lead.inactive', 'review.requested'
  )),
  conditions jsonb not null default '{}',
  actions jsonb not null default '[]',
  enabled boolean not null default true,
  cooldown_minutes int not null default 0,
  maximum_runs int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, key)
);

create table automation_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  workflow_id uuid not null references automation_workflows(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  job_id uuid references jobs(id) on delete set null,
  triggered_by text not null,
  status text not null check (status in ('success', 'skipped_cooldown', 'skipped_max_runs', 'failed')),
  actions_run jsonb not null default '[]',
  occurred_at timestamptz not null default now()
);

create index automation_runs_workflow_lead_idx on automation_runs(workflow_id, lead_id, occurred_at desc);

-- ---------------------------------------------------------------------------
-- Reactivation, reviews, referrals
-- ---------------------------------------------------------------------------

create table reactivation_campaigns (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  audience_filter jsonb not null default '{}',
  offer text not null,
  message_template text not null,
  channels text[] not null default '{}',
  schedule jsonb,
  follow_up_rules jsonb,
  status text not null default 'draft' check (status in ('draft', 'active', 'completed', 'cancelled')),
  created_by text not null default 'ai_drafted_pending_approval' check (created_by in ('ai_drafted_pending_approval', 'staff')),
  created_at timestamptz not null default now()
);

create table review_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  job_id uuid references jobs(id) on delete set null,
  sent_at timestamptz not null default now(),
  channel text not null check (channel in ('sms', 'email')),
  status text not null default 'sent' check (status in ('sent', 'opened', 'responded', 'declined')),
  rating_received int check (rating_received between 1 and 5),
  feedback_text text,
  created_at timestamptz not null default now()
);

create table referrals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  referring_lead_id uuid not null references leads(id) on delete cascade,
  code text not null,
  sent_via text not null check (sent_via in ('sms', 'email', 'link')),
  sent_at timestamptz not null default now(),
  new_lead_id uuid references leads(id) on delete set null,
  status text not null default 'sent' check (status in ('sent', 'clicked', 'converted')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security — same is_member_of(org_id) pattern as every existing
-- table (see 20260808000000_init_schema.sql). Service role (server-only)
-- bypasses RLS entirely, same posture as the original migration.
-- ---------------------------------------------------------------------------

alter table campaigns enable row level security;
alter table ad_groups enable row level security;
alter table campaign_spend enable row level security;
alter table landing_pages enable row level security;
alter table tracking_numbers enable row level security;
alter table attribution_touchpoints enable row level security;
alter table jobs enable row level security;
alter table estimates enable row level security;
alter table revenue_events enable row level security;
alter table automation_workflows enable row level security;
alter table automation_runs enable row level security;
alter table reactivation_campaigns enable row level security;
alter table review_requests enable row level security;
alter table referrals enable row level security;

create policy "members can manage campaigns" on campaigns
  for all using (is_member_of(organization_id)) with check (is_member_of(organization_id));
create policy "members can read ad groups" on ad_groups
  for select using (is_member_of((select organization_id from campaigns where campaigns.id = campaign_id)));
create policy "members can manage campaign spend" on campaign_spend
  for all using (is_member_of(organization_id)) with check (is_member_of(organization_id));
create policy "members can manage landing pages" on landing_pages
  for all using (is_member_of(organization_id)) with check (is_member_of(organization_id));
create policy "members can read tracking numbers" on tracking_numbers
  for select using (is_member_of(organization_id));
create policy "members can read attribution" on attribution_touchpoints
  for select using (is_member_of(organization_id));
create policy "members can manage jobs" on jobs
  for all using (is_member_of(organization_id)) with check (is_member_of(organization_id));
create policy "members can manage estimates" on estimates
  for all using (is_member_of(organization_id)) with check (is_member_of(organization_id));
create policy "members can read revenue events" on revenue_events
  for select using (is_member_of(organization_id));
create policy "members can manage automation workflows" on automation_workflows
  for all using (is_member_of(organization_id)) with check (is_member_of(organization_id));
create policy "members can read automation runs" on automation_runs
  for select using (is_member_of(organization_id));
create policy "members can manage reactivation campaigns" on reactivation_campaigns
  for all using (is_member_of(organization_id)) with check (is_member_of(organization_id));
create policy "members can read review requests" on review_requests
  for select using (is_member_of(organization_id));
create policy "members can read referrals" on referrals
  for select using (is_member_of(organization_id));

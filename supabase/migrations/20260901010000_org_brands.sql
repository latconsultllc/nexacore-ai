-- Org brands — supports one organization operating multiple customer-facing
-- brands (e.g. Siesie Cleaning Services + its sibling PyraClean Services)
-- without needing a second Organization row. Leads/calls/appointments/
-- web_conversations/landing_pages can optionally be tagged with which brand
-- captured them, resolved at write time by matching the inbound phone
-- number or landing page against org_brands.phone_e164 / a brand-scoped
-- landing page. Additive only — nullable everywhere, zero behavior change
-- for existing single-brand organizations.

create table org_brands (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  key text not null,               -- stable code-level identifier, e.g. 'siesie' | 'pyraclean'
  name text not null,
  is_primary boolean not null default false,
  phone_e164 text unique,          -- number this brand answers on via Telnyx, if any
  website text,
  support_email text,
  created_at timestamptz not null default now(),
  unique (organization_id, key)
);

alter table leads add column brand_id uuid references org_brands(id) on delete set null;
alter table calls add column brand_id uuid references org_brands(id) on delete set null;
alter table appointments add column brand_id uuid references org_brands(id) on delete set null;
alter table web_conversations add column brand_id uuid references org_brands(id) on delete set null;
alter table landing_pages add column brand_id uuid references org_brands(id) on delete set null;

-- Distinguishes guaranteed vs. "may be able to help" service-area coverage
-- (see check_service_area in app/api/telnyx/tools/route.ts). Defaults true
-- so every existing seeded area keeps its current (unconditional) behavior.
alter table service_areas add column confirmed boolean not null default true;

alter table org_brands enable row level security;

create policy "members can read brands" on org_brands
  for select using (is_member_of(organization_id));
create policy "members can manage brands" on org_brands
  for all using (is_member_of(organization_id)) with check (is_member_of(organization_id));

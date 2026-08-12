// Pushes the same Demo Mode seed data (src/lib/demo-data/seed.ts) into a
// real Supabase project, once one is configured. Run with:
//   npm run db:seed
//
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in
// .env.local (loaded via `next.config.ts`-adjacent dotenv below since this
// runs outside the Next.js process).

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";
import * as seed from "../src/lib/demo-data/seed";
import { STANDARD_HOURS } from "../src/lib/demo-data/seed";
import * as seedGrowth from "../src/lib/demo-data/seed-growth";

dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local — nothing to seed."
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Demo-store ids (e.g. "org_us_hvac") aren't valid uuids, so this script
// mints real uuids and keeps an id-remap table for foreign keys below.
const idMap = new Map<string, string>();
function remap(oldId: string): string {
  if (!idMap.has(oldId)) idMap.set(oldId, crypto.randomUUID());
  return idMap.get(oldId)!;
}

async function main() {
  console.log(`Seeding ${url} ...`);

  // Organizations keep their real (already-uuid) ids from seed.ts — the
  // running app references ORG_US_ID/ORG_CA_ID directly for runtime writes,
  // so these must match rather than being remapped to random uuids.
  seed.organizations.forEach((org) => idMap.set(org.id, org.id));

  const orgRows = seed.organizations.map((org) => ({
    id: remap(org.id),
    name: org.name,
    slug: org.slug,
    industry: org.industry,
    country: org.country,
    currency: org.currency,
    timezone: org.timezone,
    website: org.website,
    main_phone: org.mainPhone,
    support_email: org.supportEmail,
    status: org.status,
    average_job_value: org.averageJobValue,
    estimated_close_rate: org.estimatedCloseRate,
    city: org.city,
    region: org.region,
    demo_us_phone: org.demoUsPhone,
    demo_ca_phone: org.demoCaPhone,
  }));
  await upsert("organizations", orgRows);

  // Per-org overrides (e.g. Siesie's 24/7 hours) win over STANDARD_HOURS —
  // see seed.businessHours and internal-calendar-provider.ts, which use the
  // same fallback so the in-memory store and Supabase never disagree.
  const hoursRows = seed.organizations.flatMap((org) => {
    const overrides = seed.businessHours.filter((h) => h.organizationId === org.id);
    const hours = overrides.length > 0 ? overrides : STANDARD_HOURS;
    return hours.map((h) => ({
      organization_id: remap(org.id),
      day: h.day,
      open_time: h.open ?? null,
      close_time: h.close ?? null,
      closed: h.closed,
    }));
  });
  await upsert("business_hours", hoursRows, "organization_id,day");

  const brandRows = seed.brands.map((b) => ({
    id: remap(b.id),
    organization_id: remap(b.organizationId),
    key: b.key,
    name: b.name,
    is_primary: b.isPrimary,
    phone_e164: b.phoneE164 ?? null,
    website: b.website ?? null,
    support_email: b.supportEmail ?? null,
  }));
  await upsert("org_brands", brandRows, "organization_id,key");

  const serviceRows = seed.services.map((s) => ({
    id: remap(s.id),
    organization_id: remap(s.organizationId),
    name: s.name,
    description: s.description,
    duration_minutes: s.durationMinutes,
    is_emergency_service: s.isEmergencyService,
    booking_enabled: s.bookingEnabled,
    pricing_type: s.pricingType,
    price_value: s.priceValue ?? null,
    active: s.active,
  }));
  await upsert("services", serviceRows);

  const areaRows = seed.serviceAreas.map((a) => ({
    id: remap(a.id),
    organization_id: remap(a.organizationId),
    city: a.city,
    region: a.region,
    postal_prefixes: a.postalPrefixes,
    confirmed: a.confirmed ?? true,
  }));
  await upsert("service_areas", areaRows);

  const knowledgeRows = seed.knowledgeEntries.map((k) => ({
    id: remap(k.id),
    organization_id: remap(k.organizationId),
    category: k.category,
    visibility: k.visibility,
    question: k.question,
    answer: k.answer,
  }));
  await upsert("knowledge_base_entries", knowledgeRows);

  const customerRows = seed.customers.map((c) => ({
    id: remap(c.id),
    organization_id: remap(c.organizationId),
    first_name: c.firstName,
    last_name: c.lastName,
    phone: c.phone,
    email: c.email,
    service_address: c.serviceAddress,
    city: c.city,
    region: c.region,
    postal_code: c.postalCode,
    country: c.country,
    is_existing_customer: c.isExistingCustomer,
    sms_consent: c.smsConsent,
  }));
  await upsert("customers", customerRows);

  const leadRows = seed.leads.map((l) => ({
    id: remap(l.id),
    organization_id: remap(l.organizationId),
    first_name: l.firstName,
    last_name: l.lastName,
    business_name: l.businessName,
    email: l.email,
    phone: l.phone,
    country: l.country,
    region_or_province: l.regionOrProvince,
    city: l.city,
    industry: l.industry,
    truck_count: l.truckCount,
    missed_call_volume: l.missedCallVolume,
    primary_problem: l.primaryProblem,
    source: l.source,
    pipeline_stage: l.pipelineStage,
    acquisition_source: l.acquisitionSource,
    temperature: l.temperature,
    qualification_score: l.qualificationScore,
    qualification_reasons: l.qualificationReasons,
    ai_summary: l.aiSummary,
    recommended_demo_focus: l.recommendedDemoFocus,
    estimated_value: l.estimatedValue,
    actual_revenue: l.actualRevenue,
    won_at: l.wonAt,
    lost_at: l.lostAt,
    lost_reason: l.lostReason,
    lead_received_at: l.leadReceivedAt,
    first_ai_response_at: l.firstAiResponseAt,
    first_human_response_at: l.firstHumanResponseAt,
    appointment_booked_at: l.appointmentBookedAt,
    attribution: l.attribution ?? {},
  }));
  await upsert("leads", leadRows);

  const apptRows = seed.appointments.map((a) => ({
    id: remap(a.id),
    organization_id: remap(a.organizationId),
    lead_id: a.leadId ? remap(a.leadId) : null,
    service_id: remap(a.serviceId),
    customer_name: a.customerName,
    customer_phone: a.customerPhone,
    service_name: a.serviceName,
    start_at: a.startAt,
    end_at: a.endAt,
    timezone: a.timezone,
    status: a.status,
    source: a.source,
    notes: a.notes,
  }));
  await upsert("appointments", apptRows);

  const callRows = seed.calls.map((c) => ({
    id: remap(c.id),
    organization_id: remap(c.organizationId),
    lead_id: c.leadId ? remap(c.leadId) : null,
    customer_id: c.customerId ? remap(c.customerId) : null,
    provider: c.provider,
    provider_call_id: c.providerCallId,
    direction: c.direction,
    from_number: c.fromNumber,
    to_number: c.toNumber,
    caller_name: c.callerName,
    started_at: c.startedAt,
    answered_at: c.answeredAt,
    ended_at: c.endedAt,
    duration_seconds: c.durationSeconds,
    status: c.status,
    disposition: c.disposition,
    urgency_level: c.urgencyLevel,
    lead_temperature: c.leadTemperature,
    qualification_score: c.qualificationScore,
    appointment_booked: c.appointmentBooked,
    appointment_id: c.appointmentId ? remap(c.appointmentId) : null,
    transferred: c.transferred,
    transfer_destination: c.transferDestination,
    after_hours: c.afterHours,
    transcript: c.transcript,
    analysis: c.analysis,
  }));
  await upsert("calls", callRows, "provider,provider_call_id");

  const webConvRows = seed.webConversations.map((w) => ({
    id: remap(w.id),
    organization_id: remap(w.organizationId),
    anonymous_visitor_id: w.anonymousVisitorId,
    lead_id: w.leadId ? remap(w.leadId) : null,
    status: w.status,
    started_at: w.startedAt,
    ended_at: w.endedAt,
    summary: w.summary,
    intent: w.intent,
    lead_score: w.leadScore,
    last_message_at: w.lastMessageAt,
    landing_page: w.landingPage,
    known_facts: w.knownFacts ?? {},
  }));
  await upsert("web_conversations", webConvRows);

  const webMsgRows = seed.webConversations.flatMap((w) =>
    w.messages.map((m) => ({
      id: remap(m.id),
      conversation_id: remap(w.id),
      role: m.role,
      content: m.content,
      created_at: m.createdAt,
    }))
  );
  await upsert("web_messages", webMsgRows);

  const walkthroughRows = seed.walkthroughs.map((w) => ({
    id: remap(w.id),
    lead_id: w.leadId ? remap(w.leadId) : null,
    name: w.name,
    email: w.email,
    company: w.company,
    start_at: w.startAt,
    end_at: w.endAt,
    timezone: w.timezone,
    status: w.status,
    provider: w.provider,
  }));
  await upsert("sales_walkthroughs", walkthroughRows);

  // --- Client Acquisition OS tables (FK dependency order) -----------------

  const campaignRows = seedGrowth.campaigns.map((c) => ({
    id: remap(c.id),
    organization_id: remap(c.organizationId),
    name: c.name,
    channel: c.channel,
    status: c.status,
    start_date: c.startDate ?? null,
    end_date: c.endDate ?? null,
    is_demo_mode: c.isDemoMode,
  }));
  await upsert("campaigns", campaignRows);

  const campaignSpendRows = seedGrowth.campaignSpend.map((s) => ({
    id: remap(s.id),
    organization_id: remap(s.organizationId),
    campaign_id: remap(s.campaignId),
    spend_date: s.spendDate,
    amount: s.amount,
    source: s.source,
  }));
  await upsert("campaign_spend", campaignSpendRows);

  const trackingNumberRows = seedGrowth.trackingNumbers.map((t) => ({
    id: remap(t.id),
    organization_id: remap(t.organizationId),
    campaign_id: t.campaignId ? remap(t.campaignId) : null,
    landing_page_id: t.landingPageId ? remap(t.landingPageId) : null,
    phone_number: t.phoneNumber,
    label: t.label,
    acquisition_source: t.acquisitionSource,
  }));
  await upsert("tracking_numbers", trackingNumberRows);

  const landingPageRows = seedGrowth.landingPages.map((p) => ({
    id: remap(p.id),
    organization_id: remap(p.organizationId),
    slug: p.slug,
    title: p.title,
    service_id: p.serviceId ? remap(p.serviceId) : null,
    city: p.city,
    campaign_id: p.campaignId ? remap(p.campaignId) : null,
    hero_headline: p.heroHeadline,
    hero_subhead: p.heroSubhead,
    offer: p.offer,
    benefits: p.benefits,
    trust_points: p.trustPoints,
    service_area_cities: p.serviceAreaCities,
    faqs: p.faqs,
    concierge_opening_message: p.conciergeOpeningMessage,
    phone_cta_number: p.phoneCtaNumber ?? null,
    booking_cta_enabled: p.bookingCtaEnabled,
    active: p.active,
  }));
  await upsert("landing_pages", landingPageRows, "slug");

  const touchpointRows = seedGrowth.attributionTouchpoints.map((t) => ({
    id: remap(t.id),
    organization_id: remap(t.organizationId),
    lead_id: t.leadId ? remap(t.leadId) : null,
    visitor_id: t.visitorId ?? null,
    type: t.type,
    acquisition_source: t.acquisitionSource,
    campaign_id: t.campaignId ? remap(t.campaignId) : null,
    landing_page_id: t.landingPageId ? remap(t.landingPageId) : null,
    tracking_number_id: t.trackingNumberId ? remap(t.trackingNumberId) : null,
    utm: t.utm ?? null,
    gclid: t.gclid ?? null,
    fbclid: t.fbclid ?? null,
    occurred_at: t.occurredAt,
  }));
  await upsert("attribution_touchpoints", touchpointRows);

  const jobRows = seedGrowth.jobs.map((j) => ({
    id: remap(j.id),
    organization_id: remap(j.organizationId),
    lead_id: j.leadId ? remap(j.leadId) : null,
    appointment_id: j.appointmentId ? remap(j.appointmentId) : null,
    customer_id: j.customerId ? remap(j.customerId) : null,
    service_id: j.serviceId ? remap(j.serviceId) : null,
    service_name: j.serviceName,
    status: j.status,
    completed_at: j.completedAt ?? null,
    estimated_value: j.estimatedValue ?? null,
    actual_revenue: j.actualRevenue ?? null,
  }));
  await upsert("jobs", jobRows);

  const estimateRows = seedGrowth.estimates.map((e) => ({
    id: remap(e.id),
    organization_id: remap(e.organizationId),
    lead_id: remap(e.leadId),
    job_id: e.jobId ? remap(e.jobId) : null,
    appointment_id: e.appointmentId ? remap(e.appointmentId) : null,
    service_name: e.serviceName,
    estimated_value: e.estimatedValue,
    sent_at: e.sentAt,
    status: e.status,
    follow_up_cadence_days: e.followUpCadenceDays,
    last_follow_up_at: e.lastFollowUpAt ?? null,
    next_follow_up_at: e.nextFollowUpAt ?? null,
  }));
  await upsert("estimates", estimateRows);

  const revenueEventRows = seedGrowth.revenueEvents.map((e) => ({
    id: remap(e.id),
    organization_id: remap(e.organizationId),
    lead_id: e.leadId ? remap(e.leadId) : null,
    job_id: e.jobId ? remap(e.jobId) : null,
    type: e.type,
    amount: e.amount,
    occurred_at: e.occurredAt,
    note: e.note ?? null,
  }));
  await upsert("revenue_events", revenueEventRows);

  const workflowRows = seedGrowth.automationWorkflows.map((w) => ({
    id: remap(w.id),
    organization_id: remap(w.organizationId),
    key: w.key,
    name: w.name,
    trigger: w.trigger,
    conditions: w.conditions,
    actions: w.actions,
    enabled: w.enabled,
    cooldown_minutes: w.cooldownMinutes,
    maximum_runs: w.maximumRuns ?? null,
  }));
  await upsert("automation_workflows", workflowRows, "organization_id,key");

  const reactivationRows = seedGrowth.reactivationCampaigns.map((c) => ({
    id: remap(c.id),
    organization_id: remap(c.organizationId),
    name: c.name,
    audience_filter: c.audienceFilter,
    offer: c.offer,
    message_template: c.messageTemplate,
    channels: c.channels,
    schedule: c.schedule ?? null,
    follow_up_rules: c.followUpRules ?? null,
    status: c.status,
    created_by: c.createdBy,
  }));
  await upsert("reactivation_campaigns", reactivationRows);

  const reviewRequestRows = seedGrowth.reviewRequests.map((r) => ({
    id: remap(r.id),
    organization_id: remap(r.organizationId),
    lead_id: r.leadId ? remap(r.leadId) : null,
    job_id: r.jobId ? remap(r.jobId) : null,
    sent_at: r.sentAt,
    channel: r.channel,
    status: r.status,
    rating_received: r.ratingReceived ?? null,
    feedback_text: r.feedbackText ?? null,
  }));
  await upsert("review_requests", reviewRequestRows);

  const referralRows = seedGrowth.referrals.map((r) => ({
    id: remap(r.id),
    organization_id: remap(r.organizationId),
    referring_lead_id: remap(r.referringLeadId),
    code: r.code,
    sent_via: r.sentVia,
    sent_at: r.sentAt,
    new_lead_id: r.newLeadId ? remap(r.newLeadId) : null,
    status: r.status,
  }));
  await upsert("referrals", referralRows);

  console.log("Done.");
}

async function upsert(table: string, rows: unknown[], conflictKey = "id") {
  if (rows.length === 0) return;
  const { error } = await supabase.from(table).upsert(rows, { onConflict: conflictKey });
  if (error) {
    console.error(`Failed seeding ${table}:`, error.message);
    process.exitCode = 1;
  } else {
    console.log(`  ${table}: ${rows.length} rows`);
  }
}

main();

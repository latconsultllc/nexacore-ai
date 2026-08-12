// Client Acquisition OS seed data — campaigns, attribution, landing pages,
// estimates/jobs/revenue, automation workflows, reactivation, reviews,
// referrals. Kept separate from seed.ts (which is already 500+ lines) rather
// than folded in; imported by store.ts's createStore() the same way
// seed.ts's arrays are. Reuses seed.ts's nextApptSlot/org constants/services
// rather than re-deriving anything — see that file's comment on why.
//
// Deliberately seeds a couple of stale FOLLOW_UP leads with an unfollowed
// estimate each (see seed.ts's EXTRA_LEADS) so the Lost Revenue Intelligence
// screen (Phase F) isn't empty on first load, and gives the signature lead
// (Apex Plumbing) an attribution touchpoint so the Attribution page (Phase C)
// has something real to show immediately.

import type {
  AttributionTouchpoint,
  AutomationWorkflow,
  Campaign,
  CampaignSpend,
  Estimate,
  Job,
  LandingPage,
  ReactivationCampaign,
  Referral,
  RevenueEvent,
  ReviewRequest,
  TrackingNumber,
} from "@/lib/types/growth";
import { BRAND_PYRACLEAN_ID, ORG_CA_ID, ORG_SIESIE_ID, ORG_US_ID, SIGNATURE_LEAD_ID, leads, services } from "./seed";

let counter = 0;
function gid(prefix: string): string {
  counter += 1;
  return `${prefix}_${counter.toString(36)}`;
}

function daysAgoIso(days: number, hour = 10, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function serviceIdByName(name: string): string {
  const svc = services.find((s) => s.name === name);
  if (!svc) throw new Error(`seed-growth: no service named "${name}" in seed.ts`);
  return svc.id;
}

// ---------------------------------------------------------------------------
// Campaigns + spend
// ---------------------------------------------------------------------------

const CAMPAIGN_US_ID = gid("camp");
const CAMPAIGN_CA_ID = gid("camp");

export const campaigns: Campaign[] = [
  {
    id: CAMPAIGN_US_ID,
    organizationId: ORG_US_ID,
    name: "Charlotte AC Replacement",
    channel: "GOOGLE_ADS",
    status: "active",
    startDate: daysAgoIso(14).slice(0, 10),
    isDemoMode: true,
    createdAt: daysAgoIso(14),
  },
  {
    id: CAMPAIGN_CA_ID,
    organizationId: ORG_CA_ID,
    name: "Toronto Plumbing Emergency",
    channel: "GOOGLE_ADS",
    status: "active",
    startDate: daysAgoIso(10).slice(0, 10),
    isDemoMode: true,
    createdAt: daysAgoIso(10),
  },
];

export const campaignSpend: CampaignSpend[] = [0, 1, 2, 3, 4].map((i) => ({
  id: gid("spend"),
  organizationId: ORG_US_ID,
  campaignId: CAMPAIGN_US_ID,
  spendDate: daysAgoIso(4 - i).slice(0, 10),
  amount: 300,
  source: "manual" as const,
}));

// ---------------------------------------------------------------------------
// Tracking numbers + attribution touchpoints
// ---------------------------------------------------------------------------

export const trackingNumbers: TrackingNumber[] = [
  {
    id: gid("track"),
    organizationId: ORG_US_ID,
    campaignId: CAMPAIGN_US_ID,
    phoneNumber: "+17045550188",
    label: "Google Ads — Charlotte AC Replacement",
    acquisitionSource: "GOOGLE_ADS",
    createdAt: daysAgoIso(14),
  },
  {
    id: gid("track"),
    organizationId: ORG_CA_ID,
    campaignId: CAMPAIGN_CA_ID,
    phoneNumber: "+14165550166",
    label: "Google Ads — Toronto Plumbing Emergency",
    acquisitionSource: "GOOGLE_ADS",
    createdAt: daysAgoIso(10),
  },
];

export const attributionTouchpoints: AttributionTouchpoint[] = [
  // Anonymous ad clicks for the US campaign, unconverted — gives the
  // Campaigns/Attribution pages real traffic numbers beyond just the
  // signature lead.
  ...[0, 1, 2].map((i) => ({
    id: gid("touch"),
    organizationId: ORG_US_ID,
    visitorId: `anon_${i}`,
    type: "ad_click" as const,
    acquisitionSource: "GOOGLE_ADS" as const,
    campaignId: CAMPAIGN_US_ID,
    gclid: `demo-gclid-${i}`,
    occurredAt: daysAgoIso(3 - i, 9 + i),
  })),
  // The signature lead's own journey — landed on the plumbing industry page
  // organically, then submitted the concierge form.
  {
    id: gid("touch"),
    organizationId: ORG_CA_ID,
    leadId: SIGNATURE_LEAD_ID,
    type: "page_view",
    acquisitionSource: "WEBSITE",
    utm: undefined,
    occurredAt: daysAgoIso(2, 14, 29),
  },
  {
    id: gid("touch"),
    organizationId: ORG_CA_ID,
    leadId: SIGNATURE_LEAD_ID,
    type: "form_submit",
    acquisitionSource: "WEBSITE",
    occurredAt: daysAgoIso(2, 14, 37),
  },
];

// ---------------------------------------------------------------------------
// Landing pages — curated, real copy per page, tied to actual seeded
// services. Only US (HVAC) and CA (Plumbing) services exist in this build,
// so pages cover those rather than the spec's full example list (roofing/
// electrical aren't offered by either seeded org).
// ---------------------------------------------------------------------------

export const landingPages: LandingPage[] = [
  {
    id: gid("lp"),
    organizationId: ORG_US_ID,
    slug: "emergency-ac-repair-charlotte",
    title: "Emergency AC Repair — Charlotte, NC",
    serviceId: serviceIdByName("Emergency HVAC"),
    city: "Charlotte",
    campaignId: CAMPAIGN_US_ID,
    heroHeadline: "AC Down in the Charlotte Heat? We're On It Today.",
    heroSubhead: "Same-day emergency AC repair across Charlotte and the surrounding area — no overnight waits.",
    offer: "$0 diagnostic fee with same-day repair",
    benefits: ["Same-day emergency dispatch", "Upfront pricing before any work starts", "Licensed, background-checked technicians"],
    trustPoints: ["Serving Charlotte since 2011", "4.8-star average customer rating", "24/7 after-hours coverage"],
    serviceAreaCities: ["Charlotte", "Matthews", "Concord", "Huntersville", "Pineville", "Fort Mill"],
    faqs: [
      { question: "How fast can someone get here?", answer: "Most emergency calls are dispatched same-day, often within a few hours." },
      { question: "Do you charge extra for after-hours?", answer: "Our AI receptionist will always tell you the exact cost before booking — no surprise fees." },
    ],
    conciergeOpeningMessage: "Need help with an AC problem? I can check same-day availability in Charlotte right now — is your system completely down or still running but not cooling?",
    phoneCtaNumber: "+17045550188",
    bookingCtaEnabled: true,
    active: true,
    createdAt: daysAgoIso(14),
  },
  {
    id: gid("lp"),
    organizationId: ORG_US_ID,
    slug: "ac-replacement-charlotte",
    title: "AC Replacement — Charlotte, NC",
    serviceId: serviceIdByName("AC Installation"),
    city: "Charlotte",
    campaignId: CAMPAIGN_US_ID,
    heroHeadline: "A New AC System, Installed Right — Charlotte's Trusted Team.",
    heroSubhead: "Free replacement quotes and flexible financing for Charlotte homeowners ready to upgrade.",
    offer: "Free in-home replacement estimate",
    benefits: ["Free, no-pressure replacement quotes", "Financing options available", "Manufacturer + labor warranty on every install"],
    trustPoints: ["Hundreds of Charlotte installs completed", "Factory-trained technicians", "A+ local reputation"],
    serviceAreaCities: ["Charlotte", "Matthews", "Concord", "Huntersville", "Pineville", "Fort Mill"],
    faqs: [
      { question: "How long does a replacement take?", answer: "Most full system replacements are completed in a single day." },
      { question: "Do you offer financing?", answer: "Yes — ask about current financing options when you book your estimate." },
    ],
    conciergeOpeningMessage: "Thinking about replacing your AC system? I can get you a free in-home estimate — how old is your current system?",
    phoneCtaNumber: "+17045550188",
    bookingCtaEnabled: true,
    active: true,
    createdAt: daysAgoIso(14),
  },
  {
    id: gid("lp"),
    organizationId: ORG_US_ID,
    slug: "furnace-repair-charlotte",
    title: "Furnace Repair — Charlotte, NC",
    serviceId: serviceIdByName("Heating Repair"),
    city: "Charlotte",
    heroHeadline: "Furnace Acting Up? Get It Fixed Before the Cold Snap.",
    heroSubhead: "Fast furnace diagnostics and repair across the greater Charlotte area.",
    offer: "$89 furnace tune-up when paired with a repair visit",
    benefits: ["Same-week appointments", "Transparent, upfront pricing", "Fully stocked trucks for faster fixes"],
    trustPoints: ["Locally owned and operated", "Licensed HVAC technicians", "Serving Charlotte homeowners for over a decade"],
    serviceAreaCities: ["Charlotte", "Matthews", "Concord", "Huntersville"],
    faqs: [{ question: "What if my furnace won't turn on at all?", answer: "That's one of our most common emergency calls — we can usually get someone out the same day." }],
    conciergeOpeningMessage: "Having furnace trouble? Let's figure out what's going on — is it not turning on, making noise, or not heating well?",
    phoneCtaNumber: "+17045550142",
    bookingCtaEnabled: true,
    active: true,
    createdAt: daysAgoIso(14),
  },
  {
    id: gid("lp"),
    organizationId: ORG_CA_ID,
    slug: "drain-cleaning-toronto",
    title: "Drain Cleaning — Toronto, ON",
    serviceId: serviceIdByName("Drain Cleaning"),
    city: "Toronto",
    campaignId: CAMPAIGN_CA_ID,
    heroHeadline: "Slow or Blocked Drain? Toronto's Fastest Drain Cleaning.",
    heroSubhead: "Same-day drain clearing for Toronto homes — kitchen, bathroom, and main line.",
    offer: "Flat-rate drain cleaning, no hourly surprises",
    benefits: ["Same-day appointments available", "Camera inspection on request", "Flat, upfront pricing"],
    trustPoints: ["Trusted across the GTA", "Fully licensed plumbers", "Clean, respectful in-home service"],
    serviceAreaCities: ["Toronto", "Mississauga", "Brampton", "Vaughan", "Markham", "Richmond Hill"],
    faqs: [{ question: "Can you clear a main line blockage?", answer: "Yes — we handle everything from a slow sink to a fully blocked main line." }],
    conciergeOpeningMessage: "Dealing with a slow or blocked drain? I can check same-day availability in Toronto — which drain is giving you trouble?",
    phoneCtaNumber: "+14165550166",
    bookingCtaEnabled: true,
    active: true,
    createdAt: daysAgoIso(10),
  },
  {
    id: gid("lp"),
    organizationId: ORG_CA_ID,
    slug: "water-heater-install-toronto",
    title: "Water Heater Installation — Toronto, ON",
    serviceId: serviceIdByName("Water Heater"),
    city: "Toronto",
    heroHeadline: "New Water Heater, Installed Fast — Toronto's Trusted Plumbers.",
    heroSubhead: "Repair, replacement, and new installation for Toronto homeowners.",
    offer: "Free replacement quote, most installs completed same-day",
    benefits: ["Free in-home quotes", "Tank and tankless options", "Warranty on parts and labor"],
    trustPoints: ["Hundreds of GTA installs completed", "Licensed, insured plumbers", "Upfront, flat-rate pricing"],
    serviceAreaCities: ["Toronto", "Mississauga", "Brampton", "Vaughan", "Markham", "Richmond Hill"],
    faqs: [{ question: "Tank or tankless — which is better?", answer: "Depends on your household size and usage — we'll walk you through the tradeoffs during your quote." }],
    conciergeOpeningMessage: "Looking into a new water heater? I can get you a free quote — is your current one leaking, or just not heating well anymore?",
    phoneCtaNumber: "+14165550118",
    bookingCtaEnabled: true,
    active: true,
    createdAt: daysAgoIso(10),
  },
  {
    id: gid("lp"),
    organizationId: ORG_CA_ID,
    slug: "emergency-plumbing-toronto",
    title: "Emergency Plumbing — Toronto, ON",
    serviceId: serviceIdByName("Emergency Plumbing"),
    city: "Toronto",
    campaignId: CAMPAIGN_CA_ID,
    heroHeadline: "Burst Pipe or Active Flooding? We're On Our Way.",
    heroSubhead: "24/7 emergency plumbing response across the Greater Toronto Area.",
    offer: "No after-hours surcharge on emergency calls",
    benefits: ["24/7 emergency dispatch", "No overnight surcharge", "Licensed plumbers, fully stocked trucks"],
    trustPoints: ["Rapid response across the GTA", "Available nights, weekends, and holidays", "Upfront pricing before work begins"],
    serviceAreaCities: ["Toronto", "Mississauga", "Brampton", "Vaughan", "Markham", "Richmond Hill"],
    faqs: [{ question: "Is there an extra charge for after-hours emergencies?", answer: "No — our pricing is the same regardless of when you call." }],
    conciergeOpeningMessage: "Dealing with a plumbing emergency right now? If anyone is in immediate danger, please call 911 first. Otherwise, tell me what's happening and I'll get you help fast.",
    phoneCtaNumber: "+14165550166",
    bookingCtaEnabled: true,
    active: true,
    createdAt: daysAgoIso(10),
  },
  {
    id: gid("lp"),
    organizationId: ORG_SIESIE_ID,
    // Tags this page as PyraClean's, not Siesie's own — see
    // concierge-service.ts's businessContext, which uses the brand's name
    // instead of the org's when brandId is set.
    brandId: BRAND_PYRACLEAN_ID,
    slug: "pyraclean",
    title: "PyraClean Services — Exterior Cleaning",
    serviceId: serviceIdByName("Pressure & Soft Washing"),
    city: "Charlotte",
    heroHeadline: "Exterior Cleaning for Your Home or Business — PyraClean Services.",
    heroSubhead: "Window cleaning, pressure washing, gutters, roof washing, and storefront glass across the Charlotte metro area — from Siesie Cleaning Services' sibling brand.",
    offer: "Free on-site quote",
    benefits: ["Window cleaning, pressure/soft washing, gutters, roof washing, storefront glass", "Bin washing and car detailing also available", "Charlotte-metro local team"],
    trustPoints: ["Sibling brand to Siesie Cleaning Services", "Serving Charlotte, Ballantyne, Gastonia, and Rock Hill"],
    serviceAreaCities: ["Charlotte", "Ballantyne", "Gastonia", "Rock Hill", "Concord", "Huntersville", "Matthews", "Fort Mill"],
    faqs: [
      { question: "Is PyraClean the same company as Siesie Cleaning Services?", answer: "Yes — PyraClean is Siesie Cleaning Services' sibling brand, focused specifically on exterior cleaning." },
      { question: "Do you serve my area?", answer: "Charlotte, Ballantyne, Gastonia, and Rock Hill are confirmed coverage — a few surrounding towns may also be possible, just ask." },
    ],
    conciergeOpeningMessage: "Looking for exterior cleaning — windows, pressure washing, gutters, or roof washing? I can help figure out what you need and get you a free quote.",
    // Real number, displayed as-is — not routed through NexaCore's phone
    // system (see docs/voice/sia-voice-system-prompt.md's scope note).
    phoneCtaNumber: "+19805755058",
    bookingCtaEnabled: false,
    active: true,
    createdAt: new Date().toISOString(),
  },
];

// ---------------------------------------------------------------------------
// Estimates — includes deliberately-stale, unfollowed ones (see file header)
// ---------------------------------------------------------------------------

// Matched by email, not name: "Marcus"/"Bell" and "Grace"/"Liu" are also in
// seed.ts's CUSTOMER_NAMES, which feeds callToLead()-generated leads pushed
// onto `leads` before EXTRA_LEADS — a name-only find() would silently grab
// that unrelated call-derived lead instead of the intended stale one.
const marcusLead = leads.find((l) => l.email === "marcus@bellhvac.example.com");
const graceLead = leads.find((l) => l.email === "grace.liu@example.ca");

export const estimates: Estimate[] = [
  ...(marcusLead
    ? [
        {
          id: gid("est"),
          organizationId: ORG_US_ID,
          leadId: marcusLead.id,
          serviceName: "AC Installation",
          estimatedValue: 6500,
          sentAt: daysAgoIso(12),
          status: "sent" as const,
          followUpCadenceDays: [1, 3, 7, 14],
          lastFollowUpAt: undefined,
          // In the past — this is what makes it show up as "needs follow-up"
          // in Lost Revenue Intelligence (Phase F) and the automation
          // dispatcher's estimate.unanswered trigger (Phase D).
          nextFollowUpAt: daysAgoIso(9),
          createdAt: daysAgoIso(12),
        },
      ]
    : []),
  ...(graceLead
    ? [
        {
          id: gid("est"),
          organizationId: ORG_CA_ID,
          leadId: graceLead.id,
          serviceName: "Water Heater",
          estimatedValue: 1800,
          sentAt: daysAgoIso(8),
          status: "sent" as const,
          followUpCadenceDays: [1, 3, 7, 14],
          lastFollowUpAt: undefined,
          nextFollowUpAt: daysAgoIso(5),
          createdAt: daysAgoIso(8),
        },
      ]
    : []),
];

// ---------------------------------------------------------------------------
// Jobs + revenue events — demonstrates the Estimated vs. Actual distinction
// ---------------------------------------------------------------------------

const sarahLead = leads.find((l) => l.firstName === "Sarah" && l.lastName === "Jennings");
const JOB_ID = gid("job");

export const jobs: Job[] = sarahLead
  ? [
      {
        id: JOB_ID,
        organizationId: ORG_US_ID,
        leadId: sarahLead.id,
        customerId: undefined,
        serviceId: serviceIdByName("Furnace Installation"),
        serviceName: "Furnace Installation",
        status: "completed",
        completedAt: daysAgoIso(3),
        estimatedValue: 5200,
        // Actual revenue is intentionally different from the estimate —
        // this is manually set at completion time, never derived.
        actualRevenue: 5450,
        createdAt: daysAgoIso(9),
      },
    ]
  : [];

export const revenueEvents: RevenueEvent[] = sarahLead
  ? [
      {
        id: gid("rev"),
        organizationId: ORG_US_ID,
        leadId: sarahLead.id,
        jobId: JOB_ID,
        type: "won",
        amount: 5450,
        occurredAt: daysAgoIso(3),
        note: "Furnace Installation completed",
      },
    ]
  : [];

// ---------------------------------------------------------------------------
// Automation workflows — the 5 curated workflows, seeded per org (see
// automation-engine.ts, Phase D, for the dispatcher that reads these)
// ---------------------------------------------------------------------------

function automationWorkflowsForOrg(organizationId: string): AutomationWorkflow[] {
  const now = daysAgoIso(14);
  return [
    {
      id: gid("wf"),
      organizationId,
      key: "new_lead_response",
      name: "Instant New Lead Response",
      trigger: "lead.created",
      conditions: {},
      actions: ["send_sms", "schedule_followup"],
      enabled: true,
      cooldownMinutes: 0,
      maximumRuns: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: gid("wf"),
      organizationId,
      key: "missed_call_recovery",
      name: "Missed Call Recovery",
      trigger: "call.missed",
      conditions: {},
      actions: ["send_sms", "update_stage"],
      enabled: true,
      cooldownMinutes: 5,
      maximumRuns: 3,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: gid("wf"),
      organizationId,
      key: "estimate_follow_up",
      name: "Estimate Follow-Up Cadence",
      trigger: "estimate.unanswered",
      conditions: {},
      actions: ["send_sms", "schedule_followup"],
      enabled: true,
      cooldownMinutes: 1440,
      maximumRuns: 4,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: gid("wf"),
      organizationId,
      key: "database_reactivation",
      name: "Database Reactivation Outreach",
      trigger: "lead.inactive",
      conditions: {},
      actions: ["send_sms", "send_email"],
      enabled: true,
      cooldownMinutes: 10080,
      maximumRuns: 3,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: gid("wf"),
      organizationId,
      key: "review_request_on_completion",
      name: "Review Request on Job Completion",
      trigger: "job.completed",
      conditions: {},
      actions: ["request_review"],
      enabled: true,
      cooldownMinutes: 0,
      maximumRuns: 1,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export const automationWorkflows: AutomationWorkflow[] = [
  ...automationWorkflowsForOrg(ORG_US_ID),
  ...automationWorkflowsForOrg(ORG_CA_ID),
];

// ---------------------------------------------------------------------------
// Reactivation campaigns, review requests, referrals
// ---------------------------------------------------------------------------

export const reactivationCampaigns: ReactivationCampaign[] = [
  {
    id: gid("reactcamp"),
    organizationId: ORG_US_ID,
    name: "Spring AC Tune-Up Reactivation",
    audienceFilter: { service: "Maintenance", monthsSinceLastServiceMin: 12, monthsSinceLastServiceMax: 36 },
    offer: "$49 Spring Tune-Up (reg. $89)",
    messageTemplate: "Hi {{firstName}} — it's been a while since your last AC tune-up. Book a $49 spring check-up before the heat hits: {{bookingLink}}",
    channels: ["sms", "email"],
    status: "draft",
    createdBy: "ai_drafted_pending_approval",
    createdAt: daysAgoIso(6),
  },
];

export const reviewRequests: ReviewRequest[] = sarahLead
  ? [
      {
        id: gid("revreq"),
        organizationId: ORG_US_ID,
        leadId: sarahLead.id,
        jobId: JOB_ID,
        sentAt: daysAgoIso(3, 11),
        channel: "sms",
        status: "responded",
        ratingReceived: 5,
        feedbackText: "Quick, professional, and explained everything clearly. Highly recommend.",
        createdAt: daysAgoIso(3, 11),
      },
    ]
  : [];

export const referrals: Referral[] = sarahLead
  ? [
      {
        id: gid("ref"),
        organizationId: ORG_US_ID,
        referringLeadId: sarahLead.id,
        code: "SARAH10",
        sentVia: "sms",
        sentAt: daysAgoIso(2, 11),
        status: "sent",
        createdAt: daysAgoIso(2, 11),
      },
    ]
  : [];

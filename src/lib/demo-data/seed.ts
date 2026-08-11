import type {
  Appointment,
  BusinessHoursDay,
  Call,
  CallDisposition,
  Customer,
  DemoSession,
  KnowledgeEntry,
  Lead,
  Organization,
  Service,
  ServiceArea,
  WebConversation,
} from "@/lib/types/domain";

let counter = 0;
function id(prefix: string): string {
  counter += 1;
  return `${prefix}_${counter.toString(36)}`;
}

function iso(daysAgo: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

// Deterministic, non-overlapping appointment scheduling per organization.
// Earlier this picked (dayOffset, hour) via modular arithmetic on the call
// index, which could — and did, once seeded into a real Postgres database
// with the appointments_no_overlap exclusion constraint — collide across
// different calls (or with the fixed-time signature-scenario appointment
// below) whenever two appointments landed on the same day/hour, or an
// earlier appointment's duration ran past the next hour slot. A cursor per
// organization that always advances past the previous appointment's end
// (plus a buffer) makes overlaps structurally impossible instead of merely
// unlikely.
const LAST_BOOKABLE_HOUR = 16; // no new appointment starts at/after 4pm
const apptCursors = new Map<string, Date>();
// Exported so seed-growth.ts can schedule new appointment-adjacent rows
// (e.g. "Estimate Scheduled" appointments) through the same non-overlapping
// cursor rather than re-deriving day/hour math.
export function nextApptSlot(orgId: string, durationMinutes: number, minDaysFromNow = 1): { start: Date; end: Date } {
  let cursor = apptCursors.get(orgId);
  if (!cursor) {
    cursor = new Date();
    cursor.setDate(cursor.getDate() + minDaysFromNow);
    cursor.setHours(9, 0, 0, 0);
  }
  if (cursor.getHours() >= LAST_BOOKABLE_HOUR) {
    cursor.setDate(cursor.getDate() + 1);
    cursor.setHours(9, 0, 0, 0);
  }
  const start = new Date(cursor);
  const end = new Date(start.getTime() + durationMinutes * 60000);
  const next = new Date(end.getTime() + 30 * 60000);
  apptCursors.set(orgId, next);
  return { start, end };
}

export const STANDARD_HOURS: BusinessHoursDay[] = [
  { day: "mon", open: "08:00", close: "18:00", closed: false },
  { day: "tue", open: "08:00", close: "18:00", closed: false },
  { day: "wed", open: "08:00", close: "18:00", closed: false },
  { day: "thu", open: "08:00", close: "18:00", closed: false },
  { day: "fri", open: "08:00", close: "18:00", closed: false },
  { day: "sat", open: "09:00", close: "14:00", closed: false },
  { day: "sun", closed: true },
];

// Fixed (not randomly generated) uuids so these match the same rows when
// seeded into a real Supabase project — see scripts/seed-supabase.ts. Any
// lead/appointment/etc created at runtime references these constants
// directly, so they must be stable across the demo store and Supabase.
export const ORG_US_ID = "9f14b1c8-0000-4000-8000-000000000001";
export const ORG_CA_ID = "9f14b1c8-0000-4000-8000-000000000002";

export const organizations: Organization[] = [
  {
    id: ORG_US_ID,
    name: "NexaCore Heating & Air",
    slug: "nexacore-heating-air",
    industry: "HVAC",
    country: "US",
    currency: "USD",
    timezone: "America/New_York",
    website: "https://nexacore-heating-air.example.com",
    mainPhone: "+17045550142",
    supportEmail: "office@nexacoreheatingair.example.com",
    status: "active",
    averageJobValue: 480,
    estimatedCloseRate: 0.42,
    city: "Charlotte",
    region: "North Carolina",
    demoUsPhone: "+17045550199",
    isDemo: true,
    createdAt: iso(120, 9),
    updatedAt: iso(1, 9),
  },
  {
    id: ORG_CA_ID,
    name: "NexaCore Plumbing Canada",
    slug: "nexacore-plumbing-canada",
    industry: "Plumbing",
    country: "CA",
    currency: "CAD",
    timezone: "America/Toronto",
    website: "https://nexacore-plumbing.example.ca",
    mainPhone: "+14165550118",
    supportEmail: "office@nexacoreplumbing.example.ca",
    status: "active",
    averageJobValue: 410,
    estimatedCloseRate: 0.38,
    city: "Toronto",
    region: "Ontario",
    demoCaPhone: "+14165550177",
    isDemo: true,
    createdAt: iso(90, 9),
    updatedAt: iso(1, 9),
  },
];

export const services: Service[] = [
  // US - HVAC
  { id: id("svc"), organizationId: ORG_US_ID, name: "AC Repair", description: "Diagnose and repair a non-working or underperforming air conditioning system.", durationMinutes: 90, isEmergencyService: false, bookingEnabled: true, pricingType: "starting_price", priceValue: 129, active: true },
  { id: id("svc"), organizationId: ORG_US_ID, name: "AC Installation", description: "Full replacement or new installation of a central air conditioning system.", durationMinutes: 240, isEmergencyService: false, bookingEnabled: true, pricingType: "call_for_quote", active: true },
  { id: id("svc"), organizationId: ORG_US_ID, name: "Heating Repair", description: "Diagnose and repair furnace or heating system issues.", durationMinutes: 90, isEmergencyService: false, bookingEnabled: true, pricingType: "starting_price", priceValue: 129, active: true },
  { id: id("svc"), organizationId: ORG_US_ID, name: "Furnace Installation", description: "Replacement or new furnace installation.", durationMinutes: 300, isEmergencyService: false, bookingEnabled: true, pricingType: "call_for_quote", active: true },
  { id: id("svc"), organizationId: ORG_US_ID, name: "Heat Pump Service", description: "Repair and maintenance for heat pump systems.", durationMinutes: 90, isEmergencyService: false, bookingEnabled: true, pricingType: "starting_price", priceValue: 149, active: true },
  { id: id("svc"), organizationId: ORG_US_ID, name: "Maintenance", description: "Seasonal HVAC tune-up and inspection.", durationMinutes: 60, isEmergencyService: false, bookingEnabled: true, pricingType: "fixed_price", priceValue: 89, active: true },
  { id: id("svc"), organizationId: ORG_US_ID, name: "Emergency HVAC", description: "Urgent same-day HVAC failure response.", durationMinutes: 90, isEmergencyService: true, bookingEnabled: true, pricingType: "call_for_quote", active: true },
  { id: id("svc"), organizationId: ORG_US_ID, name: "Indoor Air Quality", description: "Air filtration, purification, and humidity control services.", durationMinutes: 60, isEmergencyService: false, bookingEnabled: true, pricingType: "call_for_quote", active: true },
  { id: id("svc"), organizationId: ORG_US_ID, name: "Thermostat Service", description: "Smart thermostat installation and configuration.", durationMinutes: 45, isEmergencyService: false, bookingEnabled: true, pricingType: "starting_price", priceValue: 99, active: true },
  // CA - Plumbing
  { id: id("svc"), organizationId: ORG_CA_ID, name: "Leak Repair", description: "Locate and repair leaking pipes or fixtures.", durationMinutes: 60, isEmergencyService: false, bookingEnabled: true, pricingType: "starting_price", priceValue: 119, active: true },
  { id: id("svc"), organizationId: ORG_CA_ID, name: "Drain Cleaning", description: "Clear blocked or slow drains.", durationMinutes: 60, isEmergencyService: false, bookingEnabled: true, pricingType: "fixed_price", priceValue: 149, active: true },
  { id: id("svc"), organizationId: ORG_CA_ID, name: "Water Heater", description: "Water heater repair, replacement, and installation.", durationMinutes: 120, isEmergencyService: false, bookingEnabled: true, pricingType: "call_for_quote", active: true },
  { id: id("svc"), organizationId: ORG_CA_ID, name: "Emergency Plumbing", description: "Urgent response for active leaks, flooding, or burst pipes.", durationMinutes: 90, isEmergencyService: true, bookingEnabled: true, pricingType: "call_for_quote", active: true },
  { id: id("svc"), organizationId: ORG_CA_ID, name: "Fixture Installation", description: "Install faucets, toilets, and other fixtures.", durationMinutes: 60, isEmergencyService: false, bookingEnabled: true, pricingType: "starting_price", priceValue: 99, active: true },
  { id: id("svc"), organizationId: ORG_CA_ID, name: "Sewer Issues", description: "Sewer line inspection and repair.", durationMinutes: 120, isEmergencyService: false, bookingEnabled: true, pricingType: "call_for_quote", active: true },
  { id: id("svc"), organizationId: ORG_CA_ID, name: "Pipe Repair", description: "Repair or replace damaged piping.", durationMinutes: 90, isEmergencyService: false, bookingEnabled: true, pricingType: "starting_price", priceValue: 139, active: true },
];

export const serviceAreas: ServiceArea[] = [
  { id: id("area"), organizationId: ORG_US_ID, city: "Charlotte", region: "North Carolina", postalPrefixes: ["282"] },
  { id: id("area"), organizationId: ORG_US_ID, city: "Matthews", region: "North Carolina", postalPrefixes: ["281"] },
  { id: id("area"), organizationId: ORG_US_ID, city: "Concord", region: "North Carolina", postalPrefixes: ["280"] },
  { id: id("area"), organizationId: ORG_US_ID, city: "Huntersville", region: "North Carolina", postalPrefixes: ["280"] },
  { id: id("area"), organizationId: ORG_US_ID, city: "Pineville", region: "North Carolina", postalPrefixes: ["281"] },
  { id: id("area"), organizationId: ORG_US_ID, city: "Fort Mill", region: "South Carolina", postalPrefixes: ["297"] },
  { id: id("area"), organizationId: ORG_CA_ID, city: "Toronto", region: "Ontario", postalPrefixes: ["M"] },
  { id: id("area"), organizationId: ORG_CA_ID, city: "Mississauga", region: "Ontario", postalPrefixes: ["L5"] },
  { id: id("area"), organizationId: ORG_CA_ID, city: "Brampton", region: "Ontario", postalPrefixes: ["L6"] },
  { id: id("area"), organizationId: ORG_CA_ID, city: "Vaughan", region: "Ontario", postalPrefixes: ["L4"] },
  { id: id("area"), organizationId: ORG_CA_ID, city: "Markham", region: "Ontario", postalPrefixes: ["L3"] },
  { id: id("area"), organizationId: ORG_CA_ID, city: "Richmond Hill", region: "Ontario", postalPrefixes: ["L4"] },
];

export const knowledgeEntries: KnowledgeEntry[] = [
  { id: id("kb"), organizationId: ORG_US_ID, category: "Company", visibility: "PUBLIC", question: "What areas do you serve?", answer: "We serve Charlotte, Matthews, Concord, Huntersville, Pineville, and Fort Mill." },
  { id: id("kb"), organizationId: ORG_US_ID, category: "Scheduling", visibility: "PUBLIC", question: "Do you offer same-day appointments?", answer: "Yes, same-day appointments are often available for urgent repairs, subject to technician availability." },
  { id: id("kb"), organizationId: ORG_US_ID, category: "Emergency Service", visibility: "PUBLIC", question: "What counts as an HVAC emergency?", answer: "No heat in freezing temperatures, no cooling in extreme heat, or any burning smell from equipment." },
  { id: id("kb"), organizationId: ORG_CA_ID, category: "Company", visibility: "PUBLIC", question: "What areas do you serve?", answer: "We serve Toronto, Mississauga, Brampton, Vaughan, Markham, and Richmond Hill." },
  { id: id("kb"), organizationId: ORG_CA_ID, category: "Emergency Service", visibility: "PUBLIC", question: "What counts as a plumbing emergency?", answer: "Active flooding, burst pipes, or sewage backup into the home." },
];

const CUSTOMER_NAMES = [
  ["Sarah", "Jennings"], ["Mike", "Torres"], ["Priya", "Patel"], ["Dave", "Okafor"],
  ["Linda", "Chow"], ["Marcus", "Bell"], ["Amara", "Diallo"], ["Chris", "Nguyen"],
  ["Jordan", "Reyes"], ["Emily", "Foster"], ["Ravi", "Shah"], ["Kayla", "Simmons"],
  ["Tom", "Whitfield"], ["Nina", "Kowalski"], ["Ben", "Osei"], ["Grace", "Liu"],
  ["Andre", "Martel"], ["Fiona", "MacLeod"], ["Hassan", "Ali"], ["Claire", "Beaulieu"],
];

const US_SERVICES = services.filter((s) => s.organizationId === ORG_US_ID);
const CA_SERVICES = services.filter((s) => s.organizationId === ORG_CA_ID);

const DISPOSITIONS: CallDisposition[] = [
  "APPOINTMENT_BOOKED", "APPOINTMENT_BOOKED", "APPOINTMENT_BOOKED",
  "LEAD_CAPTURED", "LEAD_CAPTURED",
  "TRANSFERRED", "MESSAGE_TAKEN", "FAQ_RESOLVED",
  "EXISTING_CUSTOMER", "OUTSIDE_SERVICE_AREA", "CALLBACK_REQUIRED",
  "EMERGENCY_ESCALATED", "SPAM",
];

export const customers: Customer[] = CUSTOMER_NAMES.map((n, i) => ({
  id: id("cust"),
  organizationId: i % 2 === 0 ? ORG_US_ID : ORG_CA_ID,
  firstName: n[0],
  lastName: n[1],
  phone: i % 2 === 0 ? `+1704555${(1000 + i).toString().slice(-4)}` : `+1416555${(1000 + i).toString().slice(-4)}`,
  email: `${n[0].toLowerCase()}.${n[1].toLowerCase()}@example.com`,
  serviceAddress: i % 2 === 0 ? `${100 + i} Sedgefield Rd` : `${100 + i} Danforth Ave`,
  city: i % 2 === 0 ? "Charlotte" : "Toronto",
  region: i % 2 === 0 ? "North Carolina" : "Ontario",
  postalCode: i % 2 === 0 ? "28203" : "M4K 1N2",
  country: i % 2 === 0 ? "US" : "CA",
  isExistingCustomer: i % 5 === 0,
  smsConsent: true,
  createdAt: iso(60 - i, 10),
}));

export const calls: Call[] = [];
export const leads: Lead[] = [];
export const appointments: Appointment[] = [];

const CALLER_INTENTS_US = [
  "AC stopped working", "Furnace making noise", "Annual maintenance", "AC blowing warm air",
  "No heat overnight", "Thermostat not responding", "New system quote", "Strange burning smell",
];
const CALLER_INTENTS_CA = [
  "Kitchen sink leak", "Blocked drain", "Water heater not heating", "Burst pipe in basement",
  "Toilet running constantly", "Low water pressure", "Sewer backup", "New faucet install",
];

function buildCall(i: number): Call {
  const isUs = i % 2 === 0;
  const org = isUs ? organizations[0] : organizations[1];
  const svcList = isUs ? US_SERVICES : CA_SERVICES;
  const customer = customers[i % customers.length];
  const disposition = DISPOSITIONS[i % DISPOSITIONS.length];
  const daysAgo = Math.floor(i / 2);
  const isAfterHours = i % 7 === 0;
  const hour = isAfterHours ? (i % 2 === 0 ? 21 : 6) : 9 + (i % 8);
  const startedAt = iso(daysAgo, hour, (i * 7) % 60);
  const durationSeconds = 90 + (i % 6) * 45;
  const svc = svcList[i % svcList.length];
  const intent = (isUs ? CALLER_INTENTS_US : CALLER_INTENTS_CA)[i % 8];
  const urgency =
    disposition === "EMERGENCY_ESCALATED"
      ? "EMERGENCY"
      : isAfterHours
        ? "HIGH"
        : i % 5 === 0
          ? "HIGH"
          : "NORMAL";
  const appointmentBooked = disposition === "APPOINTMENT_BOOKED";
  const transferred = disposition === "TRANSFERRED" || disposition === "EMERGENCY_ESCALATED";

  const callId = id("call");
  let appointmentId: string | undefined;

  if (appointmentBooked) {
    const { start: apptDate, end: endDate } = nextApptSlot(org.id, svc.durationMinutes);
    appointmentId = id("appt");
    appointments.push({
      id: appointmentId,
      organizationId: org.id,
      customerId: customer.id,
      customerName: `${customer.firstName} ${customer.lastName}`,
      customerPhone: customer.phone,
      serviceId: svc.id,
      serviceName: svc.name,
      startAt: apptDate.toISOString(),
      endAt: endDate.toISOString(),
      timezone: org.timezone,
      status: "scheduled",
      source: "AI Receptionist",
      createdAt: startedAt,
    });
  }

  const transcript: Call["transcript"] = [
    { speaker: "assistant", text: `Thanks for calling ${org.name}. I'm the virtual receptionist. How can I help you today?`, timestamp: startedAt },
    { speaker: "caller", text: intent, timestamp: startedAt },
    { speaker: "assistant", text: appointmentBooked ? `I can get someone out for that. Let's find a time that works.` : transferred ? `Let me get you connected with our team right away.` : `I can help with that — let me get a few more details.`, timestamp: startedAt },
  ];
  if (appointmentBooked) {
    transcript.push({ speaker: "assistant", text: `You're booked for ${svc.name}. You'll get a text confirmation shortly.`, timestamp: startedAt });
  }

  const analysis: Call["analysis"] = {
    summary: `${customer.firstName} called about "${intent}". ${appointmentBooked ? `Booked ${svc.name}.` : transferred ? "Transferred to the team." : "Captured as a lead for follow-up."}`,
    callerIntent: intent,
    requestedService: svc.name,
    urgency,
    leadTemperature: urgency === "EMERGENCY" || urgency === "HIGH" ? "HOT" : i % 3 === 0 ? "WARM" : "COLD",
    qualificationScore: 40 + (i % 6) * 10,
    sentiment: disposition === "SPAM" ? "negative" : i % 4 === 0 ? "positive" : "neutral",
    appointmentBooked,
    transferOccurred: transferred,
    followUpRequired: !appointmentBooked && disposition !== "SPAM",
    nextAction: appointmentBooked ? "None — appointment confirmed" : transferred ? "Team following up" : "Callback within 24 hours",
    customerName: `${customer.firstName} ${customer.lastName}`,
    customerPhone: customer.phone,
    customerEmail: customer.email,
    serviceAddress: customer.serviceAddress,
  };

  return {
    id: callId,
    organizationId: org.id,
    provider: "mock",
    providerCallId: `demo_${callId}`,
    direction: "inbound",
    fromNumber: customer.phone,
    toNumber: org.mainPhone,
    callerName: `${customer.firstName} ${customer.lastName}`,
    startedAt,
    answeredAt: startedAt,
    endedAt: new Date(new Date(startedAt).getTime() + durationSeconds * 1000).toISOString(),
    durationSeconds,
    status: "COMPLETED",
    disposition,
    urgencyLevel: urgency,
    leadTemperature: analysis.leadTemperature,
    qualificationScore: analysis.qualificationScore,
    appointmentBooked,
    appointmentId,
    transferred,
    transferDestination: transferred ? "Office" : undefined,
    afterHours: isAfterHours,
    recordingUrl: undefined,
    transcript,
    analysis,
    customerId: customer.id,
    createdAt: startedAt,
  };
}

for (let i = 0; i < 24; i++) {
  calls.push(buildCall(i));
}

// Leads derived from a subset of calls + a handful of web-sourced leads.
function callToLead(call: Call): Lead {
  const org = organizations.find((o) => o.id === call.organizationId)!;
  const customer = customers.find((c) => c.id === call.customerId);
  return {
    id: id("lead"),
    organizationId: org.id,
    firstName: customer?.firstName,
    lastName: customer?.lastName,
    email: customer?.email,
    phone: customer?.phone,
    country: org.country,
    regionOrProvince: org.region,
    city: customer?.city,
    industry: org.industry,
    source: "VOICE_RECEPTIONIST",
    pipelineStage: call.appointmentBooked ? "APPOINTMENT_BOOKED" : call.disposition === "OUTSIDE_SERVICE_AREA" ? "LOST" : "FOLLOW_UP",
    acquisitionSource: "PHONE",
    temperature: call.leadTemperature,
    qualificationScore: call.qualificationScore,
    qualificationReasons: [
      call.analysis?.requestedService ? `Requested service: ${call.analysis.requestedService}` : "",
      call.urgencyLevel === "HIGH" || call.urgencyLevel === "EMERGENCY" ? "High urgency" : "",
      call.appointmentBooked ? "Appointment booked" : "",
    ].filter(Boolean),
    aiSummary: call.analysis?.summary,
    voiceCallIds: [call.id],
    appointmentIds: call.appointmentId ? [call.appointmentId] : [],
    timeline_events: [
      { id: id("evt"), leadId: "", type: "intent_identified", label: `Called about: ${call.analysis?.callerIntent}`, occurredAt: call.startedAt },
      ...(call.appointmentBooked
        ? [{ id: id("evt"), leadId: "", type: "appointment_booked" as const, label: `Appointment booked for ${call.analysis?.requestedService}`, occurredAt: call.startedAt }]
        : []),
    ],
    createdAt: call.startedAt,
    updatedAt: call.startedAt,
  };
}

calls.slice(0, 14).forEach((call) => leads.push(callToLead(call)));

// Signature-scenario web lead: Apex Plumbing, Ontario, 12 trucks, ~20 missed calls/week.
export const SIGNATURE_LEAD_ID = id("lead");
leads.push({
  id: SIGNATURE_LEAD_ID,
  organizationId: ORG_CA_ID,
  firstName: "Jordan",
  lastName: "Reyes",
  businessName: "Apex Plumbing",
  email: "jordan@apexplumbing.example.ca",
  phone: "+14165551090",
  country: "CA",
  regionOrProvince: "Ontario",
  city: "Toronto",
  industry: "plumbing",
  truckCount: 12,
  missedCallVolume: "20/week",
  primaryProblem: "Missed calls, mostly nights and weekends",
  source: "AI_WEB_CONCIERGE",
  pipelineStage: "APPOINTMENT_BOOKED",
  acquisitionSource: "WEBSITE",
  estimatedValue: 1800,
  temperature: "HOT",
  qualificationScore: 88,
  qualificationReasons: ["Strong service fit", "High missed-call volume", "12-truck operation", "Requested walkthrough"],
  aiSummary: "Jordan Reyes owns Apex Plumbing, a 12-truck operation in Ontario, missing ~20 calls/week mostly nights and weekends. Explored the after-hours receptionist workflow via the web concierge, then completed a live AI voice demo and booked a NexaCore walkthrough.",
  recommendedDemoFocus: "Demonstrate after-hours plumbing call handling, emergency routing, overflow coverage, SMS confirmations, and CRM integration.",
  voiceCallIds: [],
  appointmentIds: [],
  timeline_events: [],
  createdAt: iso(2, 14, 31),
  updatedAt: iso(2, 15, 12),
});

// A handful of additional web/demo/callback leads for variety.
const EXTRA_LEADS: Partial<Lead>[] = [
  { firstName: "Lena", lastName: "Brooks", businessName: "Brooks Electrical", email: "lena@brookselectrical.example.com", phone: "+17045552210", country: "US", regionOrProvince: "North Carolina", city: "Charlotte", industry: "electrical", source: "CONTACT_FORM", pipelineStage: "NEW", acquisitionSource: "DIRECT", temperature: "WARM" },
  { firstName: "Owen", lastName: "Clarke", businessName: "Clarke Roofing", email: "owen@clarkeroofing.example.com", phone: "+17045552244", country: "US", regionOrProvince: "North Carolina", city: "Fort Mill", industry: "roofing", source: "AI_WEB_CONCIERGE", pipelineStage: "FOLLOW_UP", acquisitionSource: "GOOGLE_ORGANIC", temperature: "WARM" },
  { firstName: "Priya", lastName: "Anand", businessName: "GreenScape Landscaping", email: "priya@greenscape.example.ca", phone: "+14165552291", country: "CA", regionOrProvince: "Ontario", city: "Markham", industry: "landscaping", source: "DEMO_BOOKING", pipelineStage: "APPOINTMENT_BOOKED", acquisitionSource: "REFERRAL", temperature: "HOT" },
  // Stale FOLLOW_UP leads + intentionally left without estimatedValue so
  // Phase F's Lost Revenue Intelligence screen has real data to surface.
  { firstName: "Marcus", lastName: "Bell", businessName: "Bell HVAC Supply", email: "marcus@bellhvac.example.com", phone: "+17045552266", country: "US", regionOrProvince: "North Carolina", city: "Concord", industry: "HVAC", source: "VOICE_RECEPTIONIST", pipelineStage: "FOLLOW_UP", acquisitionSource: "GOOGLE_ADS", temperature: "WARM", createdAt: iso(21, 10), updatedAt: iso(18, 10) },
  { firstName: "Grace", lastName: "Liu", businessName: undefined, email: "grace.liu@example.ca", phone: "+14165552299", country: "CA", regionOrProvince: "Ontario", city: "Toronto", industry: "plumbing", source: "AI_WEB_CONCIERGE", pipelineStage: "FOLLOW_UP", acquisitionSource: "META_ADS", temperature: "WARM", createdAt: iso(15, 9), updatedAt: iso(12, 9) },
];
EXTRA_LEADS.forEach((partial, i) => {
  leads.push({
    id: id("lead"),
    organizationId: partial.country === "CA" ? ORG_CA_ID : ORG_US_ID,
    pipelineStage: "NEW",
    acquisitionSource: "UNKNOWN",
    temperature: "COLD",
    qualificationScore: 50 + i * 10,
    qualificationReasons: [],
    voiceCallIds: [],
    appointmentIds: [],
    timeline_events: [],
    createdAt: iso(5 + i, 11),
    updatedAt: iso(1 + i, 11),
    ...partial,
  } as Lead);
});

export const webConversations: WebConversation[] = [
  {
    id: id("webconv"),
    organizationId: ORG_CA_ID,
    anonymousVisitorId: "visitor_demo_signature",
    leadId: SIGNATURE_LEAD_ID,
    status: "DEMO_BOOKED",
    startedAt: iso(2, 14, 30),
    endedAt: iso(2, 14, 46),
    summary: "Prospect from a 12-truck Ontario plumbing company explored after-hours coverage, ran the AI voice demo, and booked a walkthrough.",
    intent: "After-hours call coverage",
    leadScore: 88,
    lastMessageAt: iso(2, 14, 46),
    landingPage: "/industries/plumbing",
    messages: [
      { id: id("msg"), conversationId: "", role: "visitor", content: "I own a 12-truck plumbing company in Ontario and we miss around 20 calls every week.", createdAt: iso(2, 14, 31) },
      { id: id("msg"), conversationId: "", role: "assistant", content: "That's a strong use case for NexaCore. The receptionist can act as overflow during busy hours and handle calls completely after hours — qualifying plumbing inquiries, booking appointments, sending confirmations, and escalating urgent situations based on your rules.\n\nAre most of those missed calls happening after hours, when your office is busy during the day, or both?", createdAt: iso(2, 14, 32) },
      { id: id("msg"), conversationId: "", role: "visitor", content: "Mostly nights and weekends.", createdAt: iso(2, 14, 34) },
      { id: id("msg"), conversationId: "", role: "assistant", content: "That's exactly where the after-hours receptionist is useful. You can experience that workflow right now.", createdAt: iso(2, 14, 34) },
      { id: id("msg"), conversationId: "", role: "visitor", content: "Jordan Reyes, Apex Plumbing, jordan@apexplumbing.example.ca, 416-555-1090", createdAt: iso(2, 14, 37) },
      { id: id("msg"), conversationId: "", role: "assistant", content: "Thanks, Jordan — you're all set. Try the AI Receptionist, grab a human, or book a walkthrough whenever you're ready.", createdAt: iso(2, 14, 38) },
      { id: id("msg"), conversationId: "", role: "visitor", content: "Let's book a walkthrough.", createdAt: iso(2, 15, 5) },
      { id: id("msg"), conversationId: "", role: "assistant", content: "You're booked for Tuesday 3:00 PM ET. Looking forward to it!", createdAt: iso(2, 15, 12) },
    ],
  },
];

export const demoSessions: DemoSession[] = [
  {
    id: id("demo"),
    visitorSessionId: "visitor_demo_signature",
    leadId: SIGNATURE_LEAD_ID,
    industry: "plumbing",
    scenario: "Emergency flooding",
    webConversationId: webConversations[0].id,
    startedAt: iso(2, 14, 30),
    completedAt: iso(2, 14, 46),
    outcome: "Walkthrough booked",
    walkthroughBooked: true,
  },
];

export const walkthroughs = [
  {
    id: id("walk"),
    leadId: SIGNATURE_LEAD_ID,
    name: "Jordan Reyes",
    email: "jordan@apexplumbing.example.ca",
    company: "Apex Plumbing",
    startAt: iso(-2, 15, 0),
    endAt: iso(-2, 15, 30),
    timezone: "America/Toronto",
    status: "scheduled" as const,
    provider: "mock" as const,
    createdAt: iso(2, 15, 12),
  },
];

// Wire the signature lead up to its web conversation, voice demo call, and
// walkthrough so the unified timeline (see timeline-service.ts) renders the
// full P0 acceptance flow: web -> lead -> voice -> sales.
{
  const sigLead = leads.find((l) => l.id === SIGNATURE_LEAD_ID)!;
  sigLead.webConversationId = webConversations[0].id;
  sigLead.walkthroughId = walkthroughs[0].id;

  const demoCallId = id("call");
  const apexService = CA_SERVICES.find((s) => s.isEmergencyService)!;
  const apexApptId = id("appt");
  const { start: apexApptStart, end: apexApptEnd } = nextApptSlot(ORG_CA_ID, apexService.durationMinutes);
  appointments.push({
    id: apexApptId,
    organizationId: ORG_CA_ID,
    customerName: "Jordan Reyes",
    customerPhone: "+14165551090",
    leadId: SIGNATURE_LEAD_ID,
    serviceId: apexService.id,
    serviceName: apexService.name,
    startAt: apexApptStart.toISOString(),
    endAt: apexApptEnd.toISOString(),
    timezone: "America/Toronto",
    status: "scheduled",
    source: "AI Receptionist",
    notes: "Voice demo — emergency flooding scenario",
    createdAt: iso(2, 14, 44),
  });

  calls.unshift({
    id: demoCallId,
    organizationId: ORG_CA_ID,
    provider: "mock",
    providerCallId: `demo_${demoCallId}`,
    direction: "inbound",
    fromNumber: "+14165551090",
    toNumber: organizations[1].demoCaPhone ?? organizations[1].mainPhone,
    callerName: "Jordan Reyes",
    startedAt: iso(2, 14, 40),
    answeredAt: iso(2, 14, 40),
    endedAt: iso(2, 14, 44),
    durationSeconds: 96,
    status: "COMPLETED",
    disposition: "APPOINTMENT_BOOKED",
    urgencyLevel: "EMERGENCY",
    leadTemperature: "HOT",
    qualificationScore: 92,
    appointmentBooked: true,
    appointmentId: apexApptId,
    transferred: false,
    afterHours: false,
    transcript: [
      { speaker: "assistant", text: "Thanks for calling NexaCore Plumbing Canada. I'm the virtual receptionist. How can I help you today?", timestamp: iso(2, 14, 40) },
      { speaker: "caller", text: "A pipe just burst in my basement and it's flooding fast.", timestamp: iso(2, 14, 40) },
      { speaker: "assistant", text: "I understand this is urgent. If anyone is in immediate danger, please hang up and dial 911 first. I'm flagging this for our on-call team and can get someone out first thing tomorrow morning — I have 10:00 AM open.", timestamp: iso(2, 14, 42) },
      { speaker: "caller", text: "Yes, 10 AM works.", timestamp: iso(2, 14, 43) },
      { speaker: "assistant", text: "You're booked for Emergency Plumbing tomorrow at 10:00 AM. You'll get a text confirmation shortly.", timestamp: iso(2, 14, 44) },
    ],
    analysis: {
      summary: "Jordan called in with a burst pipe and active flooding in the basement. Booked emergency plumbing service for the next available slot.",
      callerIntent: "Burst pipe in basement, flooding fast",
      requestedService: apexService.name,
      urgency: "EMERGENCY",
      leadTemperature: "HOT",
      qualificationScore: 92,
      sentiment: "neutral",
      appointmentBooked: true,
      transferOccurred: false,
      followUpRequired: false,
      nextAction: "Technician dispatched for confirmed appointment",
      customerName: "Jordan Reyes",
      customerPhone: "+14165551090",
      customerEmail: "jordan@apexplumbing.example.ca",
    },
    leadId: SIGNATURE_LEAD_ID,
    createdAt: iso(2, 14, 40),
  });

  sigLead.voiceCallIds.push(demoCallId);
  sigLead.appointmentIds.push(apexApptId);
}

export function resetCounter() {
  counter = 1000;
}

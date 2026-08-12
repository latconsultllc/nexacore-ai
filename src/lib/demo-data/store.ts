import * as seed from "./seed";
import * as seedGrowth from "./seed-growth";
import type {
  Appointment,
  Brand,
  Call,
  CallbackRequest,
  ConversationHandoff,
  Lead,
  LeadTimelineEvent,
  Organization,
  SalesWalkthrough,
  WebConversation,
  WebMessage,
} from "@/lib/types/domain";
import type {
  AttributionTouchpoint,
  AutomationRun,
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

// In-memory Demo Mode data store. Survives across requests within a running
// server process via globalThis (so Next.js dev-server HMR doesn't reset it
// mid-demo), but is NOT durable storage — restart clears it back to seed.
// A real deployment swaps this module's callers for Supabase-backed services
// without changing the provider interfaces above it.

interface DemoStore {
  organizations: Organization[];
  brands: Brand[];
  services: typeof seed.services;
  serviceAreas: typeof seed.serviceAreas;
  businessHours: typeof seed.businessHours;
  knowledgeEntries: typeof seed.knowledgeEntries;
  customers: typeof seed.customers;
  calls: Call[];
  leads: Lead[];
  appointments: Appointment[];
  webConversations: WebConversation[];
  handoffs: ConversationHandoff[];
  callbackRequests: CallbackRequest[];
  walkthroughs: SalesWalkthrough[];
  campaigns: Campaign[];
  campaignSpend: CampaignSpend[];
  attributionTouchpoints: AttributionTouchpoint[];
  trackingNumbers: TrackingNumber[];
  landingPages: LandingPage[];
  estimates: Estimate[];
  jobs: Job[];
  revenueEvents: RevenueEvent[];
  automationWorkflows: AutomationWorkflow[];
  automationRuns: AutomationRun[];
  reactivationCampaigns: ReactivationCampaign[];
  reviewRequests: ReviewRequest[];
  referrals: Referral[];
}

declare global {
  var __nexacoreDemoStore: DemoStore | undefined;
}

function createStore(): DemoStore {
  return {
    organizations: [...seed.organizations],
    brands: [...seed.brands],
    services: [...seed.services],
    serviceAreas: [...seed.serviceAreas],
    businessHours: [...seed.businessHours],
    knowledgeEntries: [...seed.knowledgeEntries],
    customers: [...seed.customers],
    calls: [...seed.calls],
    leads: [...seed.leads],
    appointments: [...seed.appointments],
    webConversations: [...seed.webConversations],
    handoffs: [],
    callbackRequests: [],
    walkthroughs: [...seed.walkthroughs],
    campaigns: [...seedGrowth.campaigns],
    campaignSpend: [...seedGrowth.campaignSpend],
    attributionTouchpoints: [...seedGrowth.attributionTouchpoints],
    trackingNumbers: [...seedGrowth.trackingNumbers],
    landingPages: [...seedGrowth.landingPages],
    estimates: [...seedGrowth.estimates],
    jobs: [...seedGrowth.jobs],
    revenueEvents: [...seedGrowth.revenueEvents],
    automationWorkflows: [...seedGrowth.automationWorkflows],
    automationRuns: [],
    reactivationCampaigns: [...seedGrowth.reactivationCampaigns],
    reviewRequests: [...seedGrowth.reviewRequests],
    referrals: [...seedGrowth.referrals],
  };
}

function getStore(): DemoStore {
  if (!globalThis.__nexacoreDemoStore) {
    globalThis.__nexacoreDemoStore = createStore();
  }
  return globalThis.__nexacoreDemoStore;
}

// Real UUIDs (not the seed data's "prefix_xxx" ids) so runtime-created
// records — new leads, web conversations, appointments, calls — can sync
// directly to Supabase's uuid columns once configured. See
// src/lib/services/supabase-sync.ts.
export function newId(): string {
  return crypto.randomUUID();
}

export function resetDemoStore(): void {
  globalThis.__nexacoreDemoStore = createStore();
}

export const demoStore = {
  get organizations() {
    return getStore().organizations;
  },
  getOrganization(id: string) {
    return getStore().organizations.find((o) => o.id === id);
  },
  get brands() {
    return getStore().brands;
  },
  brandsFor(organizationId: string) {
    return getStore().brands.filter((b) => b.organizationId === organizationId);
  },
  getBrand(id: string) {
    return getStore().brands.find((b) => b.id === id);
  },
  get services() {
    return getStore().services;
  },
  servicesFor(organizationId: string) {
    return getStore().services.filter((s) => s.organizationId === organizationId);
  },
  get serviceAreas() {
    return getStore().serviceAreas;
  },
  serviceAreasFor(organizationId: string) {
    return getStore().serviceAreas.filter((s) => s.organizationId === organizationId);
  },
  // Empty for an org with no explicit rows — callers should fall back to
  // STANDARD_HOURS in that case (see internal-calendar-provider.ts) so
  // existing orgs without seeded hours keep their current behavior.
  businessHoursFor(organizationId: string) {
    return getStore().businessHours.filter((h) => h.organizationId === organizationId);
  },
  knowledgeFor(organizationId: string, visibility: ("PUBLIC" | "AGENT_INTERNAL" | "ADMIN_ONLY")[]) {
    return getStore().knowledgeEntries.filter(
      (k) => k.organizationId === organizationId && visibility.includes(k.visibility)
    );
  },
  get customers() {
    return getStore().customers;
  },
  get calls() {
    return getStore().calls;
  },
  callsFor(organizationId: string) {
    return getStore()
      .calls.filter((c) => c.organizationId === organizationId)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  },
  getCall(id: string) {
    return getStore().calls.find((c) => c.id === id);
  },
  get leads() {
    return getStore().leads;
  },
  leadsFor(organizationId: string) {
    return getStore()
      .leads.filter((l) => l.organizationId === organizationId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
  getLead(id: string) {
    return getStore().leads.find((l) => l.id === id);
  },
  upsertLead(lead: Lead) {
    const store = getStore();
    const idx = store.leads.findIndex((l) => l.id === lead.id);
    if (idx >= 0) store.leads[idx] = lead;
    else store.leads.unshift(lead);
    return lead;
  },
  addLeadTimelineEvent(leadId: string, event: Omit<LeadTimelineEvent, "id" | "leadId">) {
    const lead = getStore().leads.find((l) => l.id === leadId);
    if (!lead) return;
    lead.timeline_events.push({ ...event, id: newId(), leadId });
    lead.updatedAt = new Date().toISOString();
  },
  get appointments() {
    return getStore().appointments;
  },
  appointmentsFor(organizationId: string) {
    return getStore()
      .appointments.filter((a) => a.organizationId === organizationId)
      .sort((a, b) => a.startAt.localeCompare(b.startAt));
  },
  addAppointment(appt: Appointment) {
    getStore().appointments.push(appt);
    return appt;
  },
  get webConversations() {
    return getStore().webConversations;
  },
  webConversationsFor(organizationId: string) {
    return getStore()
      .webConversations.filter((c) => c.organizationId === organizationId)
      .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
  },
  getWebConversation(id: string) {
    return getStore().webConversations.find((c) => c.id === id);
  },
  upsertWebConversation(conv: WebConversation) {
    const store = getStore();
    const idx = store.webConversations.findIndex((c) => c.id === conv.id);
    if (idx >= 0) store.webConversations[idx] = conv;
    else store.webConversations.unshift(conv);
    return conv;
  },
  addWebMessage(conversationId: string, message: Omit<WebMessage, "id" | "conversationId">) {
    const conv = getStore().webConversations.find((c) => c.id === conversationId);
    if (!conv) return;
    conv.messages.push({ ...message, id: newId(), conversationId });
    conv.lastMessageAt = message.createdAt;
    return conv;
  },
  addHandoff(handoff: ConversationHandoff) {
    getStore().handoffs.push(handoff);
    return handoff;
  },
  addCallbackRequest(cb: CallbackRequest) {
    getStore().callbackRequests.push(cb);
    return cb;
  },
  get callbackRequests() {
    return getStore().callbackRequests;
  },
  addWalkthrough(w: SalesWalkthrough) {
    getStore().walkthroughs.push(w);
    return w;
  },
  get walkthroughs() {
    return getStore().walkthroughs;
  },

  // --- Client Acquisition OS entities --------------------------------------

  get campaigns() {
    return getStore().campaigns;
  },
  campaignsFor(organizationId: string) {
    return getStore().campaigns.filter((c) => c.organizationId === organizationId);
  },
  getCampaign(id: string) {
    return getStore().campaigns.find((c) => c.id === id);
  },
  addCampaign(campaign: Campaign) {
    getStore().campaigns.push(campaign);
    return campaign;
  },

  campaignSpendFor(campaignId: string) {
    return getStore()
      .campaignSpend.filter((s) => s.campaignId === campaignId)
      .sort((a, b) => a.spendDate.localeCompare(b.spendDate));
  },
  addCampaignSpend(spend: CampaignSpend) {
    getStore().campaignSpend.push(spend);
    return spend;
  },

  attributionTouchpointsFor(leadId: string) {
    return getStore()
      .attributionTouchpoints.filter((t) => t.leadId === leadId)
      .sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
  },
  attributionTouchpointsForOrg(organizationId: string) {
    return getStore().attributionTouchpoints.filter((t) => t.organizationId === organizationId);
  },
  addAttributionTouchpoint(touchpoint: AttributionTouchpoint) {
    getStore().attributionTouchpoints.push(touchpoint);
    return touchpoint;
  },

  trackingNumbersFor(organizationId: string) {
    return getStore().trackingNumbers.filter((t) => t.organizationId === organizationId);
  },
  addTrackingNumber(trackingNumber: TrackingNumber) {
    getStore().trackingNumbers.push(trackingNumber);
    return trackingNumber;
  },

  get landingPages() {
    return getStore().landingPages;
  },
  landingPagesFor(organizationId: string) {
    return getStore().landingPages.filter((p) => p.organizationId === organizationId);
  },
  getLandingPageBySlug(slug: string) {
    return getStore().landingPages.find((p) => p.slug === slug && p.active);
  },
  addLandingPage(page: LandingPage) {
    getStore().landingPages.push(page);
    return page;
  },

  estimatesFor(organizationId: string) {
    return getStore()
      .estimates.filter((e) => e.organizationId === organizationId)
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  },
  estimatesForLead(leadId: string) {
    return getStore().estimates.filter((e) => e.leadId === leadId);
  },
  getEstimate(id: string) {
    return getStore().estimates.find((e) => e.id === id);
  },
  addEstimate(estimate: Estimate) {
    getStore().estimates.push(estimate);
    return estimate;
  },
  upsertEstimate(estimate: Estimate) {
    const store = getStore();
    const idx = store.estimates.findIndex((e) => e.id === estimate.id);
    if (idx >= 0) store.estimates[idx] = estimate;
    else store.estimates.unshift(estimate);
    return estimate;
  },

  jobsFor(organizationId: string) {
    return getStore()
      .jobs.filter((j) => j.organizationId === organizationId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  getJob(id: string) {
    return getStore().jobs.find((j) => j.id === id);
  },
  addJob(job: Job) {
    getStore().jobs.push(job);
    return job;
  },
  upsertJob(job: Job) {
    const store = getStore();
    const idx = store.jobs.findIndex((j) => j.id === job.id);
    if (idx >= 0) store.jobs[idx] = job;
    else store.jobs.unshift(job);
    return job;
  },

  revenueEventsFor(organizationId: string) {
    return getStore()
      .revenueEvents.filter((e) => e.organizationId === organizationId)
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  },
  addRevenueEvent(event: RevenueEvent) {
    getStore().revenueEvents.push(event);
    return event;
  },

  automationWorkflowsFor(organizationId: string) {
    return getStore().automationWorkflows.filter((w) => w.organizationId === organizationId);
  },
  getAutomationWorkflow(id: string) {
    return getStore().automationWorkflows.find((w) => w.id === id);
  },
  updateAutomationWorkflow(id: string, patch: Partial<AutomationWorkflow>) {
    const workflow = getStore().automationWorkflows.find((w) => w.id === id);
    if (!workflow) return undefined;
    Object.assign(workflow, patch, { updatedAt: new Date().toISOString() });
    return workflow;
  },

  automationRunsFor(organizationId: string) {
    return getStore()
      .automationRuns.filter((r) => r.organizationId === organizationId)
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  },
  automationRunsForWorkflowAndLead(workflowId: string, leadId: string | undefined) {
    return getStore().automationRuns.filter(
      (r) => r.workflowId === workflowId && r.leadId === leadId
    );
  },
  addAutomationRun(run: AutomationRun) {
    getStore().automationRuns.push(run);
    return run;
  },

  reactivationCampaignsFor(organizationId: string) {
    return getStore().reactivationCampaigns.filter((c) => c.organizationId === organizationId);
  },
  getReactivationCampaign(id: string) {
    return getStore().reactivationCampaigns.find((c) => c.id === id);
  },
  addReactivationCampaign(campaign: ReactivationCampaign) {
    getStore().reactivationCampaigns.push(campaign);
    return campaign;
  },
  upsertReactivationCampaign(campaign: ReactivationCampaign) {
    const store = getStore();
    const idx = store.reactivationCampaigns.findIndex((c) => c.id === campaign.id);
    if (idx >= 0) store.reactivationCampaigns[idx] = campaign;
    else store.reactivationCampaigns.unshift(campaign);
    return campaign;
  },

  reviewRequestsFor(organizationId: string) {
    return getStore()
      .reviewRequests.filter((r) => r.organizationId === organizationId)
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  },
  addReviewRequest(request: ReviewRequest) {
    getStore().reviewRequests.push(request);
    return request;
  },
  upsertReviewRequest(request: ReviewRequest) {
    const store = getStore();
    const idx = store.reviewRequests.findIndex((r) => r.id === request.id);
    if (idx >= 0) store.reviewRequests[idx] = request;
    else store.reviewRequests.unshift(request);
    return request;
  },

  referralsFor(organizationId: string) {
    return getStore().referrals.filter((r) => r.organizationId === organizationId);
  },
  addReferral(referral: Referral) {
    getStore().referrals.push(referral);
    return referral;
  },
};

import type { Appointment, Call, Lead, LeadTimelineEvent, WebConversation, WebMessage } from "@/lib/types/domain";

// Row -> domain-type mappers for the tables that get read back from
// Supabase for real (non-demo) organizations — see org-data-service.ts and
// call-state-service.ts. The exact inverse of the upsert payloads in
// supabase-sync.ts. snake_case in, camelCase out.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

export function mapCallRow(row: Row): Call {
  return {
    id: row.id,
    organizationId: row.organization_id,
    brandId: row.brand_id ?? undefined,
    provider: row.provider,
    providerCallId: row.provider_call_id,
    direction: row.direction,
    fromNumber: row.from_number,
    toNumber: row.to_number,
    callerName: row.caller_name ?? undefined,
    startedAt: row.started_at,
    answeredAt: row.answered_at ?? undefined,
    endedAt: row.ended_at ?? undefined,
    durationSeconds: row.duration_seconds ?? 0,
    status: row.status,
    disposition: row.disposition,
    urgencyLevel: row.urgency_level,
    leadTemperature: row.lead_temperature,
    qualificationScore: row.qualification_score ?? 0,
    appointmentBooked: row.appointment_booked ?? false,
    appointmentId: row.appointment_id ?? undefined,
    transferred: row.transferred ?? false,
    transferDestination: row.transfer_destination ?? undefined,
    afterHours: row.after_hours ?? false,
    recordingUrl: row.recording_url ?? undefined,
    transcript: row.transcript ?? [],
    analysis: row.analysis ?? undefined,
    leadId: row.lead_id ?? undefined,
    customerId: row.customer_id ?? undefined,
    createdAt: row.created_at,
  };
}

export function mapLeadRow(row: Row): Lead {
  return {
    id: row.id,
    organizationId: row.organization_id,
    brandId: row.brand_id ?? undefined,
    firstName: row.first_name ?? undefined,
    lastName: row.last_name ?? undefined,
    businessName: row.business_name ?? undefined,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    country: row.country ?? undefined,
    regionOrProvince: row.region_or_province ?? undefined,
    city: row.city ?? undefined,
    website: row.website ?? undefined,
    industry: row.industry ?? undefined,
    numberOfLocations: row.number_of_locations ?? undefined,
    teamSize: row.team_size ?? undefined,
    truckCount: row.truck_count ?? undefined,
    approximateCallVolume: row.approximate_call_volume ?? undefined,
    missedCallVolume: row.missed_call_volume ?? undefined,
    currentAnsweringMethod: row.current_answering_method ?? undefined,
    currentCrm: row.current_crm ?? undefined,
    primaryProblem: row.primary_problem ?? undefined,
    desiredSolution: row.desired_solution ?? undefined,
    timeline: row.timeline ?? undefined,
    notes: row.notes ?? undefined,
    source: row.source,
    pipelineStage: row.pipeline_stage,
    acquisitionSource: row.acquisition_source ?? "UNKNOWN",
    temperature: row.temperature,
    qualificationScore: row.qualification_score ?? 0,
    qualificationReasons: row.qualification_reasons ?? [],
    landingPage: row.landing_page ?? undefined,
    referrer: row.referrer ?? undefined,
    aiSummary: row.ai_summary ?? undefined,
    recommendedDemoFocus: row.recommended_demo_focus ?? undefined,
    webConversationId: row.web_conversation_id ?? undefined,
    voiceCallIds: [],
    appointmentIds: [],
    walkthroughId: row.walkthrough_id ?? undefined,
    timeline_events: [],
    estimatedValue: row.estimated_value ?? undefined,
    actualRevenue: row.actual_revenue ?? undefined,
    wonAt: row.won_at ?? undefined,
    lostAt: row.lost_at ?? undefined,
    lostReason: row.lost_reason ?? undefined,
    leadReceivedAt: row.lead_received_at ?? undefined,
    firstAiResponseAt: row.first_ai_response_at ?? undefined,
    firstHumanResponseAt: row.first_human_response_at ?? undefined,
    appointmentBookedAt: row.appointment_booked_at ?? undefined,
    attribution: row.attribution ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapAppointmentRow(row: Row): Appointment {
  return {
    id: row.id,
    organizationId: row.organization_id,
    brandId: row.brand_id ?? undefined,
    customerId: row.customer_id ?? undefined,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    leadId: row.lead_id ?? undefined,
    serviceId: row.service_id,
    serviceName: row.service_name,
    startAt: row.start_at,
    endAt: row.end_at,
    timezone: row.timezone,
    status: row.status,
    source: row.source,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
  };
}

export function mapWebMessageRow(row: Row): WebMessage {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    role: row.role,
    content: row.content,
    toolName: row.tool_name ?? undefined,
    createdAt: row.created_at,
  };
}

export function mapWebConversationRow(row: Row, messages: WebMessage[] = []): WebConversation {
  return {
    id: row.id,
    organizationId: row.organization_id,
    brandId: row.brand_id ?? undefined,
    anonymousVisitorId: row.anonymous_visitor_id,
    leadId: row.lead_id ?? undefined,
    status: row.status,
    startedAt: row.started_at,
    endedAt: row.ended_at ?? undefined,
    summary: row.summary ?? undefined,
    intent: row.intent ?? undefined,
    leadScore: row.lead_score ?? 0,
    lastMessageAt: row.last_message_at,
    landingPage: row.landing_page ?? undefined,
    utm: row.utm ?? undefined,
    messages,
    knownFacts: row.known_facts ?? undefined,
  };
}

export function mapTimelineEventRow(row: Row): LeadTimelineEvent {
  return {
    id: row.id,
    leadId: row.lead_id,
    type: row.type,
    label: row.label,
    detail: row.detail ?? undefined,
    occurredAt: row.occurred_at,
  };
}

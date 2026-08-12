import { demoStore } from "@/lib/demo-data/store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  mapAppointmentRow,
  mapCallRow,
  mapLeadRow,
  mapTimelineEventRow,
  mapWebConversationRow,
  mapWebMessageRow,
} from "@/lib/supabase/mappers";
import type { Appointment, Call, Lead, LeadTimelineEvent, WebConversation } from "@/lib/types/domain";

// Runtime-created records (leads/calls/appointments/web conversations) for a
// real (non-demo) organization only live durably in Supabase — the
// in-memory demoStore is per-serverless-instance and never shared. Static
// config data (org/services/service areas/business hours/knowledge) stays
// demoStore-driven for every org, real or demo, since it's compiled into the
// deployed bundle and identical across every instance — see seed.ts.
//
// These getters are the read-path counterpart to supabase-sync.ts's writes.
// Demo orgs (org.isDemo) keep reading demoStore exactly as before — zero
// behavior change to the existing sales-demo experience.

function isRealOrg(orgId: string): boolean {
  const org = demoStore.getOrganization(orgId);
  return isSupabaseConfigured() && !!org && !org.isDemo;
}

export async function getOrgLeads(orgId: string): Promise<Lead[]> {
  if (!isRealOrg(orgId)) return demoStore.leadsFor(orgId);
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .eq("organization_id", orgId)
    .order("updated_at", { ascending: false });
  if (error) {
    console.error("[org-data-service] getOrgLeads failed:", error.message);
    return [];
  }
  return (data ?? []).map(mapLeadRow);
}

export async function getOrgLead(orgId: string, leadId: string): Promise<Lead | undefined> {
  if (!isRealOrg(orgId)) return demoStore.getLead(leadId);
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .eq("organization_id", orgId)
    .eq("id", leadId)
    .maybeSingle();
  if (error || !data) return undefined;
  return mapLeadRow(data);
}

export async function getOrgCalls(orgId: string): Promise<Call[]> {
  if (!isRealOrg(orgId)) return demoStore.callsFor(orgId);
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("calls")
    .select("*")
    .eq("organization_id", orgId)
    .order("started_at", { ascending: false });
  if (error) {
    console.error("[org-data-service] getOrgCalls failed:", error.message);
    return [];
  }
  return (data ?? []).map(mapCallRow);
}

export async function getOrgCall(orgId: string, callId: string): Promise<Call | undefined> {
  if (!isRealOrg(orgId)) return demoStore.getCall(callId);
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("calls")
    .select("*")
    .eq("organization_id", orgId)
    .eq("id", callId)
    .maybeSingle();
  if (error || !data) return undefined;
  return mapCallRow(data);
}

// Timeline-building needs calls/appointments by lead, not just by org — the
// Supabase schema relates calls/appointments -> leads via lead_id (a foreign
// key), the inverse of demoStore's Lead.voiceCallIds/appointmentIds arrays,
// so a real-org Lead's embedded id arrays are always empty. See
// timeline-service.ts.
export async function getCallsForLead(orgId: string, leadId: string): Promise<Call[]> {
  if (!isRealOrg(orgId)) {
    const lead = demoStore.getLead(leadId);
    return (lead?.voiceCallIds ?? []).map((id) => demoStore.getCall(id)).filter((c): c is Call => !!c);
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from("calls").select("*").eq("lead_id", leadId);
  if (error) return [];
  return (data ?? []).map(mapCallRow);
}

export async function getOrgAppointments(orgId: string): Promise<Appointment[]> {
  if (!isRealOrg(orgId)) return demoStore.appointmentsFor(orgId);
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .eq("organization_id", orgId)
    .order("start_at", { ascending: true });
  if (error) {
    console.error("[org-data-service] getOrgAppointments failed:", error.message);
    return [];
  }
  return (data ?? []).map(mapAppointmentRow);
}

export async function getAppointmentsForLead(orgId: string, leadId: string): Promise<Appointment[]> {
  if (!isRealOrg(orgId)) {
    return demoStore.appointments.filter((a) => a.leadId === leadId);
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase.from("appointments").select("*").eq("lead_id", leadId);
  if (error) return [];
  return (data ?? []).map(mapAppointmentRow);
}

export async function getOrgWebConversations(orgId: string): Promise<WebConversation[]> {
  if (!isRealOrg(orgId)) return demoStore.webConversationsFor(orgId);
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("web_conversations")
    .select("*")
    .eq("organization_id", orgId)
    .order("last_message_at", { ascending: false });
  if (error) {
    console.error("[org-data-service] getOrgWebConversations failed:", error.message);
    return [];
  }
  return (data ?? []).map((row) => mapWebConversationRow(row));
}

export async function getOrgWebConversation(orgId: string, id: string): Promise<WebConversation | undefined> {
  if (!isRealOrg(orgId)) return demoStore.getWebConversation(id);
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("web_conversations")
    .select("*")
    .eq("organization_id", orgId)
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return undefined;

  const { data: messageRows } = await supabase
    .from("web_messages")
    .select("*")
    .eq("conversation_id", id)
    .order("created_at", { ascending: true });
  return mapWebConversationRow(data, (messageRows ?? []).map(mapWebMessageRow));
}

export async function getLeadTimelineEvents(orgId: string, leadId: string): Promise<LeadTimelineEvent[]> {
  if (!isRealOrg(orgId)) {
    return demoStore.getLead(leadId)?.timeline_events ?? [];
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("lead_timeline_events")
    .select("*")
    .eq("lead_id", leadId)
    .order("occurred_at", { ascending: true });
  if (error) return [];
  return (data ?? []).map(mapTimelineEventRow);
}

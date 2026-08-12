import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { Appointment, Call, Lead, WebConversation } from "@/lib/types/domain";
import type { AutomationRun, Estimate, Job } from "@/lib/types/growth";

// Best-effort write-through to Supabase for runtime-created records, once
// configured. The demo store (src/lib/demo-data/store.ts) remains the
// source of truth for everything the dashboard reads in this build — see
// docs/build-status.md for why the dashboard read-path hasn't been migrated
// yet. Failures here are logged and swallowed; they must never break the
// Demo Mode experience.

export async function syncLead(lead: Lead): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("leads").upsert({
      id: lead.id,
      organization_id: lead.organizationId,
      brand_id: lead.brandId,
      first_name: lead.firstName,
      last_name: lead.lastName,
      business_name: lead.businessName,
      email: lead.email,
      phone: lead.phone,
      country: lead.country,
      region_or_province: lead.regionOrProvince,
      city: lead.city,
      industry: lead.industry,
      truck_count: lead.truckCount,
      team_size: lead.teamSize,
      missed_call_volume: lead.missedCallVolume,
      primary_problem: lead.primaryProblem,
      current_crm: lead.currentCrm,
      source: lead.source,
      pipeline_stage: lead.pipelineStage,
      acquisition_source: lead.acquisitionSource,
      temperature: lead.temperature,
      qualification_score: lead.qualificationScore,
      qualification_reasons: lead.qualificationReasons,
      landing_page: lead.landingPage,
      ai_summary: lead.aiSummary,
      recommended_demo_focus: lead.recommendedDemoFocus,
      web_conversation_id: lead.webConversationId,
      walkthrough_id: lead.walkthroughId,
      estimated_value: lead.estimatedValue,
      actual_revenue: lead.actualRevenue,
      won_at: lead.wonAt,
      lost_at: lead.lostAt,
      lost_reason: lead.lostReason,
      lead_received_at: lead.leadReceivedAt,
      first_ai_response_at: lead.firstAiResponseAt,
      first_human_response_at: lead.firstHumanResponseAt,
      appointment_booked_at: lead.appointmentBookedAt,
      attribution: lead.attribution ?? {},
      updated_at: lead.updatedAt,
    });
    if (error) console.error("[supabase-sync] lead upsert failed:", error.message);
  } catch (err) {
    console.error("[supabase-sync] lead upsert threw:", err);
  }
}

export async function syncWebConversation(conversation: WebConversation): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = createSupabaseAdminClient();
    const { error: convError } = await supabase.from("web_conversations").upsert({
      id: conversation.id,
      organization_id: conversation.organizationId,
      brand_id: conversation.brandId,
      anonymous_visitor_id: conversation.anonymousVisitorId,
      lead_id: conversation.leadId,
      status: conversation.status,
      started_at: conversation.startedAt,
      ended_at: conversation.endedAt,
      summary: conversation.summary,
      intent: conversation.intent,
      lead_score: conversation.leadScore,
      last_message_at: conversation.lastMessageAt,
      landing_page: conversation.landingPage,
      known_facts: conversation.knownFacts ?? {},
    });
    if (convError) {
      console.error("[supabase-sync] web_conversation upsert failed:", convError.message);
      return;
    }
    const latest = conversation.messages.at(-1);
    if (latest) {
      const { error: msgError } = await supabase.from("web_messages").upsert({
        id: latest.id,
        conversation_id: conversation.id,
        role: latest.role,
        content: latest.content,
        created_at: latest.createdAt,
      });
      if (msgError) console.error("[supabase-sync] web_message upsert failed:", msgError.message);
    }
  } catch (err) {
    console.error("[supabase-sync] web_conversation upsert threw:", err);
  }
}

export async function syncAppointment(appointment: Appointment): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("appointments").upsert({
      id: appointment.id,
      organization_id: appointment.organizationId,
      brand_id: appointment.brandId,
      lead_id: appointment.leadId,
      customer_name: appointment.customerName,
      customer_phone: appointment.customerPhone,
      service_name: appointment.serviceName,
      start_at: appointment.startAt,
      end_at: appointment.endAt,
      timezone: appointment.timezone,
      status: appointment.status,
      source: appointment.source,
      notes: appointment.notes,
    });
    if (error) console.error("[supabase-sync] appointment upsert failed:", error.message);
  } catch (err) {
    console.error("[supabase-sync] appointment upsert threw:", err);
  }
}

export async function syncCall(call: Call): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("calls").upsert(
      {
        id: call.id,
        organization_id: call.organizationId,
        brand_id: call.brandId,
        lead_id: call.leadId,
        provider: call.provider,
        provider_call_id: call.providerCallId,
        direction: call.direction,
        from_number: call.fromNumber,
        to_number: call.toNumber,
        caller_name: call.callerName,
        started_at: call.startedAt,
        answered_at: call.answeredAt,
        ended_at: call.endedAt,
        duration_seconds: call.durationSeconds,
        status: call.status,
        disposition: call.disposition,
        urgency_level: call.urgencyLevel,
        lead_temperature: call.leadTemperature,
        qualification_score: call.qualificationScore,
        appointment_booked: call.appointmentBooked,
        appointment_id: call.appointmentId,
        transferred: call.transferred,
        transfer_destination: call.transferDestination,
        after_hours: call.afterHours,
        transcript: call.transcript,
        analysis: call.analysis,
      },
      { onConflict: "provider,provider_call_id" }
    );
    if (error) console.error("[supabase-sync] call upsert failed:", error.message);
  } catch (err) {
    console.error("[supabase-sync] call upsert threw:", err);
  }
}

export async function syncEstimate(estimate: Estimate): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("estimates").upsert({
      id: estimate.id,
      organization_id: estimate.organizationId,
      lead_id: estimate.leadId,
      job_id: estimate.jobId,
      appointment_id: estimate.appointmentId,
      service_name: estimate.serviceName,
      estimated_value: estimate.estimatedValue,
      sent_at: estimate.sentAt,
      status: estimate.status,
      follow_up_cadence_days: estimate.followUpCadenceDays,
      last_follow_up_at: estimate.lastFollowUpAt,
      next_follow_up_at: estimate.nextFollowUpAt,
    });
    if (error) console.error("[supabase-sync] estimate upsert failed:", error.message);
  } catch (err) {
    console.error("[supabase-sync] estimate upsert threw:", err);
  }
}

export async function syncJob(job: Job): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("jobs").upsert({
      id: job.id,
      organization_id: job.organizationId,
      lead_id: job.leadId,
      appointment_id: job.appointmentId,
      customer_id: job.customerId,
      service_id: job.serviceId,
      service_name: job.serviceName,
      status: job.status,
      completed_at: job.completedAt,
      estimated_value: job.estimatedValue,
      actual_revenue: job.actualRevenue,
    });
    if (error) console.error("[supabase-sync] job upsert failed:", error.message);
  } catch (err) {
    console.error("[supabase-sync] job upsert threw:", err);
  }
}

export async function syncAutomationRun(run: AutomationRun): Promise<void> {
  if (!isSupabaseConfigured()) return;
  try {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("automation_runs").upsert({
      id: run.id,
      organization_id: run.organizationId,
      workflow_id: run.workflowId,
      lead_id: run.leadId,
      job_id: run.jobId,
      triggered_by: run.triggeredBy,
      status: run.status,
      actions_run: run.actionsRun,
      occurred_at: run.occurredAt,
    });
    if (error) console.error("[supabase-sync] automation_run upsert failed:", error.message);
  } catch (err) {
    console.error("[supabase-sync] automation_run upsert threw:", err);
  }
}

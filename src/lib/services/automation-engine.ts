import { demoStore, newId } from "@/lib/demo-data/store";
import { isTelnyxMessagingConfigured } from "@/lib/providers/messaging/config";
import { telnyxMessagingProvider } from "@/lib/providers/messaging/telnyx-messaging-provider";
import { consoleMessagingProvider } from "@/lib/providers/messaging/console-messaging-provider";
import { consoleEmailProvider } from "@/lib/providers/email/console-email-provider";
import { syncAutomationRun, syncLead } from "@/lib/services/supabase-sync";
import type { AutomationAction, AutomationTrigger, AutomationWorkflow } from "@/lib/types/growth";

// The Client Acquisition OS automation engine — a small, curated dispatcher,
// NOT a general workflow builder (see docs/architecture.md). Every workflow
// row is seeded config (src/lib/demo-data/seed-growth.ts), matched by
// trigger + a simple condition predicate, guarded by cooldown/maximum-runs
// against duplicate messages and runaway loops, and always logged to
// automation_runs regardless of outcome — that log is the audit trail the
// product spec requires.

export interface TriggerContext {
  organizationId: string;
  leadId?: string;
  jobId?: string;
  [key: string]: unknown;
}

function matchesConditions(conditions: Record<string, unknown>, ctx: TriggerContext): boolean {
  return Object.entries(conditions).every(([key, value]) => ctx[key] === value);
}

async function withinCooldown(workflow: AutomationWorkflow, leadId: string | undefined): Promise<boolean> {
  if (workflow.cooldownMinutes <= 0) return false;
  const runs = demoStore.automationRunsForWorkflowAndLead(workflow.id, leadId);
  const lastSuccess = runs
    .filter((r) => r.status === "success")
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))[0];
  if (!lastSuccess) return false;
  const elapsedMs = Date.now() - new Date(lastSuccess.occurredAt).getTime();
  return elapsedMs < workflow.cooldownMinutes * 60_000;
}

function exceededMaxRuns(workflow: AutomationWorkflow, leadId: string | undefined): boolean {
  if (!workflow.maximumRuns) return false;
  const runs = demoStore.automationRunsForWorkflowAndLead(workflow.id, leadId);
  const successCount = runs.filter((r) => r.status === "success").length;
  return successCount >= workflow.maximumRuns;
}

async function runAction(action: AutomationAction, ctx: TriggerContext): Promise<void> {
  const lead = ctx.leadId ? demoStore.getLead(ctx.leadId) : undefined;
  const org = demoStore.getOrganization(ctx.organizationId);

  switch (action) {
    case "send_sms": {
      if (!lead?.phone) return;
      const provider = isTelnyxMessagingConfigured() ? telnyxMessagingProvider : consoleMessagingProvider;
      const body = smsBodyFor(ctx.trigger as AutomationTrigger, lead.firstName, org?.name ?? "us");
      await provider.sendSms({ to: lead.phone, organizationId: ctx.organizationId, body });
      demoStore.addLeadTimelineEvent(lead.id, { type: "sms_sent", label: "Automated SMS sent", detail: body, occurredAt: new Date().toISOString() });
      break;
    }
    case "send_email": {
      if (!lead?.email) return;
      // No real email provider exists yet (see isEmailConfigured) — always
      // console-logs until one is wired up.
      const provider = consoleEmailProvider;
      const subject = `Following up from ${org?.name ?? "NexaCore"}`;
      const body = `Hi ${lead.firstName ?? "there"} — checking in from ${org?.name ?? "our team"}. Reply anytime to schedule.`;
      await provider.sendEmail({ to: lead.email, organizationId: ctx.organizationId, subject, body });
      demoStore.addLeadTimelineEvent(lead.id, { type: "email_sent", label: "Automated email sent", detail: subject, occurredAt: new Date().toISOString() });
      break;
    }
    case "update_stage": {
      if (!lead) return;
      if (lead.pipelineStage === "NEW") {
        lead.pipelineStage = "CONTACTED";
        lead.updatedAt = new Date().toISOString();
        void syncLead(lead);
      }
      break;
    }
    case "schedule_followup":
      // Follow-up timing itself lives on the Estimate record
      // (nextFollowUpAt) or is re-evaluated on the next trigger — no
      // separate scheduler/queue exists in this build.
      break;
    case "request_review": {
      if (!lead) return;
      const job = ctx.jobId ? demoStore.getJob(ctx.jobId) : undefined;
      const now = new Date().toISOString();
      demoStore.addReviewRequest({
        id: newId(),
        organizationId: ctx.organizationId,
        leadId: lead.id,
        jobId: job?.id,
        sentAt: now,
        channel: "sms",
        status: "sent",
        createdAt: now,
      });
      demoStore.addLeadTimelineEvent(lead.id, { type: "review_requested", label: "Review request sent", occurredAt: now });
      break;
    }
    case "start_reactivation":
      if (lead) {
        lead.pipelineStage = "REACTIVATION";
        lead.updatedAt = new Date().toISOString();
        void syncLead(lead);
        demoStore.addLeadTimelineEvent(lead.id, { type: "reactivation_sent", label: "Reactivation outreach started", occurredAt: new Date().toISOString() });
      }
      break;
    case "notify_team":
    case "create_task":
    case "call_lead":
      // No internal task queue / staff-notification channel exists yet in
      // this build — logged in the automation_runs audit trail below, but
      // has no further side effect.
      break;
  }
}

function smsBodyFor(trigger: AutomationTrigger, firstName: string | undefined, orgName: string): string {
  const name = firstName ?? "there";
  switch (trigger) {
    case "lead.created":
      return `Hi ${name} — this is ${orgName}. We received your request and I can help you schedule service. What's going on?`;
    case "call.missed":
      return `Sorry we missed you — this is ${orgName}. I can help you schedule service right now. What do you need help with?`;
    case "estimate.unanswered":
      return `Hi ${name} — just checking whether you had any questions about your estimate. I can also help schedule the work or connect you with our office.`;
    case "lead.inactive":
      return `Hi ${name} — it's been a while! ${orgName} has a seasonal offer we thought you'd want to know about. Interested?`;
    default:
      return `Hi ${name} — following up from ${orgName}.`;
  }
}

export async function dispatchTrigger(trigger: AutomationTrigger, ctx: TriggerContext): Promise<void> {
  const workflows = demoStore
    .automationWorkflowsFor(ctx.organizationId)
    .filter((w) => w.enabled && w.trigger === trigger && matchesConditions(w.conditions, ctx));

  for (const workflow of workflows) {
    const now = new Date().toISOString();

    if (await withinCooldown(workflow, ctx.leadId)) {
      const run = demoStore.addAutomationRun({
        id: newId(),
        organizationId: ctx.organizationId,
        workflowId: workflow.id,
        leadId: ctx.leadId,
        jobId: ctx.jobId,
        triggeredBy: trigger,
        status: "skipped_cooldown",
        actionsRun: [],
        occurredAt: now,
      });
      void syncAutomationRun(run);
      continue;
    }

    if (exceededMaxRuns(workflow, ctx.leadId)) {
      const run = demoStore.addAutomationRun({
        id: newId(),
        organizationId: ctx.organizationId,
        workflowId: workflow.id,
        leadId: ctx.leadId,
        jobId: ctx.jobId,
        triggeredBy: trigger,
        status: "skipped_max_runs",
        actionsRun: [],
        occurredAt: now,
      });
      void syncAutomationRun(run);
      continue;
    }

    try {
      for (const action of workflow.actions) {
        await runAction(action, { ...ctx, trigger });
      }
      if (ctx.leadId) {
        demoStore.addLeadTimelineEvent(ctx.leadId, {
          type: "automation_triggered",
          label: workflow.name,
          occurredAt: now,
        });
      }
      const run = demoStore.addAutomationRun({
        id: newId(),
        organizationId: ctx.organizationId,
        workflowId: workflow.id,
        leadId: ctx.leadId,
        jobId: ctx.jobId,
        triggeredBy: trigger,
        status: "success",
        actionsRun: workflow.actions,
        occurredAt: now,
      });
      void syncAutomationRun(run);
    } catch (err) {
      console.error(`[automation-engine] workflow ${workflow.key} failed:`, err);
      const run = demoStore.addAutomationRun({
        id: newId(),
        organizationId: ctx.organizationId,
        workflowId: workflow.id,
        leadId: ctx.leadId,
        jobId: ctx.jobId,
        triggeredBy: trigger,
        status: "failed",
        actionsRun: [],
        occurredAt: now,
      });
      void syncAutomationRun(run);
    }
  }
}

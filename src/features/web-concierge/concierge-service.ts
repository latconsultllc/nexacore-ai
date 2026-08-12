import { demoStore, newId } from "@/lib/demo-data/store";
import { ORG_CA_ID, ORG_US_ID } from "@/lib/demo-data/seed";
import { AnthropicLLMProvider } from "@/lib/providers/llm/anthropic-llm-provider";
import { isLlmConfigured } from "@/lib/providers/llm/config";
import { MockLLMProvider } from "@/lib/providers/llm/mock-llm-provider";
import type { LLMProvider } from "@/lib/providers/llm/types";
import { ConciergeKnownFactsSchema, type ConciergeKnownFacts } from "@/lib/schemas/concierge";
import { createOrUpdateLeadFromFacts } from "@/lib/services/lead-service";
import { syncWebConversation } from "@/lib/services/supabase-sync";
import { dispatchTrigger } from "@/lib/services/automation-engine";
import type { WebConversation } from "@/lib/types/domain";

const MAX_MESSAGES_PER_SESSION = 60;

// Real model calls activate the moment LLM_API_KEY is set — see
// src/lib/providers/llm/anthropic-llm-provider.ts. Falls back to the
// heuristic MockLLMProvider otherwise (see docs/build-status.md).
const llmProvider: LLMProvider = isLlmConfigured()
  ? new AnthropicLLMProvider()
  : new MockLLMProvider();

export interface ConciergeResponse {
  conversationId: string;
  reply: string;
  ctas: { type: string; label: string }[];
  knownFacts: ConciergeKnownFacts;
  leadId?: string;
  rateLimited?: boolean;
  organizationId: string;
  demoPhone?: string;
}

// The two demo organizations double as "what your own dashboard would look
// like" — so the concierge picks the org whose industry/country most closely
// matches the visitor's first message. This is a simplification documented
// in docs/build-status.md; a production build would keep NexaCore's own
// sales pipeline separate from customer-tenant data entirely.
function guessOrgId(message: string): string {
  const isCanadian = /\b(canada|ontario|toronto|mississauga|brampton|vaughan|markham|quebec|alberta|british columbia|manitoba)\b/i.test(
    message
  );
  const isPlumbing = /plumb(ing|er|ers)/i.test(message);
  if (isCanadian || isPlumbing) return ORG_CA_ID;
  return ORG_US_ID;
}

function getOrCreateConversation(
  conversationId: string | undefined,
  visitorId: string,
  firstMessage: string,
  landingPage?: string,
  organizationIdOverride?: string
): WebConversation {
  if (conversationId) {
    const existing = demoStore.getWebConversation(conversationId);
    if (existing) return existing;
  }
  // A landing page's org is known for certain — no need to guess from the
  // visitor's message the way the generic homepage concierge does.
  const organizationId = organizationIdOverride ?? guessOrgId(firstMessage);
  const now = new Date().toISOString();
  const conv: WebConversation = {
    id: newId(),
    organizationId,
    anonymousVisitorId: visitorId,
    status: "ANONYMOUS",
    startedAt: now,
    lastMessageAt: now,
    landingPage,
    leadScore: 0,
    messages: [],
    knownFacts: {},
  };
  return demoStore.upsertWebConversation(conv);
}

// Campaign channel -> acquisitionSource, so a lead landing via a Google Ads
// campaign records "GOOGLE_ADS" rather than the generic "WEBSITE" default.
const CHANNEL_TO_ACQUISITION_SOURCE: Record<string, "GOOGLE_ADS" | "GOOGLE_LSA" | "META_ADS" | "REFERRAL" | "GOOGLE_ORGANIC"> = {
  GOOGLE_ADS: "GOOGLE_ADS",
  GOOGLE_LSA: "GOOGLE_LSA",
  META_ADS: "META_ADS",
  REFERRAL: "REFERRAL",
  ORGANIC: "GOOGLE_ORGANIC",
};

export async function postConciergeMessage(params: {
  conversationId?: string;
  visitorId: string;
  message: string;
  landingPage?: string;
  campaignId?: string;
  landingPageId?: string;
}): Promise<ConciergeResponse> {
  const landingPageRecord = params.landingPageId
    ? demoStore.landingPages.find((p) => p.id === params.landingPageId)
    : undefined;
  const conversation = getOrCreateConversation(
    params.conversationId,
    params.visitorId,
    params.message,
    params.landingPage,
    landingPageRecord?.organizationId
  );
  const org = demoStore.getOrganization(conversation.organizationId);
  // A brand-tagged landing page (e.g. PyraClean's, under the Siesie org)
  // should introduce itself as that brand, not the org's own name — see
  // Brand in types/domain.ts.
  const brand = landingPageRecord?.brandId ? demoStore.getBrand(landingPageRecord.brandId) : undefined;
  const businessContext =
    landingPageRecord && org
      ? { organizationName: brand?.name ?? org.name, industry: org.industry, city: landingPageRecord.city }
      : undefined;

  if (conversation.messages.length >= MAX_MESSAGES_PER_SESSION) {
    return {
      conversationId: conversation.id,
      reply:
        "We've covered a lot of ground in this session. Let's continue over a quick walkthrough so a real person can dig into the specifics with you.",
      ctas: [{ type: "book_walkthrough", label: "Book a Walkthrough" }],
      knownFacts: ConciergeKnownFactsSchema.parse(conversation.knownFacts ?? {}),
      leadId: conversation.leadId,
      rateLimited: true,
      organizationId: conversation.organizationId,
      demoPhone: org?.demoUsPhone ?? org?.demoCaPhone,
    };
  }

  const trimmedMessage = params.message.trim().slice(0, 2000);
  const now = new Date().toISOString();
  demoStore.addWebMessage(conversation.id, {
    role: "visitor",
    content: trimmedMessage,
    createdAt: now,
  });

  const history = conversation.messages.map((m) => ({
    role: m.role === "assistant" ? ("assistant" as const) : ("visitor" as const),
    content: m.content,
  }));

  const knownFacts = ConciergeKnownFactsSchema.parse(conversation.knownFacts ?? {});

  const turn = await llmProvider.runConciergeTurn({
    conversationId: conversation.id,
    visitorMessage: trimmedMessage,
    history,
    knownFacts,
    businessContext,
  });

  conversation.knownFacts = turn.updatedFacts;
  demoStore.addWebMessage(conversation.id, {
    role: "assistant",
    content: turn.reply,
    createdAt: new Date().toISOString(),
  });

  const hasQualifyingSignal =
    turn.updatedFacts.industry ||
    turn.updatedFacts.email ||
    turn.updatedFacts.phone ||
    turn.updatedFacts.businessName;

  let leadId = conversation.leadId;
  if (hasQualifyingSignal) {
    const isNewLead = !leadId;
    const campaign = params.campaignId ? demoStore.getCampaign(params.campaignId) : undefined;
    const acquisitionSource = campaign ? CHANNEL_TO_ACQUISITION_SOURCE[campaign.channel] : undefined;
    const lead = createOrUpdateLeadFromFacts({
      organizationId: conversation.organizationId,
      existingLeadId: leadId,
      facts: turn.updatedFacts,
      source: "AI_WEB_CONCIERGE",
      webConversationId: conversation.id,
      landingPage: params.landingPage,
      campaignId: params.campaignId,
      landingPageId: params.landingPageId,
      acquisitionSource,
    });
    leadId = lead.id;

    if (isNewLead && (params.campaignId || params.landingPageId)) {
      demoStore.addAttributionTouchpoint({
        id: newId(),
        organizationId: conversation.organizationId,
        leadId: lead.id,
        visitorId: params.visitorId,
        type: "form_submit",
        acquisitionSource: lead.acquisitionSource,
        campaignId: params.campaignId,
        landingPageId: params.landingPageId,
        occurredAt: now,
      });
    }
    conversation.leadId = lead.id;
    conversation.leadScore = lead.qualificationScore;
    conversation.status =
      turn.ctas.some((c) => c.type !== "call_ai" && c.type !== "speak_to_person")
        ? "QUALIFIED"
        : "IDENTIFIED";

    demoStore.addLeadTimelineEvent(lead.id, {
      type: "fact_captured",
      label: "Web concierge conversation",
      detail: trimmedMessage,
      occurredAt: now,
    });

    if (isNewLead) {
      void dispatchTrigger("lead.created", { organizationId: conversation.organizationId, leadId: lead.id });
    }
  }

  demoStore.upsertWebConversation(conversation);
  void syncWebConversation(conversation);

  return {
    conversationId: conversation.id,
    reply: turn.reply,
    ctas: turn.ctas,
    knownFacts: turn.updatedFacts,
    leadId,
    organizationId: conversation.organizationId,
    demoPhone: org?.demoUsPhone ?? org?.demoCaPhone,
  };
}

export function getConversation(conversationId: string) {
  return demoStore.getWebConversation(conversationId);
}

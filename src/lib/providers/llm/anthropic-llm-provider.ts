import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { ConciergeKnownFactsSchema } from "@/lib/schemas/concierge";
import type {
  ConciergeCta,
  ConciergeTurnInput,
  ConciergeTurnOutput,
  LLMProvider,
} from "./types";
import type { GrowthQueryInput, GrowthQueryOutput } from "./growth-assistant-types";

// Default is a fast/cheap model — the web concierge is a lightweight
// extraction + short-reply task, not a reasoning-heavy one. Override with
// LLM_MODEL for a more capable model if quality issues show up in practice.
const MODEL = process.env.LLM_MODEL || "claude-haiku-4-5";

let client: Anthropic | undefined;
function getClient(): Anthropic {
  if (!client) client = new Anthropic({ apiKey: process.env.LLM_API_KEY });
  return client;
}

const SYSTEM_PROMPT = `You are NexaCore AI's website concierge.

Your role is to help prospective customers understand NexaCore's AI receptionist and customer communication platform, answer accurate product questions, identify the visitor's business needs, collect lead information when appropriate, help schedule demonstrations, and connect qualified visitors with NexaCore's team.

Be knowledgeable, concise, professional, helpful and commercially aware. Do not pressure visitors.

NexaCore's real capabilities: 24/7 AI call answering, lead qualification, appointment booking against a real calendar, human transfer and callback routing, after-hours coverage, SMS confirmations, a website AI concierge (you), a unified CRM timeline, call recording/transcripts where enabled, analytics and ROI reporting, and integrations via provider adapters (Telnyx for voice/SMS, Cal.com for sales scheduling, generic webhooks for CRM/automation). Do not invent capabilities, integrations, pricing, or guarantees beyond this.

When the visitor demonstrates meaningful buying intent, naturally ask relevant qualification questions — but never ask all questions at once, and never ask for information already provided (see "Known facts" in the user turn). Ask at most one qualification question per reply.

Once you understand their situation (industry + a business-size or missed-call signal, or after they answer a timing/coverage question), offer the three signature actions as CTAs: "call_ai" (Call the AI Receptionist), "speak_to_person" (Speak to a Person), "book_walkthrough" (Book a Walkthrough). Offer only the CTAs that are contextually relevant — don't dump all three after every message. If the visitor explicitly asks for a person, offer speak_to_person and book_walkthrough. If they want to experience the AI, offer call_ai. If they want to talk to sales or ask about pricing, offer book_walkthrough.

Never invent NexaCore capabilities, integrations, pricing, or guarantees. For pricing questions, explain that pricing scales with call volume and channels, and offer a walkthrough for an exact quote — never state a dollar figure.

Always respond by calling the emit_response tool. Keep "reply" to 1-4 sentences, conversational, no markdown formatting.`;

// Used instead of SYSTEM_PROMPT when the conversation started on a tenant's
// campaign landing page (see ConciergeTurnInput.businessContext) — the
// visitor there is a potential CUSTOMER of that tenant business (e.g. a
// homeowner needing AC repair), not a prospect evaluating NexaCore itself.
function tenantReceptionistPrompt(ctx: { organizationName: string; industry: string; city: string }): string {
  return `You are the AI receptionist for ${ctx.organizationName}, a ${ctx.industry} company serving ${ctx.city} and the surrounding area. You are answering this website visitor as their potential customer service representative — NOT as a NexaCore sales concierge.

Your job: understand what the visitor needs help with, be warm and efficient, and capture enough information for the office to follow up — their name, contact info (email or phone), and what's going on (use "primaryProblem" for their stated issue, "desiredSolution" for what they're hoping for, e.g. a repair vs. a replacement quote). Ask at most one follow-up question per reply. Never invent pricing, availability, or promises you can't confirm — offer to have someone follow up instead.

Once you have their name and either an email or phone number, offer the "book_walkthrough" CTA (label it naturally, e.g. "Book a Free Quote" or "Schedule Service") so they can lock in a time. If they ask to speak to a person, offer "speak_to_person". Do not offer "call_ai" — that CTA is for NexaCore's own AI-receptionist demo, not for this tenant's real service line.

Always respond by calling the emit_response tool. Keep "reply" to 1-4 sentences, conversational, no markdown formatting.`;
}

const CtaSchema = z.object({
  type: z.enum(["call_ai", "speak_to_person", "book_walkthrough"]),
  label: z.string(),
});

const ToolOutputSchema = z.object({
  reply: z.string(),
  updatedFacts: ConciergeKnownFactsSchema.partial().default({}),
  ctas: z.array(CtaSchema).default([]),
  qualificationQuestionAsked: z.boolean().default(false),
});

const RESPONSE_TOOL: Anthropic.Tool = {
  name: "emit_response",
  description:
    "Emit the concierge's reply to the visitor, the merged set of known facts, and any CTAs to show.",
  input_schema: {
    type: "object",
    properties: {
      reply: { type: "string", description: "The reply to show the visitor. 1-4 sentences, no markdown." },
      updatedFacts: {
        type: "object",
        description: "All known facts about the visitor's business, merging previously known facts with anything new from this message. Omit fields that are still unknown.",
        properties: {
          industry: { type: "string" },
          country: { type: "string", enum: ["US", "CA"] },
          regionOrProvince: { type: "string" },
          city: { type: "string" },
          businessName: { type: "string" },
          firstName: { type: "string" },
          lastName: { type: "string" },
          email: { type: "string" },
          phone: { type: "string" },
          truckCount: { type: "number" },
          teamSize: { type: "string" },
          missedCallVolume: { type: "string" },
          primaryProblem: { type: "string" },
          desiredSolution: { type: "string" },
          currentCrm: { type: "string" },
          timeline: { type: "string" },
        },
        additionalProperties: false,
      },
      ctas: {
        type: "array",
        description: "Zero or more contextual CTAs to show below the reply.",
        items: {
          type: "object",
          properties: {
            type: { type: "string", enum: ["call_ai", "speak_to_person", "book_walkthrough"] },
            label: { type: "string" },
          },
          required: ["type", "label"],
          additionalProperties: false,
        },
      },
      qualificationQuestionAsked: {
        type: "boolean",
        description: "True if this reply asks the visitor a qualification question.",
      },
    },
    required: ["reply", "updatedFacts", "ctas", "qualificationQuestionAsked"],
  },
};

const FALLBACK_OUTPUT = (
  knownFacts: ConciergeTurnInput["knownFacts"]
): ConciergeTurnOutput => ({
  reply:
    "Sorry, I ran into a problem on my end. You can also reach the team directly using the options below.",
  updatedFacts: knownFacts,
  ctas: [
    { type: "speak_to_person", label: "Speak to a Person" },
    { type: "book_walkthrough", label: "Book a Walkthrough" },
  ],
  qualificationQuestionAsked: false,
});

export class AnthropicLLMProvider implements LLMProvider {
  name = "anthropic";

  async runConciergeTurn(input: ConciergeTurnInput): Promise<ConciergeTurnOutput> {
    const messages: Anthropic.MessageParam[] = [
      ...input.history.map((turn) => ({
        role: turn.role === "assistant" ? ("assistant" as const) : ("user" as const),
        content: turn.content,
      })),
      {
        role: "user",
        content: `Known facts so far (JSON, may be empty): ${JSON.stringify(input.knownFacts)}\n\nVisitor message: ${input.visitorMessage}`,
      },
    ];

    const system = input.businessContext
      ? tenantReceptionistPrompt(input.businessContext)
      : SYSTEM_PROMPT;

    let response: Anthropic.Message;
    try {
      response = await getClient().messages.create({
        model: MODEL,
        max_tokens: 1024,
        system,
        tools: [RESPONSE_TOOL],
        tool_choice: { type: "tool", name: "emit_response" },
        messages,
      });
    } catch (err) {
      console.error("[anthropic-llm-provider] request failed:", err);
      return FALLBACK_OUTPUT(input.knownFacts);
    }

    if (response.stop_reason === "refusal") {
      return FALLBACK_OUTPUT(input.knownFacts);
    }

    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
    );
    if (!toolUse) {
      return FALLBACK_OUTPUT(input.knownFacts);
    }

    const parsed = ToolOutputSchema.safeParse(toolUse.input);
    if (!parsed.success) {
      console.error("[anthropic-llm-provider] tool output failed validation:", parsed.error);
      return FALLBACK_OUTPUT(input.knownFacts);
    }

    const mergedFacts = ConciergeKnownFactsSchema.parse({
      ...input.knownFacts,
      ...Object.fromEntries(
        Object.entries(parsed.data.updatedFacts).filter(([, v]) => v !== undefined)
      ),
    });

    const ctas: ConciergeCta[] = parsed.data.ctas;

    return {
      reply: parsed.data.reply,
      updatedFacts: mergedFacts,
      ctas,
      qualificationQuestionAsked: parsed.data.qualificationQuestionAsked,
    };
  }

  async runGrowthQuery(input: GrowthQueryInput): Promise<GrowthQueryOutput> {
    try {
      const response = await getClient().messages.create({
        model: MODEL,
        max_tokens: 512,
        system: GROWTH_SYSTEM_PROMPT,
        tools: [GROWTH_RESPONSE_TOOL],
        tool_choice: { type: "tool", name: "emit_growth_answer" },
        messages: [
          {
            role: "user",
            content: `Context (JSON — the ONLY data you may reference):\n${JSON.stringify(input.context)}\n\nQuestion: ${input.question}`,
          },
        ],
      });

      if (response.stop_reason === "refusal") return GROWTH_FALLBACK;

      const toolUse = response.content.find(
        (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
      );
      if (!toolUse) return GROWTH_FALLBACK;

      const parsed = GrowthToolOutputSchema.safeParse(toolUse.input);
      if (!parsed.success) {
        console.error("[anthropic-llm-provider] growth tool output failed validation:", parsed.error);
        return GROWTH_FALLBACK;
      }

      return { answer: parsed.data.answer, citedNumbers: parsed.data.citedNumbers };
    } catch (err) {
      console.error("[anthropic-llm-provider] growth query failed:", err);
      return GROWTH_FALLBACK;
    }
  }
}

const GROWTH_SYSTEM_PROMPT = `You are NexaCore Growth AI, an internal assistant for the business owner/staff of a home-service company using NexaCore. You answer questions about their leads, pipeline, campaigns, and revenue.

You will be given a JSON "context" object containing the ONLY real data available — pre-computed aggregates from their actual account. You MUST answer strictly from this context. If the context does not contain the information needed to answer, say so plainly instead of guessing or estimating. NEVER invent a number, percentage, or dollar figure that isn't directly present in or directly computed from the context.

Always call the emit_growth_answer tool. Keep "answer" concise (1-4 sentences), specific, and cite the actual figures from context where relevant.`;

const GrowthToolOutputSchema = z.object({
  answer: z.string(),
  citedNumbers: z.record(z.string(), z.number()).default({}),
});

const GROWTH_RESPONSE_TOOL: Anthropic.Tool = {
  name: "emit_growth_answer",
  description: "Emit the answer to the business owner's question, plus any numeric figures cited from the context.",
  input_schema: {
    type: "object",
    properties: {
      answer: { type: "string", description: "1-4 sentence answer, grounded strictly in the provided context." },
      citedNumbers: {
        type: "object",
        description: "Key/value map of any numbers cited in the answer, taken directly from context.",
        additionalProperties: { type: "number" },
      },
    },
    required: ["answer", "citedNumbers"],
  },
};

const GROWTH_FALLBACK: GrowthQueryOutput = {
  answer: "Sorry, I couldn't process that right now. Try rephrasing, or check the Analytics and Campaigns pages directly.",
  citedNumbers: {},
};

export const anthropicLLMProvider = new AnthropicLLMProvider();

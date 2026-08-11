import type { ConciergeKnownFacts } from "@/lib/schemas/concierge";
import type { GrowthQueryInput, GrowthQueryOutput } from "./growth-assistant-types";

export interface ConciergeTurnInput {
  conversationId: string;
  visitorMessage: string;
  history: { role: "visitor" | "assistant"; content: string }[];
  knownFacts: ConciergeKnownFacts;
  // Set when the conversation started on a tenant's campaign landing page
  // (/lp/[slug]) — switches the concierge's persona from "NexaCore's own
  // sales concierge talking to a prospect" to "this tenant's AI
  // receptionist talking to one of their potential customers". See
  // anthropic-llm-provider.ts's two system prompts.
  businessContext?: {
    organizationName: string;
    industry: string;
    city: string;
  };
}

export interface ConciergeCta {
  type: "call_ai" | "speak_to_person" | "book_walkthrough" | "appointment_slots";
  label: string;
}

export interface ConciergeTurnOutput {
  reply: string;
  updatedFacts: ConciergeKnownFacts;
  ctas: ConciergeCta[];
  qualificationQuestionAsked: boolean;
}

// LLMProvider is the seam between free-text conversation and the rest of the
// app. Demo Mode uses a heuristic MockLLMProvider so the signature flow works
// with zero API keys; a real provider can be swapped in via LLM_PROVIDER.
export interface LLMProvider {
  name: string;
  runConciergeTurn(input: ConciergeTurnInput): Promise<ConciergeTurnOutput>;
  // Business-owner-facing Growth AI — see growth-assistant-types.ts.
  runGrowthQuery(input: GrowthQueryInput): Promise<GrowthQueryOutput>;
}

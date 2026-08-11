// The business-owner-facing "NexaCore Growth AI" — distinct from the
// customer-facing web concierge (ConciergeTurnInput/Output above). Answers
// questions like "which channel converts best?" using ONLY the structured
// context assembled from real demoStore data — never invents a number.
export interface GrowthQueryInput {
  organizationId: string;
  question: string;
  // Pre-assembled, real aggregates only — see growth-assistant-service.ts's
  // buildGrowthContext(). Passed as a JSON blob in the prompt.
  context: Record<string, unknown>;
}

export interface GrowthQueryOutput {
  answer: string;
  // Which numbers from `context` the answer actually cites — lets the UI
  // (and anyone auditing this) spot-check that nothing was invented.
  citedNumbers: Record<string, number>;
}

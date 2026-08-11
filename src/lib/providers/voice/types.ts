import type { Call } from "@/lib/types/domain";

export interface RunDemoScenarioInput {
  organizationId: string;
  scenarioId: string;
  leadId?: string;
}

export interface RunDemoScenarioResult {
  call: Call;
}

// VoiceProvider is the seam for inbound/outbound telephony + voice AI.
// TelnyxVoiceProvider is the production target (see docs/architecture.md);
// MockVoiceProvider simulates a full call life cycle for Demo Mode so the
// signature flow works before Telnyx credentials exist.
export interface VoiceProvider {
  name: string;
  runDemoScenario(input: RunDemoScenarioInput): Promise<RunDemoScenarioResult>;
  getDemoNumber(organizationId: string): Promise<string | undefined>;
}

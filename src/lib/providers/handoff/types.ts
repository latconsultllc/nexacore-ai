export type TeamAvailability =
  | "TEAM_AVAILABLE"
  | "TEAM_BUSY"
  | "OUTSIDE_BUSINESS_HOURS";

export interface HumanHandoffResult {
  availability: TeamAvailability;
  salesPhone?: string;
  callbackOffered: boolean;
}

// Default implementation is PhoneHumanHandoffProvider (routes to a phone
// number based on business hours). Never claim a live human is available
// when it can't be confirmed.
export interface HumanHandoffProvider {
  name: string;
  requestHandoff(organizationId: string): Promise<HumanHandoffResult>;
}

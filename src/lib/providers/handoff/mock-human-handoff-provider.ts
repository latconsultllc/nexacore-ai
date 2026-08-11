import { demoStore } from "@/lib/demo-data/store";
import { isWithinBusinessHours } from "@/lib/services/business-hours-service";
import type { HumanHandoffProvider, HumanHandoffResult } from "./types";

// PhoneHumanHandoffProvider is the production target — routes to a real
// phone destination. This mock reports availability based on configured
// business hours without pretending a human actually picked up.
export class MockHumanHandoffProvider implements HumanHandoffProvider {
  name = "mock";

  async requestHandoff(organizationId: string): Promise<HumanHandoffResult> {
    const org = demoStore.getOrganization(organizationId);
    const withinHours = org ? isWithinBusinessHours(org.timezone) : false;
    return {
      availability: withinHours ? "TEAM_AVAILABLE" : "OUTSIDE_BUSINESS_HOURS",
      salesPhone: org?.mainPhone,
      callbackOffered: true,
    };
  }
}

export const mockHumanHandoffProvider = new MockHumanHandoffProvider();

import type { MessagingProvider, SendSmsInput, SendSmsResult } from "./types";

// Logs the message and reports it as "sent" without calling a real carrier.
// Used in Demo Mode / local dev; TelnyxMessagingProvider is the production target.
export class ConsoleMessagingProvider implements MessagingProvider {
  name = "console";

  async sendSms(input: SendSmsInput): Promise<SendSmsResult> {
    console.log(`[demo-sms] to=${input.to} org=${input.organizationId} body="${input.body}"`);
    return { status: "sent", providerMessageId: `demo_sms_${Date.now()}` };
  }
}

export const consoleMessagingProvider = new ConsoleMessagingProvider();

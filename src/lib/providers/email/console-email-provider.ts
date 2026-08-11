import type { EmailProvider, SendEmailInput, SendEmailResult } from "./types";

// Logs the email and reports it as "sent" without calling a real provider.
export class ConsoleEmailProvider implements EmailProvider {
  name = "console";

  async sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
    console.log(`[demo-email] to=${input.to} org=${input.organizationId} subject="${input.subject}"`);
    return { status: "sent", providerMessageId: `demo_email_${Date.now()}` };
  }
}

export const consoleEmailProvider = new ConsoleEmailProvider();

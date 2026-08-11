export type EmailStatus = "queued" | "sent" | "delivered" | "failed";

export interface SendEmailInput {
  to: string;
  subject: string;
  body: string;
  organizationId: string;
}

export interface SendEmailResult {
  status: EmailStatus;
  providerMessageId?: string;
  error?: string;
}

// No real email provider exists yet — ConsoleEmailProvider is the only
// implementation (same posture as Telnyx voice today: mock, staying mock
// until a real transactional-email service is connected).
export interface EmailProvider {
  name: string;
  sendEmail(input: SendEmailInput): Promise<SendEmailResult>;
}

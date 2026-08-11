export type MessageStatus = "queued" | "sent" | "delivered" | "failed";

export interface SendSmsInput {
  to: string;
  body: string;
  organizationId: string;
}

export interface SendSmsResult {
  status: MessageStatus;
  providerMessageId?: string;
  error?: string;
}

// Default target is TelnyxMessagingProvider; ConsoleMessagingProvider is used
// in Demo Mode / local dev and simply logs + records the message.
export interface MessagingProvider {
  name: string;
  sendSms(input: SendSmsInput): Promise<SendSmsResult>;
}

import { getTelnyxClient } from "@/lib/telnyx/client";
import type { MessagingProvider, SendSmsInput, SendSmsResult } from "./types";

export class TelnyxMessagingProvider implements MessagingProvider {
  name = "telnyx";

  async sendSms(input: SendSmsInput): Promise<SendSmsResult> {
    const from = process.env.TELNYX_FROM_NUMBER;
    if (!from) {
      return { status: "failed", error: "TELNYX_FROM_NUMBER is not configured" };
    }

    try {
      const response = await getTelnyxClient().messages.send({
        from,
        to: input.to,
        text: input.body,
        messaging_profile_id: process.env.TELNYX_MESSAGING_PROFILE_ID || undefined,
      });

      return {
        status: "sent",
        providerMessageId: response.data?.id,
      };
    } catch (err) {
      console.error("[telnyx-messaging-provider] sendSms failed:", err);
      return {
        status: "failed",
        error: err instanceof Error ? err.message : "Unknown Telnyx error",
      };
    }
  }
}

export const telnyxMessagingProvider = new TelnyxMessagingProvider();

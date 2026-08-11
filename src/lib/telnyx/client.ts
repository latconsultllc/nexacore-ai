import Telnyx from "telnyx";

// Reads TELNYX_API_KEY / TELNYX_PUBLIC_KEY from env automatically when not
// passed explicitly. Safe to construct even with no key set — it just won't
// be usable until isTelnyxConfigured() is true (see
// src/lib/providers/voice/config.ts).
let client: Telnyx | undefined;
export function getTelnyxClient(): Telnyx {
  if (!client) client = new Telnyx({});
  return client;
}

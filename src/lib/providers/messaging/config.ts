export function isTelnyxMessagingConfigured(): boolean {
  return Boolean(
    process.env.TELNYX_API_KEY &&
      process.env.TELNYX_FROM_NUMBER &&
      process.env.TELNYX_API_KEY !== ""
  );
}

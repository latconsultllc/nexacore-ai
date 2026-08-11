export function isTelnyxConfigured(): boolean {
  return Boolean(
    process.env.TELNYX_API_KEY &&
      process.env.TELNYX_CONNECTION_ID &&
      process.env.TELNYX_API_KEY !== ""
  );
}

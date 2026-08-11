export function isCalComConfigured(): boolean {
  return Boolean(
    process.env.CALCOM_API_KEY &&
      process.env.CALCOM_EVENT_TYPE_ID &&
      process.env.CALCOM_API_KEY !== ""
  );
}

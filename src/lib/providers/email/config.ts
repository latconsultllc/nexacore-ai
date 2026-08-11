// Always false this pass — no real email provider is wired up. Documented
// future work, exactly like Telnyx voice's isTelnyxConfigured() before that
// was wired: ConsoleEmailProvider is the only implementation for now.
export function isEmailConfigured(): boolean {
  return false;
}

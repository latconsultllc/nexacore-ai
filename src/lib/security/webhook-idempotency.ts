import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

// In-memory fallback only — used when Supabase isn't configured (local dev
// with no credentials), matching this codebase's isXConfigured() convention.
// NOT durable across cold starts/multiple instances; the primary guard below
// is the webhook_events table.
declare global {
  var __nexacoreProcessedWebhooksFallback: Set<string> | undefined;
}

function fallbackSeen(): Set<string> {
  if (!globalThis.__nexacoreProcessedWebhooksFallback) {
    globalThis.__nexacoreProcessedWebhooksFallback = new Set();
  }
  return globalThis.__nexacoreProcessedWebhooksFallback;
}

// Durable idempotency guard backed by webhook_events' unique
// (provider, event_id) constraint (supabase/migrations/20260808000000_init_schema.sql)
// — correct across Vercel's multi-instance, cold-start serverless model,
// unlike a process-local Set. Returns true the first time (provider,
// eventId) is seen, false on repeat deliveries — the caller should skip
// re-processing on false.
export async function markWebhookProcessed(
  provider: string,
  eventId: string,
  eventType?: string
): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    const key = `${provider}:${eventId}`;
    const store = fallbackSeen();
    if (store.has(key)) return false;
    store.add(key);
    if (store.size > 5000) {
      const first = store.values().next().value;
      if (first) store.delete(first);
    }
    return true;
  }

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase
    .from("webhook_events")
    .insert({ provider, event_id: eventId, event_type: eventType });

  if (!error) return true;
  if (error.code === "23505") return false; // unique violation — already processed

  // Any other error (network blip, RLS misconfiguration, etc.) — log and
  // process anyway so a real webhook isn't silently dropped on a transient
  // failure; this only weakens dedup on error, it never blocks delivery.
  console.error("[webhook-idempotency] insert failed, processing anyway:", error);
  return true;
}

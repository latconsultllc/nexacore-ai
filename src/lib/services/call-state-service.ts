import { demoStore } from "@/lib/demo-data/store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { mapCallRow } from "@/lib/supabase/mappers";
import type { Call } from "@/lib/types/domain";

// Telnyx's four call-lifecycle webhook events (call.initiated, call.answered,
// call.hangup, call.conversation.ended) arrive as separate HTTP requests —
// nothing guarantees they land on the same Vercel serverless instance, so a
// plain in-memory demoStore.calls.find() can silently miss on any event
// after the first. When that happens the call gets stuck at
// status: "IN_PROGRESS" forever: answeredAt/endedAt/durationSeconds never
// get set, and the missed-call automation trigger never fires. This falls
// back to Supabase (the durable source of truth) when the in-memory find
// misses, then re-hydrates demoStore so the rest of this same instance's
// handling resolves fast. Safe to call unconditionally — when Supabase isn't
// configured it's just today's in-memory-only lookup.
export async function getCallForUpdate(providerCallId: string): Promise<Call | undefined> {
  const local = demoStore.calls.find((c) => c.providerCallId === providerCallId);
  if (local) return local;

  if (!isSupabaseConfigured()) return undefined;

  try {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("calls")
      .select("*")
      .eq("provider", "telnyx")
      .eq("provider_call_id", providerCallId)
      .maybeSingle();
    if (error || !data) return undefined;

    const mapped = mapCallRow(data);
    demoStore.calls.unshift(mapped);
    return mapped;
  } catch (err) {
    console.error("[call-state-service] getCallForUpdate threw:", err);
    return undefined;
  }
}

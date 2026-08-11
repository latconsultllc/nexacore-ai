import { createBrowserClient } from "@supabase/ssr";

// Browser-side Supabase client. Only safe to call when isSupabaseConfigured()
// is true — see src/lib/supabase/config.ts.
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

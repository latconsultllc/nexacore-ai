// Feature-detection: the app runs entirely on the in-memory demo store until
// real Supabase credentials are present, at which point persistence-backed
// paths (currently: lead capture from the web concierge and contact form —
// see src/lib/services/lead-service.ts) start writing through to Postgres as
// well. Nothing else in the app needs to branch on this directly.
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.NEXT_PUBLIC_SUPABASE_URL !== "" &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project")
  );
}

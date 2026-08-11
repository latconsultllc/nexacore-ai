import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface SessionUser {
  id: string;
  email: string;
}

export interface OrgMembership {
  organizationId: string;
  role: string;
}

// Cached per-request (React cache()) so a single page render — which may
// touch this from admin/layout.tsx and again from resolveOrgId — only hits
// Supabase Auth once. Uses getUser(), not getSession(): getUser() revalidates
// the JWT against Supabase server-side, which is required for anything
// trust-sensitive (getSession() only decodes the local cookie).
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) return null;
  return { id: data.user.id, email: data.user.email };
});

// Reads via the session-scoped anon client, not the service-role admin
// client — RLS already has a self-read policy for exactly this
// ("members can read their membership rows" on organization_members, see
// supabase/migrations/20260808000000_init_schema.sql), so least-privilege
// access is available for free and preferred over the admin client here.
export const getUserOrgMemberships = cache(async (userId: string): Promise<OrgMembership[]> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("organization_members")
    .select("organization_id, role")
    .eq("user_id", userId);
  if (error || !data) return [];
  return data.map((row) => ({
    organizationId: row.organization_id as string,
    role: row.role as string,
  }));
});

export interface AdminSession {
  user: SessionUser;
  memberships: OrgMembership[];
}

// Callers should redirect to /admin/login when this returns null rather than
// throwing — the proxy guard already blocks unauthenticated requests before
// they reach a page, so this is defense in depth, not the primary gate.
export async function getAdminSession(): Promise<AdminSession | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const memberships = await getUserOrgMemberships(user.id);
  return { user, memberships };
}

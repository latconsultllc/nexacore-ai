import { cookies } from "next/headers";
import { demoStore } from "@/lib/demo-data/store";
import { ORG_US_ID } from "@/lib/demo-data/seed";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSessionUser, getUserOrgMemberships } from "@/lib/services/session";

export const ADMIN_ORG_COOKIE = "nexacore_admin_org";

// Resolves the current admin organization from (in priority order) an
// explicit ?org= query param, the persisted cookie (set by OrgSwitcher), or
// the caller's first membership. Reading the cookie server-side lets the org
// switcher avoid useSearchParams entirely — it just sets a cookie and
// refreshes.
//
// Signature is unchanged from before real auth existed — every admin page
// still just calls resolveOrgId(params.org) — but the org id returned is now
// scoped to organizations the signed-in user actually belongs to
// (organization_members), not merely "any org id that exists in demoStore."
export async function resolveOrgId(orgParam: string | string[] | undefined): Promise<string> {
  const value = Array.isArray(orgParam) ? orgParam[0] : orgParam;
  const cookieStore = await cookies();
  const cookieOrg = cookieStore.get(ADMIN_ORG_COOKIE)?.value;

  if (!isSupabaseConfigured()) {
    // No credentials configured — same as local dev before this pass
    // (proxy.ts also skips the auth gate entirely in this case), matching
    // every other isXConfigured()-gated fallback in this codebase.
    if (value && demoStore.getOrganization(value)) return value;
    if (cookieOrg && demoStore.getOrganization(cookieOrg)) return cookieOrg;
    return ORG_US_ID;
  }

  const user = await getSessionUser();
  // Unreachable in normal operation — the proxy guard already redirects
  // unauthenticated requests to /admin/login before any admin page renders
  // — kept only as defense in depth for a route that imports this directly.
  if (!user) return ORG_US_ID;

  const memberships = await getUserOrgMemberships(user.id);
  const orgIds = memberships.map((m) => m.organizationId);

  if (value && orgIds.includes(value) && demoStore.getOrganization(value)) return value;
  if (cookieOrg && orgIds.includes(cookieOrg) && demoStore.getOrganization(cookieOrg)) return cookieOrg;
  if (orgIds.length > 0) return orgIds[0];

  // A real, authenticated user with zero memberships — admin/layout.tsx
  // renders a "no organizations assigned" screen before this is ever
  // reached in practice.
  return ORG_US_ID;
}

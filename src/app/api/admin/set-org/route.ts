import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { demoStore } from "@/lib/demo-data/store";
import { ADMIN_ORG_COOKIE } from "@/lib/services/current-org";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSessionUser, getUserOrgMemberships } from "@/lib/services/session";

const BodySchema = z.object({ orgId: z.string() });

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(json);
  if (!parsed.success || !demoStore.getOrganization(parsed.data.orgId)) {
    return NextResponse.json({ error: "Unknown organization" }, { status: 400 });
  }

  // A signed-in user could otherwise switch to an org they don't belong to
  // via a raw request even though the OrgSwitcher UI wouldn't offer it.
  if (isSupabaseConfigured()) {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    const memberships = await getUserOrgMemberships(user.id);
    const isMember = memberships.some((m) => m.organizationId === parsed.data.orgId);
    if (!isMember) {
      return NextResponse.json({ error: "Not a member of this organization" }, { status: 403 });
    }
  }

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_ORG_COOKIE, parsed.data.orgId, {
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    sameSite: "lax",
  });

  return NextResponse.json({ success: true });
}

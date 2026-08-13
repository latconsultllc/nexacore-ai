import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ADMIN_ORG_COOKIE } from "@/lib/services/current-org";
import { getOrgForHost } from "@/lib/config/white-label";

// Auth guard for /admin/* and /api/admin/* — everything else (marketing
// site, /demo, /lp/[slug], /[service]/[city]) is untouched by the matcher
// below and stays fully public.
//
// If Supabase isn't configured (no credentials — e.g. a fresh local clone),
// there's no possible source of truth for identity, so the gate is skipped
// entirely rather than crashing: this preserves the existing
// isXConfigured()-gated "everything degrades gracefully without
// credentials" convention used throughout this codebase.
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const domainOrgId = getOrgForHost(request.headers.get("host"));

  // A white-label domain (e.g. hub.siesiecleaning.com) locks straight into
  // that org's branded dashboard — its bare root should never show
  // NexaCore's own marketing homepage.
  if (domainOrgId && path === "/") {
    const redirect = NextResponse.redirect(new URL("/admin", request.url));
    redirect.cookies.set(ADMIN_ORG_COOKIE, domainOrgId);
    return redirect;
  }

  // "/" was only added to the matcher for the white-label redirect above —
  // on every other domain (and every other path), the auth gate below must
  // stay scoped to /admin and /api/admin exactly as before, or an anonymous
  // visitor hitting the public marketing homepage would get redirected to
  // /admin/login.
  const isAdminPath = path === "/admin" || path.startsWith("/admin/") || path.startsWith("/api/admin");
  if (!isAdminPath || !isSupabaseConfigured()) {
    return NextResponse.next();
  }

  const isPublicAdminRoute = path === "/admin/login" || path.startsWith("/admin/auth/callback");

  // admin/layout.tsx wraps /admin/login too (it's a page.tsx nested under
  // app/admin/), so it needs to know the current path to skip its own
  // session gate for that one route — Server Component layouts don't
  // receive the pathname directly, so it's forwarded via a request header,
  // the standard App Router pattern for this.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", path);

  // Locks resolveOrgId onto the white-label domain's org — it already
  // trusts this cookie ahead of a user's first membership, so no changes
  // are needed there. Applied to every response path below via
  // withDomainOrgCookie().
  function withDomainOrgCookie<T extends NextResponse>(res: T): T {
    if (domainOrgId) res.cookies.set(ADMIN_ORG_COOKIE, domainOrgId);
    return res;
  }

  let response = NextResponse.next({ request: { headers: requestHeaders } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request: { headers: requestHeaders } });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isPublicAdminRoute) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", path + request.nextUrl.search);
    return withDomainOrgCookie(NextResponse.redirect(loginUrl));
  }

  if (user && path === "/admin/login") {
    return withDomainOrgCookie(NextResponse.redirect(new URL("/admin", request.url)));
  }

  return withDomainOrgCookie(response);
}

export const config = {
  matcher: ["/", "/admin/:path*", "/api/admin/:path*"],
};

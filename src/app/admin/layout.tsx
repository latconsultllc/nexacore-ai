import Link from "next/link";
import { cookies, headers } from "next/headers";
import type { ReactNode } from "react";
import { Sparkles, LogOut } from "lucide-react";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { OrgSwitcher } from "@/components/admin/org-switcher";
import { Badge } from "@/components/ui/badge";
import { demoStore } from "@/lib/demo-data/store";
import { ADMIN_ORG_COOKIE } from "@/lib/services/current-org";
import { getBrandForOrg } from "@/lib/config/white-label";
import { ORG_US_ID } from "@/lib/demo-data/seed";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAdminSession } from "@/lib/services/session";
import type { Organization } from "@/lib/types/domain";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const headerStore = await headers();
  if (headerStore.get("x-pathname") === "/admin/login") {
    // The login page is a page.tsx nested under app/admin/, so it inherits
    // this layout — but it's the one admin route that must render with no
    // session and no org chrome at all. proxy.ts forwards the current path
    // via this header specifically so this layout can detect and bypass
    // itself here, the standard App Router pattern for a public page nested
    // under an otherwise-gated layout.
    return <>{children}</>;
  }

  const cookieStore = await cookies();
  const cookieOrg = cookieStore.get(ADMIN_ORG_COOKIE)?.value;

  let organizations: Organization[];
  let footer: ReactNode;

  if (!isSupabaseConfigured()) {
    // No credentials — same fully-open local-dev behavior as before this
    // pass (see proxy.ts and resolveOrgId for the matching fallback).
    organizations = demoStore.organizations;
    footer = <Badge variant="accent">Demo Mode</Badge>;
  } else {
    const session = await getAdminSession();
    if (!session) {
      // Unreachable in normal operation — proxy.ts already redirected to
      // /admin/login — kept as defense in depth.
      organizations = [];
      footer = null;
    } else {
      const orgIds = session.memberships.map((m) => m.organizationId);
      organizations = demoStore.organizations.filter((o) => orgIds.includes(o.id));
      footer = (
        <form action="/admin/logout" method="POST" className="flex items-center justify-between gap-2">
          <span className="truncate text-xs text-muted" title={session.user.email}>
            {session.user.email}
          </span>
          <button
            type="submit"
            className="flex shrink-0 items-center gap-1.5 text-xs text-muted hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </form>
      );
    }

    if (organizations.length === 0) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
          <Sparkles className="h-6 w-6 text-accent" />
          <h1 className="font-display text-xl font-medium tracking-tight">No organizations assigned</h1>
          <p className="max-w-sm text-sm text-muted">
            Your account isn&apos;t linked to a NexaCore workspace yet. Contact your NexaCore
            administrator to get access.
          </p>
          <form action="/admin/logout" method="POST">
            <button type="submit" className="text-sm text-muted underline-offset-4 hover:text-foreground hover:underline">
              Sign out
            </button>
          </form>
        </div>
      );
    }
  }

  const currentOrgId =
    cookieOrg && organizations.some((o) => o.id === cookieOrg) ? cookieOrg : organizations[0]?.id ?? ORG_US_ID;
  const currentOrg = organizations.find((o) => o.id === currentOrgId);
  const brand = getBrandForOrg(currentOrg?.id);

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="hidden w-64 shrink-0 border-r border-border-subtle bg-surface md:flex md:flex-col">
        <Link href="/admin" className="flex items-center gap-2 px-5 py-5">
          <Sparkles className="h-5 w-5 text-accent" />
          <span className="font-display text-lg font-medium">{brand.name}</span>
        </Link>
        <div className="px-3">
          {organizations.length > 1 ? (
            <OrgSwitcher organizations={organizations} currentOrgId={currentOrgId} />
          ) : (
            currentOrg && (
              <div className="px-3 py-2 text-sm font-medium text-foreground">{currentOrg.name}</div>
            )
          )}
          {currentOrg?.isDemo && (
            <div className="mt-2 flex justify-center">
              <Badge variant="accent">Demo Workspace</Badge>
            </div>
          )}
        </div>
        <div className="mt-2 flex-1 overflow-y-auto">
          <AdminSidebar />
        </div>
        <div className="border-t border-border-subtle p-4">{footer}</div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-border-subtle bg-surface md:hidden">
          <div className="flex items-center justify-between px-6 py-3">
            <Link href="/admin" className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-accent" />
              <span className="font-display text-lg font-medium">{brand.name}</span>
            </Link>
            {!isSupabaseConfigured() ? (
              <Badge variant="accent">Demo Mode</Badge>
            ) : (
              currentOrg?.isDemo && <Badge variant="accent">Demo Workspace</Badge>
            )}
          </div>
          <AdminSidebar variant="horizontal" />
        </header>
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}

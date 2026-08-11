"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_SECTIONS } from "@/components/admin/nav-sections";
import { cn } from "@/lib/utils/cn";

// Org selection persists via cookie (see OrgSwitcher), so links here don't
// need to carry ?org= — no useSearchParams, no Suspense boundary required.
export function AdminSidebar({ variant = "vertical" }: { variant?: "vertical" | "horizontal" }) {
  const pathname = usePathname();

  if (variant === "horizontal") {
    return (
      <nav className="flex gap-1 overflow-x-auto px-3 py-2">
        {NAV_SECTIONS.flatMap((section) =>
          section.items.map((item) => ({ ...item, sectionId: section.id }))
        ).map((item) => {
          const linkPath = item.href.split("#")[0];
          const active = pathname === linkPath || pathname.startsWith(`${linkPath}/`);
          const Icon = item.icon;
          return (
            <Link
              key={`${item.sectionId}-${item.href}`}
              href={item.href}
              className={cn(
                "flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-accent-soft text-accent"
                  : "text-muted hover:bg-surface-raised hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="flex flex-col gap-4 p-3">
      {NAV_SECTIONS.map((section) => (
        <div key={section.id} className="flex flex-col gap-1">
          {section.label && (
            <div className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted/70">
              {section.label}
            </div>
          )}
          {section.items.map((item) => {
            const linkPath = item.href.split("#")[0];
            const active = pathname === linkPath || pathname.startsWith(`${linkPath}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-muted hover:bg-surface-raised hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

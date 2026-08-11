"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";
import type { Organization } from "@/lib/types/domain";

// Persists the selected org via a cookie (set by /api/admin/set-org) rather
// than useSearchParams — see docs/build-status.md for why: a client
// component using useSearchParams inside this shared admin layout would
// otherwise need a Suspense boundary that never resolved reliably here.
export function OrgSwitcher({
  organizations,
  currentOrgId,
}: {
  organizations: Organization[];
  currentOrgId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function handleChange(orgId: string) {
    await fetch("/api/admin/set-org", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orgId }),
    });
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-2 rounded-md border border-border-subtle bg-surface-raised px-3 py-2">
      <Building2 className="h-4 w-4 text-muted shrink-0" />
      <select
        className="w-full bg-transparent text-sm text-foreground focus:outline-none disabled:opacity-60"
        value={currentOrgId}
        disabled={pending}
        onChange={(e) => handleChange(e.target.value)}
        aria-label="Switch organization"
      >
        {organizations.map((org) => (
          <option key={org.id} value={org.id} className="bg-surface text-foreground">
            {org.name} ({org.country})
          </option>
        ))}
      </select>
    </div>
  );
}

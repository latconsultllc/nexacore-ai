"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function EstimateActions({ estimateId }: { estimateId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState<"trigger" | "disable" | null>(null);

  async function act(action: "trigger_now" | "disable", key: "trigger" | "disable") {
    setPending(key);
    const res = await fetch(`/api/admin/estimates/${estimateId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setPending(null);
    if (res.ok) router.refresh();
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="secondary" disabled={pending !== null} onClick={() => act("trigger_now", "trigger")}>
        {pending === "trigger" ? "Sending…" : "Send Follow-Up Now"}
      </Button>
      <Button size="sm" variant="ghost" disabled={pending !== null} onClick={() => act("disable", "disable")}>
        {pending === "disable" ? "…" : "Disable"}
      </Button>
    </div>
  );
}

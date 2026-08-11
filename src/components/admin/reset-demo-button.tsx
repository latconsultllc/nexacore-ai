"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCcw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ResetDemoButton() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function handleReset() {
    setResetting(true);
    await fetch("/api/admin/reset-demo", { method: "POST" });
    setResetting(false);
    setConfirming(false);
    router.refresh();
  }

  if (confirming) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted">Reset every lead, call, and appointment back to the seeded demo?</span>
        <Button variant="secondary" size="sm" onClick={() => setConfirming(false)} disabled={resetting}>
          Cancel
        </Button>
        <Button variant="primary" size="sm" onClick={handleReset} disabled={resetting}>
          {resetting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCcw className="h-3.5 w-3.5" />}
          Confirm Reset
        </Button>
      </div>
    );
  }

  return (
    <Button variant="secondary" size="sm" onClick={() => setConfirming(true)}>
      <RefreshCcw className="h-3.5 w-3.5" /> Reset Demo Workspace
    </Button>
  );
}

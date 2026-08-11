"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function WorkflowToggle({ workflowId, enabled }: { workflowId: string; enabled: boolean }) {
  const router = useRouter();
  const [checked, setChecked] = useState(enabled);
  const [pending, setPending] = useState(false);

  async function toggle() {
    const next = !checked;
    setChecked(next);
    setPending(true);
    const res = await fetch(`/api/admin/workflows/${workflowId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: next }),
    });
    setPending(false);
    if (res.ok) router.refresh();
    else setChecked(!next);
  }

  return (
    <button
      onClick={toggle}
      disabled={pending}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
        checked ? "bg-accent" : "bg-surface-raised"
      }`}
      aria-pressed={checked}
      aria-label={checked ? "Disable workflow" : "Enable workflow"}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
          checked ? "translate-x-5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

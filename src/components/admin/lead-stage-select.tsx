"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PIPELINE_STAGES, type PipelineStage } from "@/lib/types/domain";

export function LeadStageSelect({ leadId, currentStage }: { leadId: string; currentStage: PipelineStage }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [stage, setStage] = useState(currentStage);

  async function onChange(next: PipelineStage) {
    setStage(next);
    const res = await fetch(`/api/admin/leads/${leadId}/stage`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: next }),
    });
    if (res.ok) {
      startTransition(() => router.refresh());
    } else {
      setStage(currentStage);
    }
  }

  return (
    <select
      value={stage}
      disabled={pending}
      onChange={(e) => onChange(e.target.value as PipelineStage)}
      className="rounded-md border border-border-subtle bg-surface px-3 py-1.5 text-sm text-foreground disabled:opacity-60"
    >
      {PIPELINE_STAGES.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </select>
  );
}

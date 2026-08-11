"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CHANNELS = [
  { value: "GOOGLE_ADS", label: "Google Ads" },
  { value: "GOOGLE_LSA", label: "Google Local Services Ads" },
  { value: "META_ADS", label: "Meta Ads" },
  { value: "ORGANIC", label: "Organic" },
  { value: "REFERRAL", label: "Referral" },
  { value: "OTHER", label: "Other" },
];

export function NewCampaignForm({ organizationId }: { organizationId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [channel, setChannel] = useState("GOOGLE_ADS");
  const [spend, setSpend] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) {
    return (
      <Button size="sm" onClick={() => setOpen(true)}>
        New Campaign
      </Button>
    );
  }

  async function submit() {
    if (!name.trim()) return;
    setSubmitting(true);
    const res = await fetch("/api/admin/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationId,
        name: name.trim(),
        channel,
        initialSpend: spend ? Number(spend) : undefined,
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      setOpen(false);
      setName("");
      setSpend("");
      router.refresh();
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border-subtle bg-surface p-4">
      <div className="flex flex-col gap-1">
        <Label htmlFor="campaign-name">Campaign name</Label>
        <Input id="campaign-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Charlotte AC Replacement" className="w-56" />
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="campaign-channel">Channel</Label>
        <select
          id="campaign-channel"
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          className="rounded-md border border-border-subtle bg-surface px-3 py-2 text-sm text-foreground"
        >
          {CHANNELS.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="campaign-spend">Initial spend (optional)</Label>
        <Input id="campaign-spend" type="number" min="0" value={spend} onChange={(e) => setSpend(e.target.value)} placeholder="1500" className="w-32" />
      </div>
      <div className="flex gap-2">
        <Button size="sm" onClick={submit} disabled={submitting || !name.trim()}>
          {submitting ? "Creating…" : "Create"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

export function AddSpendForm({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    const value = Number(amount);
    if (!value || value <= 0) return;
    setSubmitting(true);
    const res = await fetch(`/api/admin/campaigns/${campaignId}/spend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: value }),
    });
    setSubmitting(false);
    if (res.ok) {
      setAmount("");
      router.refresh();
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      <Input
        type="number"
        min="0"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="Add spend"
        className="h-8 w-24 text-xs"
      />
      <Button size="sm" variant="secondary" onClick={submit} disabled={submitting}>
        Add
      </Button>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface AudienceLead {
  id: string;
  name: string;
}

// Audience -> Offer -> Message -> Channel -> Schedule -> Follow-up rules,
// per the product spec. Kept to one screen rather than a multi-step wizard
// given this pass's scope. Always creates a "draft" unless the user
// explicitly checks "Launch now" — AI-drafted copy is never auto-launched.
export function ReactivationCampaignForm({
  organizationId,
  audience,
}: {
  organizationId: string;
  audience: AudienceLead[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [offer, setOffer] = useState("");
  const [message, setMessage] = useState(
    "Hi {{firstName}} — it's been a while! We have a seasonal offer we thought you'd want to know about."
  );
  const [channels, setChannels] = useState<string[]>(["sms"]);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>(audience.map((a) => a.id));
  const [submitting, setSubmitting] = useState(false);

  function toggleChannel(channel: string) {
    setChannels((prev) => (prev.includes(channel) ? prev.filter((c) => c !== channel) : [...prev, channel]));
  }

  function toggleLead(id: string) {
    setSelectedLeadIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function submit(launch: boolean) {
    if (!name.trim() || !offer.trim() || !message.trim() || channels.length === 0) return;
    setSubmitting(true);
    const res = await fetch("/api/admin/reactivation-campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organizationId,
        name: name.trim(),
        offer: offer.trim(),
        messageTemplate: message.trim(),
        channels,
        audienceLeadIds: selectedLeadIds,
        launch,
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      setName("");
      setOffer("");
      router.refresh();
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border-subtle bg-surface p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor="reactivation-name">Campaign name</Label>
          <Input id="reactivation-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Spring AC Tune-Up Reactivation" />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="reactivation-offer">Offer</Label>
          <Input id="reactivation-offer" value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="$49 Spring Tune-Up" />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <Label htmlFor="reactivation-message">Message (AI-drafted, edit freely)</Label>
        <Textarea id="reactivation-message" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} />
      </div>

      <div className="flex flex-col gap-2">
        <Label>Channels</Label>
        <div className="flex gap-3">
          {["sms", "email", "ai_call"].map((c) => (
            <label key={c} className="flex items-center gap-1.5 text-sm text-foreground">
              <input type="checkbox" checked={channels.includes(c)} onChange={() => toggleChannel(c)} />
              {c.replace("_", " ")}
            </label>
          ))}
        </div>
      </div>

      {audience.length > 0 && (
        <div className="flex flex-col gap-2">
          <Label>Audience ({selectedLeadIds.length} selected)</Label>
          <div className="flex max-h-40 flex-col gap-1 overflow-y-auto rounded-md border border-border-subtle p-2">
            {audience.map((lead) => (
              <label key={lead.id} className="flex items-center gap-1.5 text-sm text-foreground">
                <input type="checkbox" checked={selectedLeadIds.includes(lead.id)} onChange={() => toggleLead(lead.id)} />
                {lead.name}
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <Button size="sm" variant="secondary" disabled={submitting} onClick={() => submit(false)}>
          Save as Draft
        </Button>
        <Button size="sm" disabled={submitting || selectedLeadIds.length === 0} onClick={() => submit(true)}>
          {submitting ? "Launching…" : `Launch to ${selectedLeadIds.length} Leads`}
        </Button>
      </div>
    </div>
  );
}

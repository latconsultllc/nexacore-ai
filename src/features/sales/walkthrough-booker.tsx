"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

interface Slot {
  startAt: string;
  endAt: string;
  label: string;
}

export function WalkthroughBooker({
  leadId,
  defaultName,
  defaultEmail,
  defaultCompany,
}: {
  leadId?: string;
  defaultName?: string;
  defaultEmail?: string;
  defaultCompany?: string;
}) {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [name, setName] = useState(defaultName ?? "");
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [company, setCompany] = useState(defaultCompany ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState<Slot | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/walkthrough")
      .then((r) => r.json())
      .then((data) => setSlots(data.slots ?? []))
      .catch(() => setError("Couldn't load availability. Please try again."))
      .finally(() => setLoadingSlots(false));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !name || !email) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/walkthrough", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slotIso: selected, name, email, company, leadId }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error ?? "Booking failed");
      setBooked(slots.find((s) => s.startAt === selected) ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (booked) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
          <CheckCircle2 className="h-8 w-8 text-success" />
          <h3 className="text-lg font-semibold text-foreground">You&apos;re booked!</h3>
          <p className="text-sm text-muted">
            NexaCore walkthrough confirmed for {booked.label}. We&apos;ll bring over everything
            you&apos;ve already told us, so you won&apos;t have to repeat yourself.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <Label className="mb-2 block">Choose a time</Label>
            {loadingSlots ? (
              <div className="flex items-center gap-2 text-sm text-muted">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading availability…
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {slots.map((slot) => (
                  <button
                    key={slot.startAt}
                    type="button"
                    onClick={() => setSelected(slot.startAt)}
                    className={`flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-left text-sm transition-colors ${
                      selected === slot.startAt
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border-subtle text-foreground hover:border-accent/50"
                    }`}
                  >
                    <CalendarCheck className="h-4 w-4 shrink-0" />
                    {slot.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="wt-name" className="mb-1.5 block">Name</Label>
              <Input id="wt-name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="wt-email" className="mb-1.5 block">Email</Label>
              <Input id="wt-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
          </div>
          <div>
            <Label htmlFor="wt-company" className="mb-1.5 block">Company (optional)</Label>
            <Input id="wt-company" value={company} onChange={(e) => setCompany(e.target.value)} />
          </div>

          {error && <p className="text-sm text-danger">{error}</p>}

          <Button type="submit" disabled={!selected || !name || !email || submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarCheck className="h-4 w-4" />}
            Confirm Walkthrough
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

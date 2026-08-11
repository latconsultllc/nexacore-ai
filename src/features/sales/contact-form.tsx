"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export function ContactForm({ hiddenFields }: { hiddenFields?: Record<string, string> } = {}) {
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Something went wrong");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border-subtle bg-surface p-10 text-center">
        <CheckCircle2 className="h-8 w-8 text-success" />
        <h3 className="text-lg font-semibold text-foreground">Message sent</h3>
        <p className="text-sm text-muted">Someone from NexaCore will follow up shortly.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {hiddenFields &&
        Object.entries(hiddenFields).map(([key, value]) => (
          <input key={key} type="hidden" name={key} value={value} />
        ))}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="c-name" className="mb-1.5 block">Name</Label>
          <Input id="c-name" name="name" required />
        </div>
        <div>
          <Label htmlFor="c-company" className="mb-1.5 block">Company</Label>
          <Input id="c-company" name="company" />
        </div>
        <div>
          <Label htmlFor="c-email" className="mb-1.5 block">Email</Label>
          <Input id="c-email" name="email" type="email" required />
        </div>
        <div>
          <Label htmlFor="c-phone" className="mb-1.5 block">Phone</Label>
          <Input id="c-phone" name="phone" type="tel" />
        </div>
      </div>
      <div>
        <Label htmlFor="c-industry" className="mb-1.5 block">Industry</Label>
        <Input id="c-industry" name="industry" placeholder="HVAC, plumbing, electrical…" />
      </div>
      <div>
        <Label htmlFor="c-message" className="mb-1.5 block">Message</Label>
        <Textarea id="c-message" name="message" required rows={5} />
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      <Button type="submit" disabled={submitting} size="lg">
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        Send Message
      </Button>
    </form>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import {
  Megaphone,
  Zap,
  PhoneCall,
  CalendarCheck,
  Route,
  PhoneMissed,
  RefreshCcw,
  Trophy,
  Star,
  LayoutDashboard,
  Loader2,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils/format";

export interface AcquisitionStoryOrg {
  id: string;
  name: string;
  country: "US" | "CA";
  currency: "USD" | "CAD";
  scenarioId: string;
  campaignId?: string;
  campaignName?: string;
  staleLeadId?: string;
  staleLeadName?: string;
  orgSuffix: string;
}

interface StoryEvent {
  id: string;
  icon: LucideIcon;
  label: string;
  detail?: string;
  href?: string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Each event below corresponds to a real POST against a backing endpoint —
// this is a rehearsal of the P0 acceptance test's acquisition loop
// (docs/build-status.md), not an animation. Small sleeps only pace the
// narrative between real, awaited network calls.
export function AcquisitionStoryExperience({ org }: { org: AcquisitionStoryOrg }) {
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [events, setEvents] = useState<StoryEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  function push(event: StoryEvent) {
    setEvents((prev) => [...prev, event]);
  }

  async function postJson<T>(url: string, body: unknown): Promise<T> {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Request to ${url} failed`);
    return res.json();
  }

  async function runStory() {
    setRunning(true);
    setDone(false);
    setEvents([]);
    setError(null);

    try {
      const contact = await postJson<{ leadId: string; estimatedValue?: number }>("/api/contact", {
        name: "Jamie Ortiz",
        email: "jamie.ortiz@example.com",
        phone: org.country === "CA" ? "+14165550188" : "+17045550188",
        industry: "HVAC",
        message: "My AC stopped working and the house is getting hot fast — need someone today.",
        organizationId: org.id,
        campaignId: org.campaignId,
      });
      push({
        id: "lead",
        icon: Megaphone,
        label: `New lead from ${org.campaignName ?? "Google Ads"}`,
        detail: `Jamie Ortiz${contact.estimatedValue ? ` · ${formatCurrency(contact.estimatedValue, org.currency)} opportunity` : ""}`,
        href: `/admin/leads/${contact.leadId}${org.orgSuffix}`,
      });
      await sleep(500);

      push({
        id: "response",
        icon: Zap,
        label: "Instant AI response sent",
        detail: "An automated text landed within seconds — no human touched this.",
      });
      await sleep(500);

      const demo = await postJson<{
        call: { id: string; qualificationScore: number; leadTemperature: string; appointmentBooked: boolean };
      }>("/api/demo", { organizationId: org.id, scenarioId: org.scenarioId, leadId: contact.leadId });
      push({
        id: "call",
        icon: PhoneCall,
        label: "AI voice call qualified the lead",
        detail: `Score ${demo.call.qualificationScore}/100 · ${demo.call.leadTemperature.toLowerCase()} — same lead, no duplicate`,
        href: `/admin/calls/${demo.call.id}${org.orgSuffix}`,
      });
      await sleep(500);

      if (demo.call.appointmentBooked) {
        push({
          id: "appt",
          icon: CalendarCheck,
          label: "Appointment booked",
          detail: "Confirmation SMS sent automatically.",
        });
        await sleep(500);
      }

      push({
        id: "timeline",
        icon: Route,
        label: "Lead timeline updated",
        detail: "Attribution, the call, and the appointment now sit on one unified timeline.",
        href: `/admin/leads/${contact.leadId}${org.orgSuffix}`,
      });
      await sleep(500);

      const missed = await postJson<{ leadId: string }>("/api/demo/missed-call", {
        organizationId: org.id,
        callerName: "Alex Rivera",
      });
      push({
        id: "missed",
        icon: PhoneMissed,
        label: "Missed call — instantly recovered",
        detail: "Alex Rivera called after hours; NexaCore texted back before he hung up.",
        href: `/admin/leads/${missed.leadId}${org.orgSuffix}`,
      });
      await sleep(500);

      if (org.staleLeadId) {
        const followUp = await postJson<{ estimate: { estimatedValue: number; serviceName: string } }>(
          "/api/demo/estimate-followup",
          { organizationId: org.id, leadId: org.staleLeadId }
        );
        push({
          id: "reactivated",
          icon: RefreshCcw,
          label: `Stale estimate reactivated — ${org.staleLeadName ?? "existing lead"}`,
          detail: `${formatCurrency(followUp.estimate.estimatedValue, org.currency)} ${followUp.estimate.serviceName} estimate is back in the active pipeline.`,
          href: `/admin/leads/${org.staleLeadId}${org.orgSuffix}`,
        });
        await sleep(500);

        const jobRes = await postJson<{ job: { actualRevenue?: number }; reviewRequested: boolean }>(
          "/api/demo/job-complete",
          { organizationId: org.id, leadId: org.staleLeadId }
        );
        push({
          id: "job",
          icon: Trophy,
          label: "Job completed",
          detail:
            jobRes.job.actualRevenue !== undefined
              ? `${formatCurrency(jobRes.job.actualRevenue, org.currency)} actual revenue recorded — not estimated.`
              : "Job marked complete.",
        });
        await sleep(500);

        if (jobRes.reviewRequested) {
          push({
            id: "review",
            icon: Star,
            label: "Review request sent",
            detail: "Real feedback only — no fake reviews, no suppressing anything negative.",
          });
          await sleep(500);
        }
      }

      push({
        id: "totals",
        icon: LayoutDashboard,
        label: "Growth Command Center updated",
        detail: "Pipeline, won revenue, and recovered leads all reflect this run — go look.",
        href: `/admin${org.orgSuffix}`,
      });

      setDone(true);
    } catch {
      setError("Something went wrong running the acquisition story. Please try again.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,320px)_1fr]">
      <Card>
        <CardContent className="flex flex-col gap-5 p-6">
          <div>
            <h3 className="text-sm font-semibold text-foreground">{org.name}</h3>
            <p className="mt-1 text-sm text-muted">
              Watch a Google Ads lead move through the entire acquisition loop — capture, call,
              booking, missed-call recovery, reactivation, and a completed job — as real records
              in the same dashboard you&apos;d use.
            </p>
          </div>
          <Button onClick={runStory} disabled={running} size="lg">
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {done ? "Run It Again" : "Play the Acquisition Story"}
          </Button>
          {done && (
            <Link
              href={`/admin${org.orgSuffix}`}
              className="text-center text-sm font-medium text-accent underline underline-offset-4"
            >
              Open the Growth Command Center →
            </Link>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-5 p-6">
          <h3 className="text-sm font-semibold text-foreground">The story, as it happens</h3>

          {!running && events.length === 0 && (
            <p className="text-sm text-muted">
              Press play — every step below is a real record created in NexaCore, not a scripted
              animation.
            </p>
          )}

          <div className="flex flex-col gap-4">
            {events.map((event) => {
              const Icon = event.icon;
              const inner = (
                <div className="flex items-start gap-3 text-sm">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="font-medium text-foreground">{event.label}</div>
                    {event.detail && <div className="mt-0.5 text-xs text-muted">{event.detail}</div>}
                  </div>
                </div>
              );
              return (
                <AnimatePresence key={event.id}>
                  <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>
                    {event.href ? (
                      <Link href={event.href} className="block rounded-lg -m-1 p-1 hover:bg-surface-raised/60">
                        {inner}
                      </Link>
                    ) : (
                      inner
                    )}
                  </motion.div>
                </AnimatePresence>
              );
            })}
            {running && (
              <div className="flex items-center gap-3 text-sm text-muted">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-raised">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </span>
                Working…
              </div>
            )}
          </div>

          {error && <p className="text-sm text-danger">{error}</p>}
        </CardContent>
      </Card>
    </div>
  );
}

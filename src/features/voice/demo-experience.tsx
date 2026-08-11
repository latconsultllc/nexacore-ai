"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  PhoneCall,
  Search,
  MapPin,
  UserPlus,
  CalendarClock,
  CalendarCheck,
  MessageSquareText,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface OrgOption {
  id: string;
  name: string;
  industry: string;
  country: "US" | "CA";
  demoPhone?: string;
}

interface ScenarioOption {
  id: string;
  label: string;
}

interface DemoCall {
  callerName?: string;
  urgencyLevel: string;
  appointmentBooked: boolean;
  disposition: string;
  transcript: { speaker: string; text: string }[];
  analysis?: {
    summary: string;
    requestedService: string;
    nextAction: string;
  };
}

const EVENT_STEPS = [
  { key: "connected", label: "Call connected", icon: PhoneCall },
  { key: "intent", label: "Intent detected", icon: Search },
  { key: "area", label: "Service area verified", icon: MapPin },
  { key: "lead", label: "Lead created", icon: UserPlus },
  { key: "availability", label: "Appointment options requested", icon: CalendarClock },
  { key: "booked", label: "Appointment booked", icon: CalendarCheck },
  { key: "sms", label: "SMS sent", icon: MessageSquareText },
];

export function DemoExperience({
  organizations,
  scenariosByOrg,
}: {
  organizations: OrgOption[];
  scenariosByOrg: Record<string, ScenarioOption[]>;
}) {
  const [orgId, setOrgId] = useState(organizations[0]?.id);
  const [scenarioId, setScenarioId] = useState(scenariosByOrg[organizations[0]?.id]?.[0]?.id);
  const [running, setRunning] = useState(false);
  const [visibleSteps, setVisibleSteps] = useState(0);
  const [call, setCall] = useState<DemoCall | null>(null);
  const [error, setError] = useState<string | null>(null);

  const org = organizations.find((o) => o.id === orgId);
  const scenarios = scenariosByOrg[orgId] ?? [];

  async function runScenario() {
    if (!orgId || !scenarioId) return;
    setRunning(true);
    setCall(null);
    setError(null);
    setVisibleSteps(0);

    const stepTimer = setInterval(() => {
      setVisibleSteps((v) => Math.min(v + 1, EVENT_STEPS.length - 1));
    }, 450);

    try {
      const res = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId: orgId, scenarioId }),
      });
      if (!res.ok) throw new Error("Demo request failed");
      const data = await res.json();
      await new Promise((r) => setTimeout(r, EVENT_STEPS.length * 450));
      setCall(data.call);
      setVisibleSteps(EVENT_STEPS.length);
    } catch {
      setError("Something went wrong running the demo scenario. Please try again.");
    } finally {
      clearInterval(stepTimer);
      setRunning(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <Card>
        <CardContent className="flex flex-col gap-6 p-6">
          <div>
            <label className="text-sm font-medium text-foreground">Industry</label>
            <div className="mt-2 flex gap-2">
              {organizations.map((o) => (
                <button
                  key={o.id}
                  onClick={() => {
                    setOrgId(o.id);
                    setScenarioId(scenariosByOrg[o.id]?.[0]?.id);
                    setCall(null);
                  }}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                    orgId === o.id ? "bg-accent text-accent-foreground" : "bg-surface-raised text-muted"
                  }`}
                >
                  {o.industry}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Scenario</label>
            <div className="mt-2 flex flex-col gap-2">
              {scenarios.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setScenarioId(s.id)}
                  className={`rounded-lg border px-4 py-2.5 text-left text-sm transition-colors ${
                    scenarioId === s.id
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border-subtle text-foreground hover:border-accent/50"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-border-subtle pt-5">
            {org?.demoPhone && (
              <a
                href={`tel:${org.demoPhone}`}
                className="flex items-center justify-between rounded-lg border border-border-subtle bg-surface-raised px-4 py-3 text-sm font-medium text-foreground hover:border-accent"
              >
                <span className="flex items-center gap-2">
                  <PhoneCall className="h-4 w-4 text-accent" /> Call the demo line
                </span>
                <span className="text-muted">{org.demoPhone}</span>
              </a>
            )}
            <Button onClick={runScenario} disabled={running} size="lg">
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <PhoneCall className="h-4 w-4" />}
              Run This Scenario Live
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-5 p-6">
          <h3 className="text-sm font-semibold text-foreground">Watch NexaCore work</h3>

          {!running && !call && (
            <p className="text-sm text-muted">
              Choose a scenario and run it — you&apos;ll see the call move through detection,
              qualification, and booking in real time, exactly like a real customer call.
            </p>
          )}

          {(running || call) && (
            <div className="flex flex-col gap-3">
              {EVENT_STEPS.map((step, i) => {
                const active = i <= visibleSteps;
                const Icon = step.icon;
                return (
                  <AnimatePresence key={step.key}>
                    {active && (
                      <motion.div
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-3 text-sm"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-foreground">{step.label}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                );
              })}
            </div>
          )}

          {call && (
            <div className="flex flex-col gap-4 border-t border-border-subtle pt-4">
              <p className="text-sm text-foreground">{call.analysis?.summary}</p>
              <div className="flex flex-col gap-2 rounded-lg bg-surface-raised p-4">
                {call.transcript.map((turn, i) => (
                  <p key={i} className="text-xs">
                    <span className="font-semibold text-muted">
                      {turn.speaker === "caller" ? "Caller: " : "AI: "}
                    </span>
                    <span className="text-foreground">{turn.text}</span>
                  </p>
                ))}
              </div>
              <p className="text-xs text-muted">
                This call, lead, and appointment now appear in the NexaCore dashboard — exactly
                as they would for a real customer.
              </p>
            </div>
          )}

          {error && <p className="text-sm text-danger">{error}</p>}
        </CardContent>
      </Card>
    </div>
  );
}

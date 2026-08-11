import { FileText, MessageSquareText, RefreshCcw } from "lucide-react";

const CADENCE = [
  { day: "Day 1", detail: "Estimate sent — first automatic check-in" },
  { day: "Day 3", detail: "Follow-up text if there's been no response" },
  { day: "Day 7", detail: "Second check-in, offer to answer questions" },
  { day: "Day 14", detail: "Final follow-up before the estimate goes stale" },
];

export function AutomatedFollowupSection() {
  return (
    <section className="border-b border-border-subtle py-24">
      <div className="container-nexa grid grid-cols-1 gap-14 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            Estimates don&apos;t die in an inbox anymore.
          </h2>
          <p className="mt-4 text-muted">
            Every estimate gets a follow-up cadence automatically — no spreadsheet, no sticky
            note, no relying on someone remembering to check back in. You can change the cadence
            or turn it off per lead any time.
          </p>
          <div className="mt-8 flex flex-col gap-3">
            <div className="flex items-center gap-3 text-sm text-foreground">
              <FileText className="h-4 w-4 text-accent" /> Estimate sent — cadence starts automatically
            </div>
            <div className="flex items-center gap-3 text-sm text-foreground">
              <MessageSquareText className="h-4 w-4 text-accent" /> Personalized SMS follow-up, not a form letter
            </div>
            <div className="flex items-center gap-3 text-sm text-foreground">
              <RefreshCcw className="h-4 w-4 text-accent" /> Capped and cooldown-protected — never spammy
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-border-subtle bg-surface p-6">
          <div className="flex flex-col gap-5">
            {CADENCE.map((step, i) => (
              <div key={step.day} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
                    {i + 1}
                  </span>
                  {i < CADENCE.length - 1 && <div className="mt-1 h-full w-px flex-1 bg-border-subtle" />}
                </div>
                <div className="pb-5">
                  <p className="text-sm font-semibold text-foreground">{step.day}</p>
                  <p className="mt-0.5 text-xs text-muted">{step.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

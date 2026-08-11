const STAGES = [
  { label: "New", count: 6 },
  { label: "Qualified", count: 4 },
  { label: "Appointment Booked", count: 3 },
  { label: "Estimate Sent", count: 2 },
  { label: "Won", count: 5 },
];

export function PipelineCrmSection() {
  return (
    <section className="border-b border-border-subtle py-24">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            Every lead, in one pipeline — not scattered across a phone, an inbox, and a
            spreadsheet.
          </h2>
          <p className="mt-4 text-muted">
            NexaCore is the CRM, so nothing needs to be copied between systems. Every lead&apos;s
            source, value, score, and next action lives on one card, moving through the pipeline
            as it happens.
          </p>
        </div>

        <div className="mt-14 overflow-x-auto">
          <div className="flex min-w-[720px] gap-4">
            {STAGES.map((stage) => (
              <div key={stage.label} className="flex-1 rounded-lg border border-border-subtle bg-surface p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted">{stage.label}</span>
                  <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">
                    {stage.count}
                  </span>
                </div>
                <div className="mt-4 flex flex-col gap-2">
                  {Array.from({ length: Math.min(stage.count, 3) }).map((_, i) => (
                    <div key={i} className="h-10 rounded-md border border-border-subtle bg-background" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

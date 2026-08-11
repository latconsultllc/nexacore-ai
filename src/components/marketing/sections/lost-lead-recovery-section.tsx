import { PhoneMissed, MessageSquareText, ArrowRight } from "lucide-react";

export function LostLeadRecoverySection() {
  return (
    <section className="border-b border-border-subtle bg-surface py-24">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            A missed call doesn&apos;t have to mean a lost customer.
          </h2>
          <p className="mt-4 text-muted">
            Home-service businesses miss a huge share of their calls — nights, weekends,
            job-sites, back-to-back appointments. NexaCore turns every missed call into an
            immediate text conversation, instead of a lead that quietly calls the next business
            on the list.
          </p>
        </div>

        <div className="mt-14 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
          <div className="flex-1 rounded-lg border border-border-subtle bg-background p-6">
            <PhoneMissed className="h-5 w-5 text-hot" />
            <p className="mt-3 text-sm font-semibold text-foreground">Call goes unanswered</p>
            <p className="mt-1 text-xs text-muted">After-hours, job-site, or just a busy moment</p>
          </div>
          <ArrowRight className="mx-auto h-5 w-5 shrink-0 rotate-90 text-muted sm:rotate-0" />
          <div className="flex-1 rounded-lg border border-border-subtle bg-background p-6">
            <MessageSquareText className="h-5 w-5 text-accent" />
            <p className="mt-3 text-sm font-semibold text-foreground">NexaCore texts back instantly</p>
            <p className="mt-1 text-xs text-muted">Before the caller has hung up long enough to call a competitor</p>
          </div>
          <ArrowRight className="mx-auto h-5 w-5 shrink-0 rotate-90 text-muted sm:rotate-0" />
          <div className="flex-1 rounded-lg border border-border-subtle bg-background p-6">
            <p className="text-sm font-semibold text-foreground">Recovered, not lost</p>
            <p className="mt-1 text-xs text-muted">Shows up on your dashboard as a recovered lead, tracked end to end</p>
          </div>
        </div>
      </div>
    </section>
  );
}

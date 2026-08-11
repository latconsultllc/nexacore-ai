import { Megaphone, Target, TrendingUp } from "lucide-react";

const METRICS = [
  { icon: Megaphone, label: "Cost Per Lead", desc: "Every lead traced back to the campaign, ad, or referral that brought it in." },
  { icon: Target, label: "Cost Per Appointment", desc: "See which channels actually turn into booked jobs, not just clicks." },
  { icon: TrendingUp, label: "Return on Ad Spend", desc: "Won revenue mapped back to marketing spend — no more guessing what's working." },
];

export function AttributionRoiSection() {
  return (
    <section className="border-b border-border-subtle py-24">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            Know exactly which marketing dollar turned into a booked job.
          </h2>
          <p className="mt-4 text-muted">
            Google Ads, Meta, referrals, your website, walk-ins — every lead carries its source
            all the way to a won job, so you can see what&apos;s actually paying off instead of
            trusting a platform&apos;s own dashboard.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {METRICS.map((m) => (
            <div key={m.label} className="rounded-lg border border-border-subtle bg-surface p-6">
              <m.icon className="h-5 w-5 text-accent" />
              <h3 className="mt-4 text-sm font-semibold text-foreground">{m.label}</h3>
              <p className="mt-2 text-sm text-muted">{m.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

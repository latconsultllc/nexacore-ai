import { Star, RefreshCcw } from "lucide-react";

export function ReviewsReactivationSection() {
  return (
    <section className="border-b border-border-subtle bg-surface py-24">
      <div className="container-nexa grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="rounded-lg border border-border-subtle bg-background p-8">
          <Star className="h-5 w-5 text-accent" />
          <h3 className="mt-4 font-display text-2xl font-medium tracking-tight">
            More real reviews, automatically.
          </h3>
          <p className="mt-3 text-sm text-muted">
            Every completed job triggers a review request. No fake reviews, no gating who gets
            asked based on predicted sentiment, no suppressing negative feedback — just a real,
            automatic ask at the moment a customer is happiest.
          </p>
        </div>
        <div className="rounded-lg border border-border-subtle bg-background p-8">
          <RefreshCcw className="h-5 w-5 text-accent" />
          <h3 className="mt-4 font-display text-2xl font-medium tracking-tight">
            Your old customer list is a revenue source, not a dead file.
          </h3>
          <p className="mt-3 text-sm text-muted">
            Build a reactivation campaign in minutes — pick the audience, the offer, the message,
            and the channel. NexaCore drafts it; you approve and launch it. Nothing goes out
            without a human saying yes.
          </p>
        </div>
      </div>
    </section>
  );
}

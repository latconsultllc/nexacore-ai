import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms governing use of the NexaCore AI platform.",
};

export default function TermsPage() {
  return (
    <div className="py-20">
      <div className="container-nexa max-w-2xl">
        <h1 className="font-display text-4xl font-medium tracking-tight">Terms of Service</h1>
        <div className="mt-8 flex flex-col gap-6 text-sm text-muted">
          <p>
            This is a demo build of NexaCore AI. A production deployment publishes full terms
            covering acceptable use, service availability, billing, data ownership, and liability
            for AI-driven customer interactions.
          </p>
          <p>
            NexaCore is a customer-communication tool, not a substitute for emergency services.
            Organizations using NexaCore are responsible for configuring emergency and safety
            protocols appropriate to their business and jurisdiction.
          </p>
        </div>
      </div>
    </div>
  );
}

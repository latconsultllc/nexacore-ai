import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How NexaCore AI collects, uses, and protects data.",
};

export default function PrivacyPage() {
  return (
    <div className="py-20">
      <div className="container-nexa max-w-2xl">
        <h1 className="font-display text-4xl font-medium tracking-tight">Privacy Policy</h1>
        <div className="mt-8 flex flex-col gap-6 text-sm text-muted">
          <p>
            This is a demo build of NexaCore AI. In a production deployment, this page documents
            what data is collected through phone calls, website conversations, and forms; how
            call recordings and transcripts are stored and used; how long data is retained; and
            how customers can request access to or deletion of their data.
          </p>
          <p>
            Recording, transcription, AI disclosure, and consent requirements vary by
            jurisdiction. Organizations using NexaCore are responsible for configuring
            disclosure and consent settings to meet the requirements of the states, provinces,
            and territories where they operate.
          </p>
          <p>
            NexaCore does not sell personal data to third parties, and access to customer data is
            restricted to the organization that owns it via row-level security.
          </p>
        </div>
      </div>
    </div>
  );
}

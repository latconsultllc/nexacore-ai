import type { Metadata } from "next";
import { ContactForm } from "@/features/sales/contact-form";

export const metadata: Metadata = {
  title: "Contact NexaCore AI",
  description: "Get in touch with the NexaCore team — no AI required.",
};

export default function ContactPage() {
  return (
    <div className="py-20">
      <div className="container-nexa max-w-xl">
        <h1 className="font-display text-4xl font-medium tracking-tight">Talk to a person</h1>
        <p className="mt-4 text-muted">
          Prefer email or a form over chat? Tell us about your business and we&apos;ll follow up
          directly — no AI required.
        </p>
        <div className="mt-10">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}

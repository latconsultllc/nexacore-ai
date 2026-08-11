"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const FAQS = [
  {
    q: "Will callers know they're talking to an AI?",
    a: "Yes. NexaCore is built to be transparent — if asked, it always identifies itself as the company's virtual receptionist rather than pretending to be a person.",
  },
  {
    q: "What happens if the AI can't help?",
    a: "Calls can transfer to a live person based on your routing rules, or NexaCore takes a message and creates a callback request so your team follows up quickly.",
  },
  {
    q: "Does this work for multiple locations?",
    a: "Yes. NexaCore's architecture is organization- and location-aware, with separate phone numbers, hours, service areas, and routing rules per location.",
  },
  {
    q: "Can it actually book appointments?",
    a: "Yes — availability and booking run against your real calendar. NexaCore never invents availability or confirms a booking that hasn't actually been made.",
  },
  {
    q: "Do you support businesses in Canada?",
    a: "Yes. NexaCore supports US and Canadian phone numbers, provinces and states, CAD and USD, and local time zones out of the box.",
  },
];

export function FaqSection() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="border-b border-border-subtle py-24">
      <div className="container-nexa max-w-3xl">
        <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
          Frequently asked questions
        </h2>
        <div className="mt-10 flex flex-col divide-y divide-border-subtle border-t border-border-subtle">
          {FAQS.map((faq, i) => (
            <div key={faq.q}>
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="flex w-full items-center justify-between gap-4 py-5 text-left"
              >
                <span className="text-sm font-medium text-foreground sm:text-base">{faq.q}</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-muted transition-transform",
                    open === i && "rotate-180"
                  )}
                />
              </button>
              {open === i && <p className="pb-5 text-sm text-muted">{faq.a}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

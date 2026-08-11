"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Play, MessageCircleMore, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Hero({ demoPhone }: { demoPhone?: string }) {
  return (
    <section className="relative overflow-hidden border-b border-border-subtle">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-[-10%] h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-accent/15 blur-[120px]" />
      </div>

      <div className="container-nexa relative flex min-h-[88vh] flex-col items-center justify-center py-24 text-center">
        <motion.span
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface-raised px-4 py-1.5 text-xs font-medium text-muted"
        >
          The Client Acquisition OS for home-service businesses
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="max-w-4xl font-display text-4xl font-medium leading-[1.08] tracking-tight sm:text-5xl md:text-6xl"
        >
          Turn More Local Leads Into Booked Jobs.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-6 max-w-2xl text-balance text-lg text-muted"
        >
          NexaCore captures, qualifies, and follows up with every lead across phone, web, and
          SMS — 24/7 — then turns them into booked appointments and tracked revenue. The AI Voice
          Receptionist is the flagship feature. The pipeline behind it is the whole point.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25 }}
          className="mt-10 flex flex-col items-center gap-3 sm:flex-row"
        >
          <Button asChild size="lg">
            <Link href="/demo">
              <Play className="h-4 w-4" /> See NexaCore in Action
            </Link>
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => document.getElementById("nexa-concierge-trigger")?.click()}
          >
            <MessageCircleMore className="h-4 w-4" /> Talk to NexaCore AI
          </Button>
        </motion.div>

        {demoPhone && (
          <motion.a
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            href={`tel:${demoPhone}`}
            className="mt-6 flex items-center gap-1.5 text-sm text-muted underline-offset-4 hover:text-foreground hover:underline"
          >
            <PhoneCall className="h-3.5 w-3.5" /> or call the AI Receptionist right now
          </motion.a>
        )}
      </div>
    </section>
  );
}

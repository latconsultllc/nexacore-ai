import Link from "next/link";
import { PhoneCall, CalendarClock, CheckCircle2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContactForm } from "@/features/sales/contact-form";
import type { LandingPage } from "@/lib/types/growth";

// Single shared template for every campaign landing page, parameterized by
// content — not a page builder, just one well-designed layout every /lp/*
// page reuses. Sections: Hero, Offer, Benefits, Trust, Service Area, FAQ,
// Lead Form, phone/booking CTAs. Reuses the same visual language as the
// marketing homepage rather than inventing new styling.
export function LandingPageTemplate({
  page,
  organizationId,
}: {
  page: LandingPage;
  organizationId: string;
}) {
  return (
    <div className="flex flex-col">
      <section className="relative overflow-hidden border-b border-border-subtle">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-[-10%] h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-accent/15 blur-[120px]" />
        </div>
        <div className="container-nexa relative flex flex-col items-center py-20 text-center">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface-raised px-4 py-1.5 text-xs font-medium text-muted">
            {page.city} · {page.offer}
          </span>
          <h1 className="max-w-3xl font-display text-4xl font-medium leading-[1.1] tracking-tight sm:text-5xl">
            {page.heroHeadline}
          </h1>
          <p className="mt-6 max-w-2xl text-balance text-lg text-muted">{page.heroSubhead}</p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            {page.phoneCtaNumber && (
              <Button asChild size="lg">
                <a href={`tel:${page.phoneCtaNumber}`}>
                  <PhoneCall className="h-4 w-4" /> Call {page.phoneCtaNumber}
                </a>
              </Button>
            )}
            {page.bookingCtaEnabled && (
              <Button asChild variant="secondary" size="lg">
                <Link href="#book">
                  <CalendarClock className="h-4 w-4" /> Get Your Free Quote
                </Link>
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="border-b border-border-subtle py-16">
        <div className="container-nexa grid grid-cols-1 gap-8 md:grid-cols-3">
          {page.benefits.map((benefit) => (
            <div key={benefit} className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <p className="text-sm text-foreground">{benefit}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-b border-border-subtle bg-surface py-16">
        <div className="container-nexa">
          <h2 className="text-center font-display text-2xl font-medium tracking-tight">Why {page.city} homeowners trust us</h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {page.trustPoints.map((point) => (
              <div key={point} className="flex items-center gap-2 rounded-lg border border-border-subtle bg-background px-4 py-3">
                <ShieldCheck className="h-4 w-4 shrink-0 text-success" />
                <span className="text-sm text-foreground">{point}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-border-subtle py-16">
        <div className="container-nexa">
          <h2 className="text-center font-display text-2xl font-medium tracking-tight">Service Area</h2>
          <p className="mt-4 text-center text-sm text-muted">Proudly serving:</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {page.serviceAreaCities.map((city) => (
              <span key={city} className="rounded-full border border-border-subtle bg-surface-raised px-3 py-1.5 text-xs text-muted">
                {city}
              </span>
            ))}
          </div>
        </div>
      </section>

      {page.faqs.length > 0 && (
        <section className="border-b border-border-subtle py-16">
          <div className="container-nexa max-w-2xl">
            <h2 className="text-center font-display text-2xl font-medium tracking-tight">Frequently Asked Questions</h2>
            <div className="mt-8 flex flex-col gap-4">
              {page.faqs.map((faq) => (
                <div key={faq.question} className="rounded-lg border border-border-subtle bg-surface p-5">
                  <div className="font-medium text-foreground">{faq.question}</div>
                  <p className="mt-1.5 text-sm text-muted">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section id="book" className="py-16">
        <div className="container-nexa max-w-xl">
          <h2 className="text-center font-display text-2xl font-medium tracking-tight">Get Your Free Quote</h2>
          <p className="mt-2 text-center text-sm text-muted">
            Tell us what&apos;s going on and we&apos;ll follow up right away — no obligation.
          </p>
          <div className="mt-8">
            <ContactForm
              hiddenFields={{
                organizationId,
                campaignId: page.campaignId ?? "",
                landingPageId: page.id,
              }}
            />
          </div>
        </div>
      </section>
    </div>
  );
}

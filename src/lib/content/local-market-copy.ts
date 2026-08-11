// Hand-authored copy for local-SEO pages (`/[service]/[city]`), keyed by
// "${serviceSlug}/${citySlug}". This is the deliberate anti-doorway-page
// mechanism the product spec requires: the [service]/[city] route ONLY
// renders an entry that exists in this map (see the route's notFound()
// otherwise) — there is no generator producing hundreds of thin pages from
// every service x city combination in service_areas.
export interface LocalMarketCopy {
  serviceName: string;
  city: string;
  region: string;
  organizationId: string;
  headline: string;
  intro: string;
  bullets: string[];
}

export const LOCAL_MARKET_COPY: Record<string, LocalMarketCopy> = {
  "ac-repair/charlotte": {
    serviceName: "AC Repair",
    city: "Charlotte",
    region: "North Carolina",
    organizationId: "9f14b1c8-0000-4000-8000-000000000001",
    headline: "AC Repair in Charlotte, NC",
    intro:
      "When Charlotte summers push into the high 90s, a broken AC isn't just uncomfortable — it's urgent. NexaCore Heating & Air answers every call, day or night, and gets a technician on the way fast.",
    bullets: [
      "Same-day repair appointments across Charlotte and Matthews",
      "Upfront pricing before any work begins",
      "24/7 emergency dispatch for no-cool situations",
    ],
  },
  "drain-cleaning/toronto": {
    serviceName: "Drain Cleaning",
    city: "Toronto",
    region: "Ontario",
    organizationId: "9f14b1c8-0000-4000-8000-000000000002",
    headline: "Drain Cleaning in Toronto, ON",
    intro:
      "A slow or blocked drain rarely fixes itself. NexaCore Plumbing Canada offers same-day drain clearing across Toronto, with flat-rate pricing and no surprise fees.",
    bullets: [
      "Kitchen, bathroom, and main-line clearing",
      "Camera inspection available on request",
      "Flat-rate pricing, quoted before work starts",
    ],
  },
};

export function getLocalMarketCopy(serviceSlug: string, citySlug: string): LocalMarketCopy | undefined {
  return LOCAL_MARKET_COPY[`${serviceSlug}/${citySlug}`];
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getLocalMarketCopy } from "@/lib/content/local-market-copy";

export async function generateMetadata({ params }: PageProps<"/[service]/[city]">): Promise<Metadata> {
  const { service, city } = await params;
  const copy = getLocalMarketCopy(service, city);
  if (!copy) return { title: "NexaCore AI" };
  return { title: copy.headline, description: copy.intro };
}

// Only entries present in LOCAL_MARKET_COPY render — everything else 404s.
// This is intentional: it's the mechanism that prevents auto-generating a
// doorway page for every service x city combination in service_areas.
export default async function LocalMarketPage({ params }: PageProps<"/[service]/[city]">) {
  const { service, city } = await params;
  const copy = getLocalMarketCopy(service, city);
  if (!copy) notFound();

  return (
    <div className="py-20">
      <div className="container-nexa max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface-raised px-4 py-1.5 text-xs font-medium text-muted">
          {copy.city}, {copy.region}
        </span>
        <h1 className="mt-6 font-display text-4xl font-medium tracking-tight sm:text-5xl">{copy.headline}</h1>
        <p className="mt-6 text-lg text-muted">{copy.intro}</p>
        <ul className="mt-8 flex flex-col gap-3">
          {copy.bullets.map((bullet) => (
            <li key={bullet} className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <span className="text-sm text-foreground">{bullet}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

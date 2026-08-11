import Link from "next/link";
import { Flame, Droplets, Zap, Home } from "lucide-react";

const INDUSTRIES = [
  { icon: Flame, name: "HVAC", href: "/industries/hvac" },
  { icon: Droplets, name: "Plumbing", href: "/demo" },
  { icon: Zap, name: "Electrical", href: "/demo" },
  { icon: Home, name: "Roofing", href: "/demo" },
];

export function IndustriesSection() {
  return (
    <section className="border-b border-border-subtle py-24">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            Built for the trades that live on the phone.
          </h2>
          <p className="mt-4 text-muted">
            HVAC, plumbing, electrical, roofing, garage door, restoration, landscaping, pest
            control, cleaning, general contracting, appliance repair, pool services, locksmiths,
            and handyman companies.
          </p>
        </div>
        <div className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {INDUSTRIES.map((ind) => (
            <Link
              key={ind.name}
              href={ind.href}
              className="group flex flex-col items-center gap-3 rounded-lg border border-border-subtle bg-surface p-8 text-center transition-colors hover:border-accent"
            >
              <ind.icon className="h-6 w-6 text-accent" />
              <span className="text-sm font-medium text-foreground group-hover:text-accent">
                {ind.name}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

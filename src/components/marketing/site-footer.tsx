import Link from "next/link";
import { Sparkles } from "lucide-react";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/ai-receptionist", label: "AI Receptionist" },
      { href: "/how-it-works", label: "How It Works" },
      { href: "/integrations", label: "Integrations" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Industries",
    links: [
      { href: "/industries/hvac", label: "HVAC" },
      { href: "/demo", label: "Plumbing" },
      { href: "/demo", label: "Electrical" },
      { href: "/demo", label: "Roofing" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/contact", label: "Contact" },
      { href: "/demo", label: "Book a Walkthrough" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border-subtle bg-surface">
      <div className="container-nexa grid grid-cols-2 gap-10 py-14 sm:grid-cols-4">
        <div className="col-span-2 sm:col-span-1">
          <Link href="/" className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" />
            <span className="font-display text-lg font-medium">NexaCore AI</span>
          </Link>
          <p className="mt-3 max-w-xs text-sm text-muted">
            AI customer communication for home-service businesses across the US and Canada.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="text-sm font-medium text-foreground">{col.title}</h4>
            <ul className="mt-3 flex flex-col gap-2">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-sm text-muted hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border-subtle/60 py-6">
        <div className="container-nexa flex flex-col items-center justify-between gap-2 text-xs text-muted sm:flex-row">
          <span>© {new Date().getFullYear()} NexaCore AI. All rights reserved.</span>
          <span>Serving home-service businesses across the United States and Canada.</span>
        </div>
      </div>
    </footer>
  );
}

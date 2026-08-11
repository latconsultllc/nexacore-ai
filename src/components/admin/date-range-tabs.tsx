"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils/cn";

const RANGES = [
  { value: "1", label: "Today" },
  { value: "7", label: "7 Days" },
  { value: "30", label: "30 Days" },
];

export function DateRangeTabs({ current }: { current: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function handleSelect(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("range", value);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="inline-flex h-10 items-center gap-1 rounded-full bg-surface-raised p-1">
      {RANGES.map((r) => (
        <button
          key={r.value}
          onClick={() => handleSelect(r.value)}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
            current === r.value
              ? "bg-accent text-accent-foreground"
              : "text-muted hover:text-foreground"
          )}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}

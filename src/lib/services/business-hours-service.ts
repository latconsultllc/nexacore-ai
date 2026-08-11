import { STANDARD_HOURS } from "@/lib/demo-data/seed";

const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

// All demo organizations currently share STANDARD_HOURS; a real deployment
// looks this up per-organization from the business_hours table.
export function isWithinBusinessHours(timezone: string, at: Date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(at);

  const weekdayShort = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  const dayKey = DAY_KEYS[["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekdayShort)];

  const hours = STANDARD_HOURS.find((d) => d.day === dayKey);
  if (!hours || hours.closed || !hours.open || !hours.close) return false;

  const minutesNow = hour * 60 + minute;
  const [openH, openM] = hours.open.split(":").map(Number);
  const [closeH, closeM] = hours.close.split(":").map(Number);
  return minutesNow >= openH * 60 + openM && minutesNow < closeH * 60 + closeM;
}

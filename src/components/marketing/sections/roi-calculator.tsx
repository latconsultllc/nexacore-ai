"use client";

import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils/format";

const WEEKS_PER_MONTH = 4.33;

export function RoiCalculator() {
  const [country, setCountry] = useState<"US" | "CA">("US");
  const [missedCalls, setMissedCalls] = useState(15);
  const [jobValue, setJobValue] = useState(450);
  const [bookingRate, setBookingRate] = useState(60);
  const [closeRate, setCloseRate] = useState(40);

  const { opportunities, pipelineValue } = useMemo(() => {
    const monthlyMissed = missedCalls * WEEKS_PER_MONTH;
    const opportunities = Math.round(monthlyMissed * (bookingRate / 100));
    const pipelineValue = Math.round(opportunities * jobValue * (closeRate / 100));
    return { opportunities, pipelineValue };
  }, [missedCalls, jobValue, bookingRate, closeRate]);

  return (
    <section className="border-b border-border-subtle bg-surface py-24">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            What are missed calls costing you?
          </h2>
          <p className="mt-4 text-muted">
            A rough, illustrative estimate — not a guarantee — based on the calls you&apos;re
            already missing.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <Card>
            <CardContent className="flex flex-col gap-6 p-6">
              <div className="flex gap-2">
                {(["US", "CA"] as const).map((c) => (
                  <button
                    key={c}
                    onClick={() => setCountry(c)}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                      country === c
                        ? "bg-accent text-accent-foreground"
                        : "bg-surface-raised text-muted"
                    }`}
                  >
                    {c === "US" ? "United States" : "Canada"}
                  </button>
                ))}
              </div>

              <SliderField
                label="Missed calls per week"
                value={missedCalls}
                min={0}
                max={100}
                onChange={setMissedCalls}
                display={missedCalls.toString()}
              />
              <SliderField
                label="Average job value"
                value={jobValue}
                min={50}
                max={5000}
                step={50}
                onChange={setJobValue}
                display={formatCurrency(jobValue, country === "US" ? "USD" : "CAD")}
              />
              <SliderField
                label="Estimated booking rate"
                value={bookingRate}
                min={0}
                max={100}
                onChange={setBookingRate}
                display={`${bookingRate}%`}
              />
              <SliderField
                label="Estimated close rate"
                value={closeRate}
                min={0}
                max={100}
                onChange={setCloseRate}
                display={`${closeRate}%`}
              />
            </CardContent>
          </Card>

          <Card className="flex flex-col justify-center bg-accent-soft">
            <CardContent className="flex flex-col gap-8 p-8">
              <div>
                <div className="text-sm text-muted">Potential Monthly Opportunities</div>
                <div className="mt-1 font-display text-4xl font-medium text-foreground">
                  {opportunities}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted">Estimated Pipeline Value / Month</div>
                <div className="mt-1 font-display text-4xl font-medium text-accent">
                  {formatCurrency(pipelineValue, country === "US" ? "USD" : "CAD")}
                </div>
              </div>
              <p className="text-xs text-muted">
                Illustrative estimate only. Actual results vary. Formula: missed calls/week ×
                4.33 × booking rate = monthly opportunities; opportunities × job value × close
                rate = pipeline value.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  display: string;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <label className="text-muted">{label}</label>
        <span className="font-medium text-foreground">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--accent)]"
      />
    </div>
  );
}

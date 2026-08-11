import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils/format";
import type { RevenueAction } from "@/lib/services/revenue-actions-service";

export function RevenueActionsQueue({
  actions,
  currency,
  orgSuffix,
}: {
  actions: RevenueAction[];
  currency: "USD" | "CAD";
  orgSuffix: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold text-foreground">Revenue Actions</CardTitle>
      </CardHeader>
      <CardContent>
        {actions.length === 0 ? (
          <p className="text-sm text-muted">Nothing urgent right now — every lead is on track.</p>
        ) : (
          <ol className="flex flex-col gap-2.5">
            {actions.map((action) => (
              <li key={action.leadId}>
                <Link
                  href={`/admin/leads/${action.leadId}${orgSuffix}`}
                  className="flex items-center justify-between gap-3 rounded-md border border-border-subtle px-3 py-2.5 text-sm transition-colors hover:border-accent/50"
                >
                  <span className="flex items-center gap-2">
                    <span>{action.urgent ? "🔥" : "⚡"}</span>
                    <span className="font-medium text-foreground">{action.action}</span>
                    <span className="text-muted">— {action.leadName}</span>
                  </span>
                  {action.estimatedValue !== undefined && (
                    <span className="shrink-0 font-medium text-foreground">
                      {formatCurrency(action.estimatedValue, currency)}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

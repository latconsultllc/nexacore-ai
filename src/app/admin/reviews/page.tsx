import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { relativeTime } from "@/lib/utils/format";

// Reputation Engine. Compliance note (deliberate, not a stub-copy
// afterthought): this page and every seeded review-request message never
// promises a guaranteed rating, never gates which customers get asked based
// on predicted sentiment, and never suppresses negative feedback — a
// customer who leaves a low rating shows up here exactly like a 5-star one.
export default async function ReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const orgSuffix = `?org=${orgId}`;
  const requests = demoStore.reviewRequestsFor(orgId);

  const sent = requests.length;
  const responded = requests.filter((r) => r.status === "responded" && r.ratingReceived !== undefined);
  const avgRating = responded.length
    ? responded.reduce((sum, r) => sum + (r.ratingReceived ?? 0), 0) / responded.length
    : undefined;
  const conversionRate = sent > 0 ? Math.round((responded.length / sent) * 100) : 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reviews</h1>
        <p className="text-sm text-muted">
          {org.name} · every completed job triggers a review request — real feedback only, positive or negative
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card><CardContent className="p-5"><div className="text-xs uppercase tracking-wide text-muted">Requests Sent</div><div className="mt-1 text-2xl font-semibold text-foreground">{sent}</div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="text-xs uppercase tracking-wide text-muted">Reviews Generated</div><div className="mt-1 text-2xl font-semibold text-foreground">{responded.length}</div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="text-xs uppercase tracking-wide text-muted">Average Rating</div><div className="mt-1 text-2xl font-semibold text-foreground">{avgRating !== undefined ? avgRating.toFixed(1) : "—"}</div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="text-xs uppercase tracking-wide text-muted">Conversion Rate</div><div className="mt-1 text-2xl font-semibold text-foreground">{conversionRate}%</div></CardContent></Card>
      </div>

      <Card>
        <CardContent className="p-0">
          {requests.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted">
              No review requests yet. Completing a job automatically triggers one — see Automation → Workflows.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-subtle text-left text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-medium">Customer</th>
                    <th className="px-3 py-3 font-medium">Sent</th>
                    <th className="px-3 py-3 font-medium">Channel</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 font-medium">Rating</th>
                    <th className="px-3 py-3 font-medium">Feedback</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((r) => {
                    const lead = r.leadId ? demoStore.getLead(r.leadId) : undefined;
                    return (
                      <tr key={r.id} className="border-b border-border-subtle/60 last:border-0">
                        <td className="px-5 py-3">
                          {lead ? (
                            <Link href={`/admin/leads/${lead.id}${orgSuffix}`} className="font-medium hover:text-accent">
                              {[lead.firstName, lead.lastName].filter(Boolean).join(" ") || "Unnamed lead"}
                            </Link>
                          ) : "—"}
                        </td>
                        <td className="px-3 py-3 text-muted">{relativeTime(r.sentAt)}</td>
                        <td className="px-3 py-3 text-muted">{r.channel.toUpperCase()}</td>
                        <td className="px-3 py-3"><Badge variant={r.status === "responded" ? "success" : "neutral"}>{r.status}</Badge></td>
                        <td className="px-3 py-3 text-muted">{r.ratingReceived ? `${r.ratingReceived}/5` : "—"}</td>
                        <td className="px-3 py-3 text-muted">{r.feedbackText ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { resolveOrgId } from "@/lib/services/current-org";
import { getOrgLead, getOrgWebConversation } from "@/lib/services/org-data-service";
import { getBrandForOrg } from "@/lib/config/white-label";
import { formatDateTime } from "@/lib/utils/format";

export default async function WebConversationDetailPage({
  params,
  searchParams,
}: PageProps<"/admin/web-conversations/[id]">) {
  const { id } = await params;
  const search = await searchParams;
  const orgId = await resolveOrgId(search.org);
  const brand = getBrandForOrg(orgId);
  const conv = await getOrgWebConversation(orgId, id);
  if (!conv || conv.organizationId !== orgId) notFound();
  const lead = conv.leadId ? await getOrgLead(orgId, conv.leadId) : undefined;
  const facts = (conv.knownFacts ?? {}) as Record<string, unknown>;

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/admin/web-conversations?org=${orgId}`} className="flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to web conversations
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {lead ? [lead.firstName, lead.lastName].filter(Boolean).join(" ") || lead.businessName : "Anonymous visitor"}
          </h1>
          <p className="text-sm text-muted">{conv.landingPage ?? "Direct"} · {formatDateTime(conv.startedAt)}</p>
        </div>
        <Badge variant="accent">{conv.status.replace(/_/g, " ")}</Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader><CardTitle className="text-base font-semibold text-foreground">Transcript</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3">
              {conv.messages.map((msg) => (
                <div key={msg.id} className={`flex ${msg.role === "visitor" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-4 py-2.5 text-sm ${
                      msg.role === "visitor" ? "bg-accent text-accent-foreground" : "bg-surface-raised text-foreground"
                    }`}
                  >
                    <div className="mb-0.5 text-[11px] uppercase tracking-wide opacity-70">
                      {msg.role === "visitor" ? "Visitor" : brand.name}
                    </div>
                    {msg.content}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader><CardTitle className="text-base font-semibold text-foreground">Captured Facts</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm">
              {Object.entries(facts).filter(([, v]) => v !== undefined && v !== "").length === 0 ? (
                <p className="text-muted">No structured facts captured yet.</p>
              ) : (
                Object.entries(facts)
                  .filter(([, v]) => v !== undefined && v !== "")
                  .map(([key, value]) => (
                    <div key={key} className="flex justify-between gap-4 border-b border-border-subtle/60 pb-2 last:border-0">
                      <span className="text-muted capitalize">{key.replace(/([A-Z])/g, " $1")}</span>
                      <span className="text-right font-medium text-foreground">{String(value)}</span>
                    </div>
                  ))
              )}
            </CardContent>
          </Card>

          {lead && (
            <Card>
              <CardHeader><CardTitle className="text-base font-semibold text-foreground">Linked Lead</CardTitle></CardHeader>
              <CardContent className="flex flex-col gap-2 text-sm">
                <p className="text-muted">Full CRM timeline including any voice demo or walkthrough activity.</p>
                <Button asChild size="sm" variant="secondary">
                  <Link href={`/admin/leads/${lead.id}?org=${orgId}`}>View Lead Timeline</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

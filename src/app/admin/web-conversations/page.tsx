import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { getOrgLead, getOrgWebConversations } from "@/lib/services/org-data-service";
import { getBrandForOrg } from "@/lib/config/white-label";
import { relativeTime } from "@/lib/utils/format";

const STATUS_VARIANT: Record<string, "success" | "warning" | "neutral" | "accent"> = {
  ANONYMOUS: "neutral",
  IDENTIFIED: "accent",
  QUALIFIED: "warning",
  DEMO_BOOKED: "success",
  CALLBACK_REQUESTED: "warning",
  CLOSED: "neutral",
};

export default async function WebConversationsPage({ searchParams }: PageProps<"/admin/web-conversations">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const brand = getBrandForOrg(orgId);
  const conversations = await getOrgWebConversations(orgId);
  const leadNames = new Map(
    await Promise.all(
      conversations
        .filter((c) => c.leadId)
        .map(async (c) => [c.leadId!, (await getOrgLead(orgId, c.leadId!))?.businessName] as const)
    )
  );
  const orgSuffix = `?org=${orgId}`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Web Conversations</h1>
        <p className="text-sm text-muted">{conversations.length} conversations for {org.name}</p>
      </div>
      <Card>
        <CardContent className="p-0">
          {conversations.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted">
              No web conversations yet. Try &quot;Talk to {brand.name}&quot; on the homepage.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-subtle text-left text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-medium">Visitor</th>
                    <th className="px-3 py-3 font-medium">Intent</th>
                    <th className="px-3 py-3 font-medium">Score</th>
                    <th className="px-3 py-3 font-medium">Last Message</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {conversations.map((conv) => (
                    <tr key={conv.id} className="border-b border-border-subtle/60 last:border-0 hover:bg-surface-raised/50">
                      <td className="px-5 py-3">
                        <Link href={`/admin/web-conversations/${conv.id}${orgSuffix}`} className="font-medium hover:text-accent">
                          {conv.leadId ? leadNames.get(conv.leadId) ?? "Identified visitor" : "Anonymous visitor"}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-muted">{conv.intent ?? "—"}</td>
                      <td className="px-3 py-3 text-muted">{conv.leadScore}</td>
                      <td className="px-3 py-3 text-muted">{relativeTime(conv.lastMessageAt)}</td>
                      <td className="px-3 py-3"><Badge variant={STATUS_VARIANT[conv.status]}>{conv.status.replace(/_/g, " ")}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

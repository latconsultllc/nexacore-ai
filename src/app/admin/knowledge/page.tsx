import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";

export default async function KnowledgePage({ searchParams }: PageProps<"/admin/knowledge">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const entries = demoStore.knowledgeFor(orgId, ["PUBLIC", "AGENT_INTERNAL", "ADMIN_ONLY"]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Knowledge</h1>
        <p className="text-sm text-muted">
          Approved answers used by both the AI voice receptionist and the website concierge.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {entries.map((entry) => (
          <Card key={entry.id}>
            <CardContent className="flex flex-col gap-2 p-5">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="neutral">{entry.category}</Badge>
                <Badge variant={entry.visibility === "PUBLIC" ? "accent" : "warning"}>{entry.visibility}</Badge>
              </div>
              <p className="font-medium text-foreground">{entry.question}</p>
              <p className="text-sm text-muted">{entry.answer}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

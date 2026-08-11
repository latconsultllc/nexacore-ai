import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { GrowthAssistantPanel } from "@/features/growth-assistant/growth-assistant-panel";

export default async function GrowthAiPage({ searchParams }: PageProps<"/admin/growth-ai">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Growth AI</h1>
        <p className="text-sm text-muted">{org.name} · ask about your leads, pipeline, and revenue</p>
      </div>
      <GrowthAssistantPanel organizationId={orgId} />
    </div>
  );
}

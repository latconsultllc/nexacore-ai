import Link from "next/link";
import { Radio } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { resolveOrgId } from "@/lib/services/current-org";
import { getOrgCalls } from "@/lib/services/org-data-service";

export default async function LiveCallsPage({ searchParams }: PageProps<"/admin/live-calls">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const liveCalls = (await getOrgCalls(orgId)).filter((c) => c.status === "IN_PROGRESS");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Live Calls</h1>
        <p className="text-sm text-muted">Calls currently in progress</p>
      </div>
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
          <Radio className="h-8 w-8 text-muted" />
          {liveCalls.length === 0 ? (
            <>
              <p className="max-w-sm text-sm text-muted">
                No calls are live right now. Run a demo scenario to see a call move through
                intent detection, qualification, and booking in real time.
              </p>
              <Button asChild size="sm">
                <Link href="/demo">Run Demo Scenario</Link>
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted">{liveCalls.length} calls in progress</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

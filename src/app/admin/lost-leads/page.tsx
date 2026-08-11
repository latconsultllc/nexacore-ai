import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DataLabel } from "@/components/admin/data-label";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { getLostRevenueIntelligence } from "@/lib/services/revenue-intelligence-service";
import { formatCurrency } from "@/lib/utils/format";

// "Opportunities You May Be Losing" — one of the most valuable screens per
// the product spec. Every figure comes from revenue-intelligence-service.ts,
// which only ever reads real store data.
export default async function LostLeadsPage({ searchParams }: PageProps<"/admin/lost-leads">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const orgSuffix = `?org=${orgId}`;
  const intel = getLostRevenueIntelligence(orgId);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Opportunities You May Be Losing</h1>
        <p className="text-sm text-muted">{org.name} · where estimated pipeline value is stalling</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="flex flex-col gap-3 p-5">
            <div>
              <div className="text-2xl font-semibold text-foreground">{intel.neverBookedCount} leads never booked</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                {formatCurrency(intel.neverBookedValue, org.currency)} estimated opportunity
                <DataLabel kind="estimated" />
              </div>
            </div>
            <Button asChild size="sm" variant="secondary">
              <Link href={`/admin/leads${orgSuffix}&stage=FOLLOW_UP`}>Review Leads</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-3 p-5">
            <div>
              <div className="text-2xl font-semibold text-foreground">{intel.unfollowedEstimatesCount} estimates have no follow-up</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                {formatCurrency(intel.unfollowedEstimatesValue, org.currency)} estimated pipeline
                <DataLabel kind="estimated" />
              </div>
            </div>
            <Button asChild size="sm" variant="secondary">
              <Link href={`/admin/follow-ups${orgSuffix}`}>Start Follow-Up</Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-3 p-5">
            <div>
              <div className="text-2xl font-semibold text-foreground">{intel.unrecoveredMissedCallsCount} missed calls not recovered</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                {formatCurrency(intel.unrecoveredMissedCallsValue, org.currency)} estimated opportunity
                <DataLabel kind="estimated" />
              </div>
            </div>
            <Button asChild size="sm" variant="secondary">
              <Link href={`/admin/database-reactivation${orgSuffix}`}>Create Reactivation Campaign</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

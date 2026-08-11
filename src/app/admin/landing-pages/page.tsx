import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";

export default async function LandingPagesPage({ searchParams }: PageProps<"/admin/landing-pages">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const pages = demoStore.landingPagesFor(orgId);
  const touchpoints = demoStore.attributionTouchpointsForOrg(orgId);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Landing Pages</h1>
        <p className="text-sm text-muted">{org.name} · curated conversion pages for paid and organic campaigns</p>
      </div>

      {pages.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted">
            No landing pages configured for this organization yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {pages.map((page) => {
            const campaign = page.campaignId ? demoStore.getCampaign(page.campaignId) : undefined;
            const views = touchpoints.filter((t) => t.landingPageId === page.id && t.type === "page_view").length;
            const submits = touchpoints.filter((t) => t.landingPageId === page.id && t.type === "form_submit").length;
            return (
              <Card key={page.id}>
                <CardContent className="flex flex-col gap-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-medium text-foreground">{page.title}</div>
                      <div className="text-xs text-muted">/lp/{page.slug}</div>
                    </div>
                    <Badge variant={page.active ? "success" : "neutral"}>{page.active ? "Active" : "Inactive"}</Badge>
                  </div>
                  <p className="text-sm text-muted">{page.heroHeadline}</p>
                  <div className="flex flex-wrap gap-2 text-xs text-muted">
                    {campaign && <Badge variant="accent">{campaign.name}</Badge>}
                    <span>{page.city}</span>
                    <span>·</span>
                    <span>{views} views</span>
                    <span>·</span>
                    <span>{submits} submissions</span>
                  </div>
                  <Link
                    href={`/lp/${page.slug}`}
                    target="_blank"
                    className="flex items-center gap-1 text-sm text-accent hover:underline"
                  >
                    View live page <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

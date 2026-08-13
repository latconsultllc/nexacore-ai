import { ORG_SIESIE_ID } from "@/lib/demo-data/seed";

// Single source of truth for white-labeled admin deployments — a custom
// domain that locks straight into one org's branded dashboard instead of
// NexaCore's own marketing site / multi-org switcher. Deliberately a simple
// in-code map rather than an org_brands.custom_domain DB column: there is
// exactly one white-label client today (Siesie/"SiesieHub"); move this to
// the database if/when a second one shows up.

export const DOMAIN_ORG_MAP: Record<string, string> = {
  "siesiehub.com": ORG_SIESIE_ID,
  "www.siesiehub.com": ORG_SIESIE_ID,
};

export const WHITE_LABEL_BRANDS: Record<string, { name: string }> = {
  [ORG_SIESIE_ID]: { name: "SiesieHub" },
};

const DEFAULT_BRAND = { name: "NexaCore" };

// Strips a port (e.g. "localhost:3000") so local dev / preview URLs never
// accidentally match a production domain entry.
export function getOrgForHost(host?: string | null): string | undefined {
  if (!host) return undefined;
  return DOMAIN_ORG_MAP[host.split(":")[0]];
}

export function getBrandForOrg(orgId?: string): { name: string } {
  if (!orgId) return DEFAULT_BRAND;
  return WHITE_LABEL_BRANDS[orgId] ?? DEFAULT_BRAND;
}

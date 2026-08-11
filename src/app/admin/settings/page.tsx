import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResetDemoButton } from "@/components/admin/reset-demo-button";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { STANDARD_HOURS } from "@/lib/demo-data/seed";
import { formatCurrency } from "@/lib/utils/format";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isLlmConfigured } from "@/lib/providers/llm/config";
import { isCalComConfigured } from "@/lib/providers/sales-scheduling/config";
import { isTelnyxConfigured } from "@/lib/providers/voice/config";

export default async function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  const params = await searchParams;
  const orgId = await resolveOrgId(params.org);
  const org = demoStore.getOrganization(orgId)!;
  const services = demoStore.servicesFor(orgId);
  const serviceAreas = demoStore.serviceAreasFor(orgId);
  const calls = demoStore.callsFor(orgId);
  const smsSent = calls.filter((c) => c.appointmentBooked).length;
  const trackingNumbers = demoStore.trackingNumbersFor(orgId);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted">Read-only configuration snapshot for this Demo Mode organization.</p>
      </div>

      {org.isDemo && (
        <Card className="border-accent/30 bg-accent-soft/40">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <div className="text-sm font-semibold text-foreground">Demo Workspace</div>
              <p className="mt-0.5 text-xs text-muted">
                This workspace contains simulated business activity for demonstration purposes.
                Reset it to a clean slate before your next prospect walkthrough.
              </p>
            </div>
            <ResetDemoButton />
          </CardContent>
        </Card>
      )}

      <Card id="business">
        <CardHeader><CardTitle className="text-base font-semibold text-foreground">Business</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
          <Field label="Name" value={org.name} />
          <Field label="Website" value={org.website} />
          <Field label="Phone" value={org.mainPhone} />
          <Field label="Support Email" value={org.supportEmail} />
          <Field label="Timezone" value={org.timezone} />
          <Field label="Country" value={org.country} />
          <Field label="Currency" value={org.currency} />
          <Field label="Address" value={`${org.city}, ${org.region}`} />
          <Field label="Avg Job Value" value={formatCurrency(org.averageJobValue, org.currency)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base font-semibold text-foreground">Services ({services.length})</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {services.map((s) => (
            <Badge key={s.id} variant={s.isEmergencyService ? "hot" : "neutral"}>
              {s.name}
            </Badge>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base font-semibold text-foreground">Business Hours</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          {STANDARD_HOURS.map((h) => (
            <div key={h.day} className="flex justify-between rounded-md border border-border-subtle px-3 py-2">
              <span className="uppercase text-muted">{h.day}</span>
              <span>{h.closed ? "Closed" : `${h.open}–${h.close}`}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base font-semibold text-foreground">Service Area</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {serviceAreas.map((a) => (
            <Badge key={a.id} variant="neutral">{a.city}, {a.region}</Badge>
          ))}
        </CardContent>
      </Card>

      <Card id="ai-agents">
        <CardHeader><CardTitle className="text-base font-semibold text-foreground">AI Agents</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm">
          <IntegrationRow
            name="Web Concierge"
            status={isLlmConfigured() ? "FUNCTIONAL" : "DEMO"}
            note={isLlmConfigured() ? `Live model calls via ${process.env.LLM_PROVIDER ?? "configured provider"} (${process.env.LLM_MODEL ?? "default model"}).` : "Heuristic MockLLMProvider — set LLM_API_KEY for real model calls."}
          />
          <IntegrationRow
            name="Growth AI (business-owner assistant)"
            status={isLlmConfigured() ? "FUNCTIONAL" : "DEMO"}
            note="Answers questions about leads, pipeline, and attribution using only this organization's real data — never invents a number."
          />
          <IntegrationRow name="AI Voice Receptionist" status={isTelnyxConfigured() ? "FUNCTIONAL" : "DEMO"} note={isTelnyxConfigured() ? "Real Telnyx voice active." : "MockVoiceProvider — set TELNYX_API_KEY + TELNYX_CONNECTION_ID for real calls."} />
        </CardContent>
      </Card>

      <Card id="integrations">
        <CardHeader><CardTitle className="text-base font-semibold text-foreground">Integrations</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm">
          <IntegrationRow
            name="Voice + SMS (Telnyx)"
            status={isTelnyxConfigured() ? "FUNCTIONAL" : "NOT_ENABLED"}
            note={isTelnyxConfigured() ? "Real Telnyx voice + messaging active." : "Set TELNYX_API_KEY to enable real inbound calling and SMS."}
          />
          <IntegrationRow
            name="Web Concierge LLM"
            status={isLlmConfigured() ? "FUNCTIONAL" : "DEMO"}
            note={isLlmConfigured() ? `Live model calls via ${process.env.LLM_PROVIDER ?? "configured provider"}.` : "Heuristic MockLLMProvider — set LLM_API_KEY for real model calls."}
          />
          <IntegrationRow
            name="Sales Scheduling (Cal.com)"
            status={isCalComConfigured() ? "FUNCTIONAL" : "DEMO"}
            note={isCalComConfigured() ? "Booking against a real Cal.com event type." : "Set CALCOM_API_KEY to enable real walkthrough booking."}
          />
          <IntegrationRow name="Calendar (Internal)" status="FUNCTIONAL" note="Job scheduling runs on the internal calendar provider." />
          <IntegrationRow
            name="Database (Supabase)"
            status={isSupabaseConfigured() ? "FUNCTIONAL" : "DEMO"}
            note={isSupabaseConfigured() ? "Leads, calls, and appointments sync to Postgres." : "In-memory demo store only — resets on restart. Set NEXT_PUBLIC_SUPABASE_URL to persist."}
          />
        </CardContent>
      </Card>

      <Card id="phone-numbers">
        <CardHeader><CardTitle className="text-base font-semibold text-foreground">Phone Numbers</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm">
          <Field label="Main Line" value={org.mainPhone} />
          {(org.demoUsPhone || org.demoCaPhone) && (
            <Field label="AI Receptionist Demo Line" value={org.demoUsPhone ?? org.demoCaPhone ?? "—"} />
          )}
          {trackingNumbers.length > 0 ? (
            <div className="mt-2 flex flex-col gap-2">
              <div className="text-xs uppercase tracking-wide text-muted">Campaign tracking numbers</div>
              {trackingNumbers.map((t) => (
                <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle/60 py-2 last:border-0">
                  <div>
                    <div className="font-medium text-foreground">{t.phoneNumber}</div>
                    <div className="text-xs text-muted">{t.label}</div>
                  </div>
                  <Badge variant="neutral">{t.acquisitionSource.replace(/_/g, " ")}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted">No campaign-specific tracking numbers configured for this organization yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base font-semibold text-foreground">Usage (This Month)</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <Field label="Calls" value={calls.length.toString()} />
          <Field label="Voice Minutes" value={Math.round(calls.reduce((s, c) => s + c.durationSeconds, 0) / 60).toString()} />
          <Field label="SMS Sent (est.)" value={smsSent.toString()} />
          <Field label="Web AI Conversations" value={demoStore.webConversationsFor(orgId).length.toString()} />
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted">{label}</div>
      <div className="text-foreground">{value}</div>
    </div>
  );
}

function IntegrationRow({
  name,
  status,
  note,
}: {
  name: string;
  status: "FUNCTIONAL" | "DEMO" | "NOT_ENABLED";
  note: string;
}) {
  const variant = status === "FUNCTIONAL" ? "success" : status === "DEMO" ? "warning" : "neutral";
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle/60 py-2 last:border-0">
      <div>
        <div className="font-medium text-foreground">{name}</div>
        <div className="text-xs text-muted">{note}</div>
      </div>
      <Badge variant={variant}>{status.replace("_", " ")}</Badge>
    </div>
  );
}

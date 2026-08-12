import Link from "next/link";
import { notFound } from "next/navigation";
import { Phone, Mail, MapPin, ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { resolveOrgId } from "@/lib/services/current-org";
import { demoStore } from "@/lib/demo-data/store";
import { getOrgCall, getOrgAppointments, getOrgLead } from "@/lib/services/org-data-service";
import { formatDateTime, formatDuration } from "@/lib/utils/format";

export default async function CallDetailPage({
  params,
  searchParams,
}: PageProps<"/admin/calls/[id]">) {
  const { id } = await params;
  const search = await searchParams;
  const orgId = await resolveOrgId(search.org);
  const org = demoStore.getOrganization(orgId)!;
  const call = await getOrgCall(orgId, id);
  if (!call || call.organizationId !== orgId) notFound();

  // Real-org calls set leadId directly (see the create_lead tool handler);
  // demo-seeded calls only have the reverse Lead.voiceCallIds reference, so
  // fall back to that when leadId isn't set.
  const lead = call.leadId
    ? await getOrgLead(orgId, call.leadId)
    : demoStore.leads.find((l) => l.voiceCallIds.includes(call.id));
  const appointment = call.appointmentId
    ? (await getOrgAppointments(orgId)).find((a) => a.id === call.appointmentId)
    : undefined;

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/admin/calls?org=${orgId}`} className="flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to calls
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{call.callerName ?? call.fromNumber}</h1>
          <p className="text-sm text-muted">{formatDateTime(call.startedAt, org.timezone)} · {formatDuration(call.durationSeconds)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="neutral">{call.disposition.replace(/_/g, " ")}</Badge>
          <Badge variant={call.urgencyLevel === "EMERGENCY" || call.urgencyLevel === "HIGH" ? "hot" : "neutral"}>{call.urgencyLevel}</Badge>
          {call.afterHours && <Badge variant="warning">After Hours</Badge>}
          <Badge variant={call.leadTemperature === "HOT" ? "hot" : call.leadTemperature === "WARM" ? "warning" : "neutral"}>
            {call.leadTemperature}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader><CardTitle className="text-base font-semibold text-foreground">AI Analysis</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <p className="text-foreground">{call.analysis?.summary}</p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <Field label="Service" value={call.analysis?.requestedService} />
                <Field label="Sentiment" value={call.analysis?.sentiment} />
                <Field label="Qualification" value={`${call.qualificationScore}/100`} />
                <Field label="Next Action" value={call.analysis?.nextAction} />
                <Field label="Transfer" value={call.transferred ? call.transferDestination ?? "Yes" : "No"} />
                <Field label="Follow-up Required" value={call.analysis?.followUpRequired ? "Yes" : "No"} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base font-semibold text-foreground">Transcript</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3">
              {call.transcript.map((turn, i) => (
                <div key={i} className={`flex ${turn.speaker === "caller" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-lg px-4 py-2.5 text-sm ${
                      turn.speaker === "caller"
                        ? "bg-accent text-accent-foreground"
                        : "bg-surface-raised text-foreground"
                    }`}
                  >
                    <div className="mb-0.5 text-[11px] uppercase tracking-wide opacity-70">
                      {turn.speaker === "caller" ? "Caller" : "AI Receptionist"}
                    </div>
                    {turn.text}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base font-semibold text-foreground">Recording</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted">
                {call.recordingUrl
                  ? "Recording available."
                  : "No recording available for this demo call — recordings are captured automatically once telephony is connected."}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader><CardTitle className="text-base font-semibold text-foreground">Caller</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-2.5 text-sm">
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-muted" />
                <a href={`tel:${call.fromNumber}`} className="hover:text-accent">{call.fromNumber}</a>
              </div>
              {call.analysis?.customerEmail && (
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-muted" />
                  <a href={`mailto:${call.analysis.customerEmail}`} className="hover:text-accent">{call.analysis.customerEmail}</a>
                </div>
              )}
              {call.analysis?.serviceAddress && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-muted" />
                  <span>{call.analysis.serviceAddress}</span>
                </div>
              )}
              <Separator className="my-1" />
              <Button asChild size="sm" variant="secondary">
                <a href={`tel:${call.fromNumber}`}>Call Customer</a>
              </Button>
            </CardContent>
          </Card>

          {appointment && (
            <Card>
              <CardHeader><CardTitle className="text-base font-semibold text-foreground">Appointment</CardTitle></CardHeader>
              <CardContent className="flex flex-col gap-1 text-sm">
                <p className="font-medium text-foreground">{appointment.serviceName}</p>
                <p className="text-muted">{formatDateTime(appointment.startAt, org.timezone)}</p>
                <Badge variant="success" className="mt-1 w-fit">{appointment.status}</Badge>
              </CardContent>
            </Card>
          )}

          {lead && (
            <Card>
              <CardHeader><CardTitle className="text-base font-semibold text-foreground">Lead</CardTitle></CardHeader>
              <CardContent className="flex flex-col gap-2 text-sm">
                <p className="text-muted">Linked lead record with full CRM timeline.</p>
                <Button asChild size="sm" variant="secondary">
                  <Link href={`/admin/leads/${lead.id}?org=${orgId}`}>View Lead</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted">{label}</div>
      <div className="text-foreground">{value ?? "—"}</div>
    </div>
  );
}

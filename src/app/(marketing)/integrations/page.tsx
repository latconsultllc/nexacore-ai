import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Integrations",
  description: "NexaCore AI integrations — phone, CRM, field service, calendar, messaging, and automation.",
};

const GROUPS: {
  name: string;
  items: { name: string; status: "Available" | "Via Webhook" | "Adapter Ready" | "Planned" }[];
}[] = [
  {
    name: "Phone",
    items: [{ name: "Telnyx", status: "Available" }],
  },
  {
    name: "Calendar & Scheduling",
    items: [
      { name: "Internal Calendar", status: "Available" },
      { name: "Cal.com", status: "Available" },
      { name: "Google Calendar", status: "Adapter Ready" },
    ],
  },
  {
    name: "Messaging",
    items: [{ name: "Telnyx Messaging (SMS)", status: "Available" }],
  },
  {
    name: "Automation & CRM",
    items: [
      { name: "Generic Webhooks", status: "Available" },
      { name: "Zapier / Make / n8n", status: "Via Webhook" },
      { name: "GoHighLevel", status: "Planned" },
      { name: "HubSpot", status: "Planned" },
      { name: "Salesforce", status: "Planned" },
    ],
  },
  {
    name: "Field Service",
    items: [
      { name: "ServiceTitan", status: "Planned" },
      { name: "Jobber", status: "Planned" },
      { name: "Housecall Pro", status: "Planned" },
      { name: "FieldEdge", status: "Planned" },
      { name: "Service Fusion", status: "Planned" },
    ],
  },
];

const STATUS_VARIANT: Record<string, "success" | "accent" | "warning" | "neutral"> = {
  Available: "success",
  "Via Webhook": "accent",
  "Adapter Ready": "warning",
  Planned: "neutral",
};

export default function IntegrationsPage() {
  return (
    <div className="py-20">
      <div className="container-nexa">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-medium tracking-tight sm:text-5xl">Integrations</h1>
          <p className="mt-4 text-muted">
            NexaCore is built on provider interfaces rather than hard-coded vendors, so new
            integrations plug in without a rebuild.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-2">
          {GROUPS.map((group) => (
            <Card key={group.name}>
              <CardContent className="p-6">
                <h3 className="text-sm font-semibold text-foreground">{group.name}</h3>
                <div className="mt-4 flex flex-col gap-2.5">
                  {group.items.map((item) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <span className="text-sm text-foreground">{item.name}</span>
                      <Badge variant={STATUS_VARIANT[item.status]}>{item.status}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

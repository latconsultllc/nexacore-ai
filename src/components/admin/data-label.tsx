import { Badge } from "@/components/ui/badge";

// Every dollar figure surfaced in the Client Acquisition OS UI must be
// visibly labeled Actual / Estimated / Demo — never presented as though an
// estimate were booked revenue. See docs/architecture.md.
export type DataLabelKind = "actual" | "estimated" | "demo";

const LABEL: Record<DataLabelKind, { text: string; variant: "success" | "warning" | "neutral" }> = {
  actual: { text: "Actual", variant: "success" },
  estimated: { text: "Estimated", variant: "warning" },
  demo: { text: "Demo Data", variant: "neutral" },
};

export function DataLabel({ kind }: { kind: DataLabelKind }) {
  const { text, variant } = LABEL[kind];
  return <Badge variant={variant}>{text}</Badge>;
}

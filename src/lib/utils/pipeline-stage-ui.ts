import type { PipelineStage } from "@/lib/types/domain";

// Shared Badge-variant mapping for pipeline stages, used by the Leads list,
// lead detail page, and Pipeline board so stage colors stay consistent.
export const STAGE_VARIANT: Record<PipelineStage, "hot" | "accent" | "success" | "danger" | "warning" | "neutral"> = {
  NEW: "neutral",
  CONTACTED: "neutral",
  QUALIFIED: "accent",
  APPOINTMENT_BOOKED: "accent",
  ESTIMATE_SCHEDULED: "warning",
  ESTIMATE_SENT: "warning",
  FOLLOW_UP: "warning",
  WON: "success",
  LOST: "danger",
  REACTIVATION: "hot",
};

export function stageLabel(stage: PipelineStage): string {
  return stage.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

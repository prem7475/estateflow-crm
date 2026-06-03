import type { LeadStatus } from "@/lib/leads/constants";

export const pipelineStages: Array<{ key: LeadStatus; label: string; tone: "neutral" | "hot" | "won" | "lost" }> = [
  { key: "new", label: "New", tone: "neutral" },
  { key: "contacted", label: "Contacted", tone: "neutral" },
  { key: "interested", label: "Interested", tone: "hot" },
  { key: "site_visit_scheduled", label: "Site Visit Scheduled", tone: "hot" },
  { key: "negotiation", label: "Negotiation", tone: "hot" },
  { key: "won", label: "Won", tone: "won" },
  { key: "lost", label: "Lost", tone: "lost" },
  { key: "not_responding", label: "Not Responding", tone: "lost" },
];

export function stageKeyForLeadStatus(status: LeadStatus): LeadStatus {
  if (status === "call_pending") return "new";
  return status;
}


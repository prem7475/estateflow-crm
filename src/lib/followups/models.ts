import type { CommunicationChannel } from "@/lib/communications/models";

export type FollowupPriority = "low" | "medium" | "high" | "urgent";

export type FollowupQueueItem = {
  id: string;
  organization_id: string;
  lead_id: string;
  lead_name: string;
  lead_phone: string;
  lead_status: string;
  lead_temperature: string;
  assigned_to: string | null;
  assigned_agent_name: string | null;
  title: string;
  channel: CommunicationChannel;
  template_key: string | null;
  message: string | null;
  due_at: string;
  status: "due" | "completed" | "snoozed" | "canceled";
  priority: FollowupPriority;
  reminder_settings: Record<string, unknown>;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type FollowupDashboardMetrics = {
  dueToday: number;
  upcoming: number;
  overdue: number;
  completed: number;
  automated: number;
  completionRate: number;
  responseRate: number;
  teamScore: number;
};


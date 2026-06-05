import type { LeadSource, LeadStatus, LeadTemperature } from "@/lib/leads/constants";

export type CommunicationChannel = "whatsapp" | "sms" | "email" | "call" | "note";
export type CommunicationDirection = "inbound" | "outbound" | "system";
export type AutomationRunStatus = "running" | "paused" | "completed" | "failed" | "canceled";
export type AutomationTriggerType = "manual" | "lead_created" | "lead_status_changed" | "lead_reactivated" | "followup_due";
export type AutomationStepType =
  | "wait"
  | "send_whatsapp"
  | "send_sms"
  | "send_email"
  | "create_task"
  | "notify_manager"
  | "assign_lead"
  | "update_stage";

export type MessageTemplateRecord = {
  id: string;
  organization_id: string;
  name: string;
  category: string;
  channel: "whatsapp" | "sms" | "email";
  subject: string | null;
  body: string;
  variables: string[];
  is_active: boolean;
  archived_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type CommunicationThreadRecord = {
  id: string;
  organization_id: string;
  lead_id: string | null;
  channel: CommunicationChannel;
  thread_key: string;
  title: string | null;
  participant_name: string | null;
  participant_phone: string | null;
  assigned_agent_id: string | null;
  unread_count: number;
  last_message_preview: string | null;
  last_event_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type CommunicationEventRecord = {
  id: string;
  organization_id: string;
  thread_id: string | null;
  lead_id: string | null;
  channel: CommunicationChannel;
  event_type: string;
  direction: CommunicationDirection;
  status: string | null;
  body: string | null;
  subject: string | null;
  attachments: Array<Record<string, unknown>>;
  metadata: Record<string, unknown>;
  actor_id: string | null;
  occurred_at: string;
  created_at: string;
  updated_at: string;
};

export type AutomationSequenceRecord = {
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  trigger_type: AutomationTriggerType;
  status: "draft" | "active" | "paused" | "archived";
  is_default: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type AutomationStepRecord = {
  id: string;
  organization_id: string;
  sequence_id: string;
  step_order: number;
  step_type: AutomationStepType;
  delay_hours: number;
  channel: "whatsapp" | "sms" | "email" | null;
  template_id: string | null;
  title: string | null;
  body: string | null;
  condition: Record<string, unknown>;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type AutomationRunRecord = {
  id: string;
  organization_id: string;
  sequence_id: string;
  lead_id: string | null;
  status: AutomationRunStatus;
  current_step_index: number;
  context: Record<string, unknown>;
  last_ran_at: string | null;
  next_run_at: string | null;
  started_at: string;
  completed_at: string | null;
  error: string | null;
  created_at: string;
  updated_at: string;
};

export type CommunicationTimelineItem = {
  id: string;
  organization_id: string;
  lead_id: string | null;
  thread_id: string | null;
  item_type: string;
  body: string | null;
  meta: Record<string, unknown>;
  actor_id: string | null;
  occurred_at: string;
};

export type CommunicationHubLead = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  status: LeadStatus;
  temperature: LeadTemperature;
  source: LeadSource;
  preferred_location: string | null;
};

export type CommunicationThreadSummary = CommunicationThreadRecord & {
  lead?: CommunicationHubLead | null;
  assigned_agent_name?: string | null;
};

export type HubAnalytics = {
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  replied: number;
  responseRate: number;
  bestTemplate: string | null;
  bestTimeLabel: string | null;
  byChannel: Record<string, number>;
};

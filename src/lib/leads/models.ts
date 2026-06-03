import type { LeadSource, LeadStatus, LeadTemperature, PropertyType } from "@/lib/leads/constants";

export type Lead = {
  id: string;
  organization_id: string;
  full_name: string;
  phone: string;
  email: string | null;
  source: LeadSource;
  interested_property_type: PropertyType | null;
  budget_min: number | null;
  budget_max: number | null;
  preferred_location: string | null;
  status: LeadStatus;
  temperature: LeadTemperature;
  assigned_agent_id: string | null;
  notes: string | null;
  next_follow_up_at: string | null;
  last_contacted_at: string | null;
  score: number;
  engagement_score: number;
  conversion_probability: number;
  last_activity_at: string | null;
  last_inbound_at: string | null;
  last_outbound_at: string | null;
  created_at: string;
  updated_at: string;
};

export type LeadTag = {
  id: string;
  organization_id: string;
  name: string;
  color: string | null;
  created_at: string;
  updated_at: string;
};

export type LeadInboxItem = Pick<
  Lead,
  | "id"
  | "full_name"
  | "phone"
  | "source"
  | "status"
  | "temperature"
  | "interested_property_type"
  | "budget_min"
  | "budget_max"
  | "preferred_location"
  | "assigned_agent_id"
  | "last_contacted_at"
  | "next_follow_up_at"
  | "last_activity_at"
  | "score"
  | "engagement_score"
  | "conversion_probability"
> & {
  assigned_agent_name?: string | null;
  assigned_agent_phone?: string | null;
  tags?: Array<Pick<LeadTag, "id" | "name" | "color">>;
  unread?: boolean;
};

export type LeadTimelineItem = {
  id: string;
  lead_id: string | null;
  item_type: string;
  body: string | null;
  meta: Record<string, unknown>;
  actor_id: string | null;
  occurred_at: string;
};

export type AssignableAgent = {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  is_active: boolean;
};

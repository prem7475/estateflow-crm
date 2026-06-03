import type { CallOutcomeKey, AgentPresenceStatus, CallState, RetryStrategy } from "@/lib/calling/constants";

export type CallLeadRef = {
  id: string;
  full_name: string;
  phone: string;
  source: string;
  temperature: string;
  status: string;
  preferred_location: string | null;
  interested_property_type: string | null;
  budget_min: number | null;
  budget_max: number | null;
};

export type CallAgentRef = {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: string | null;
};

export type CallRecord = {
  id: string;
  organization_id: string;
  lead_id: string;
  agent_id: string | null;
  call_sid: string | null;
  conference_sid: string | null;
  status: CallState | string;
  duration_seconds: number | null;
  recording_url: string | null;
  started_at: string | null;
  ended_at: string | null;
  outcome: string | null;
  retry_count: number;
  bridge_latency_ms: number | null;
  disconnect_reason: string | null;
  voicemail_detected: boolean;
  live_state: string;
  recording_status: string;
  created_at: string;
  updated_at: string;
  lead?: CallLeadRef | null;
  agent?: CallAgentRef | null;
};

export type CallEvent = {
  id: string;
  organization_id: string;
  call_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  actor_id: string | null;
  created_at: string;
};

export type CallConference = {
  id: string;
  organization_id: string;
  call_id: string;
  conference_sid: string;
  status: string;
  participant_count: number;
  started_at: string | null;
  ended_at: string | null;
  media_stream_sid: string | null;
  transcript_status: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type CallRecording = {
  id: string;
  organization_id: string;
  call_id: string;
  recording_sid: string | null;
  url: string | null;
  duration_seconds: number | null;
  transcription_status: string;
  transcript: string | null;
  created_at: string;
};

export type CallOutcome = {
  id: string;
  organization_id: string;
  call_id: string;
  lead_id: string;
  outcome: CallOutcomeKey | string;
  follow_up_at: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
};

export type RetryLog = {
  id: string;
  organization_id: string;
  call_id: string;
  attempt_number: number;
  strategy: RetryStrategy | string;
  status: string;
  next_agent_id: string | null;
  reason: string | null;
  created_at: string;
};

export type AgentPresence = {
  id: string;
  organization_id: string;
  agent_id: string;
  status: AgentPresenceStatus | string;
  active_call_count: number;
  concurrent_limit: number;
  current_call_id: string | null;
  note: string | null;
  last_seen_at: string | null;
  created_at: string;
  updated_at: string;
  agent?: CallAgentRef | null;
};

export type CallQueueEntry = {
  id: string;
  organization_id: string;
  lead_id: string;
  assigned_agent_id: string | null;
  call_id: string | null;
  queue_state: string;
  priority: number;
  retry_count: number;
  source_label: string | null;
  last_error: string | null;
  next_retry_at: string | null;
  created_at: string;
  updated_at: string;
  lead?: CallLeadRef | null;
  agent?: CallAgentRef | null;
};

export type CallConsoleSnapshot = {
  calls: CallRecord[];
  conferences: CallConference[];
  queue: CallQueueEntry[];
  presence: AgentPresence[];
  events: CallEvent[];
  recordings: CallRecording[];
  outcomes: CallOutcome[];
};

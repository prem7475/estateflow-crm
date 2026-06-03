export const callStates = [
  "queued",
  "ringing",
  "connecting",
  "bridged",
  "voicemail",
  "failed",
  "completed",
  "missed",
  "dry_run_completed",
] as const;

export type CallState = (typeof callStates)[number];

export const agentPresenceStatuses = ["available", "busy", "on_call", "offline", "break", "after_call_work"] as const;
export type AgentPresenceStatus = (typeof agentPresenceStatuses)[number];

export const callOutcomeKeys = [
  "interested",
  "follow_up_needed",
  "site_visit",
  "not_interested",
  "wrong_number",
  "no_answer",
  "callback_later",
] as const;
export type CallOutcomeKey = (typeof callOutcomeKeys)[number];

export const retryStrategies = ["round_robin", "least_busy", "priority", "skill_based"] as const;
export type RetryStrategy = (typeof retryStrategies)[number];

export const callOutcomeLabels: Record<CallOutcomeKey, string> = {
  interested: "Interested",
  follow_up_needed: "Follow-up needed",
  site_visit: "Site visit",
  not_interested: "Not interested",
  wrong_number: "Wrong number",
  no_answer: "No answer",
  callback_later: "Callback later",
};

export const agentPresenceLabels: Record<AgentPresenceStatus, string> = {
  available: "Available",
  busy: "Busy",
  on_call: "On call",
  offline: "Offline",
  break: "Break",
  after_call_work: "After-call work",
};

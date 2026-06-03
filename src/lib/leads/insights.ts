import { differenceInMinutes, formatDistanceToNowStrict } from "date-fns";
import { leadStatusLabels, leadStatuses, type LeadStatus } from "@/lib/leads/constants";
import type { Lead, LeadInboxItem, LeadTimelineItem } from "@/lib/leads/models";

export type LeadInboxSignals = {
  hotCount: number;
  coldCount: number;
  warmCount: number;
  overdueCount: number;
  dueTodayCount: number;
  unreadCount: number;
  responseRateLabel: string;
  pipelineValue: number;
  statusBreakdown: Array<{ status: LeadStatus; label: string; count: number }>;
};

export type LeadWorkspaceSignals = {
  activityCount: number;
  callCount: number;
  messageCount: number;
  noteCount: number;
  followupCount: number;
  shareCount: number;
  stale: boolean;
  recommendedNextAction: string;
  responseSpeedLabel: string;
};

export function summarizeInbox(items: LeadInboxItem[]): LeadInboxSignals {
  const now = Date.now();
  const hotCount = items.filter((item) => item.temperature === "hot").length;
  const coldCount = items.filter((item) => item.temperature === "cold").length;
  const warmCount = items.filter((item) => item.temperature === "warm").length;
  const overdueCount = items.filter((item) => item.next_follow_up_at && new Date(item.next_follow_up_at).getTime() < now).length;
  const dueTodayCount = items.filter((item) => {
    if (!item.next_follow_up_at) return false;
    const due = new Date(item.next_follow_up_at);
    const start = new Date(due.getFullYear(), due.getMonth(), due.getDate(), 0, 0, 0, 0).getTime();
    const end = new Date(due.getFullYear(), due.getMonth(), due.getDate(), 23, 59, 59, 999).getTime();
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0).getTime();
    const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999).getTime();
    return start === todayStart && end === todayEnd;
  }).length;
  const unreadCount = items.filter((item) => item.unread).length;
  const pipelineValue = items.reduce((acc, item) => acc + (item.budget_max ?? item.budget_min ?? 0), 0);
  const statusBreakdown = leadStatuses.map((status) => ({
    status,
    label: leadStatusLabels[status],
    count: items.filter((item) => item.status === status).length,
  }));

  return {
    hotCount,
    coldCount,
    warmCount,
    overdueCount,
    dueTodayCount,
    unreadCount,
    pipelineValue,
    statusBreakdown,
    responseRateLabel: `${Math.round((items.filter((item) => item.last_contacted_at).length / Math.max(items.length, 1)) * 100)}%`,
  };
}

export function summarizeWorkspace(lead: Lead, items: LeadTimelineItem[]): LeadWorkspaceSignals {
  const activityCount = items.length;
  const callCount = items.filter((item) => item.item_type === "call").length;
  const messageCount = items.filter((item) => item.item_type.startsWith("message_")).length;
  const noteCount = items.filter((item) => item.item_type === "note").length;
  const followupCount = items.filter((item) => item.item_type === "followup").length;
  const shareCount = items.filter((item) => item.item_type.startsWith("share_")).length;
  const stale = lead.last_activity_at ? Date.now() - new Date(lead.last_activity_at).getTime() > 1000 * 60 * 60 * 24 * 3 : true;
  const responseSpeedLabel = deriveResponseSpeed(lead);
  const recommendedNextAction = deriveNextAction(lead, stale, { callCount, messageCount, followupCount });

  return {
    activityCount,
    callCount,
    messageCount,
    noteCount,
    followupCount,
    shareCount,
    stale,
    responseSpeedLabel,
    recommendedNextAction,
  };
}

function deriveResponseSpeed(lead: Lead) {
  if (lead.last_inbound_at && lead.last_outbound_at) {
    const minutes = Math.abs(differenceInMinutes(new Date(lead.last_outbound_at), new Date(lead.last_inbound_at)));
    if (minutes < 60) return `${minutes}m gap`;
    const hours = Math.round((minutes / 60) * 10) / 10;
    if (hours < 24) return `${hours}h gap`;
    return `${formatDistanceToNowStrict(new Date(lead.last_outbound_at), { addSuffix: true })}`;
  }
  if (lead.last_inbound_at) return `Inbound ${formatDistanceToNowStrict(new Date(lead.last_inbound_at), { addSuffix: true })}`;
  if (lead.last_outbound_at) return `Outbound ${formatDistanceToNowStrict(new Date(lead.last_outbound_at), { addSuffix: true })}`;
  return "No response data";
}

function deriveNextAction(
  lead: Lead,
  stale: boolean,
  counters: { callCount: number; messageCount: number; followupCount: number },
) {
  if (!lead.next_follow_up_at && lead.status === "new") return "Call now and set a follow-up today.";
  if (lead.temperature === "hot" && counters.callCount === 0) return "Call this hot lead first.";
  if (!lead.next_follow_up_at) return "Schedule a follow-up and send two matching properties.";
  if (stale) return "Re-engage with a short WhatsApp check-in.";
  if (lead.status === "interested" && counters.messageCount < 2) return "Send a property pack with photos.";
  if (counters.followupCount === 0) return "Add a follow-up before the lead goes cold.";
  return "Keep the conversation moving with one quick touchpoint.";
}

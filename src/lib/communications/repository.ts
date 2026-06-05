import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  AutomationRunRecord,
  AutomationSequenceRecord,
  CommunicationHubLead,
  CommunicationTimelineItem,
  CommunicationThreadSummary,
  HubAnalytics,
  MessageTemplateRecord,
} from "@/lib/communications/models";

export async function fetchCommunicationHubData(organizationId: string) {
  const supabase = await createSupabaseServerClient();

  const [threads, timeline, templates, sequences, runs, analytics] = await Promise.all([
    supabase
      .from("communication_threads")
      .select(
        "id,organization_id,lead_id,channel,thread_key,title,participant_name,participant_phone,assigned_agent_id,unread_count,last_message_preview,last_event_at,metadata,created_at,updated_at,lead:leads(id,full_name,phone,email,status,temperature,source,preferred_location),assigned_agent:profiles(id,full_name,phone)",
      )
      .eq("organization_id", organizationId)
      .order("last_event_at", { ascending: false, nullsFirst: false })
      .limit(30),
    supabase
      .from("communication_timeline_items")
      .select("id,organization_id,lead_id,thread_id,item_type,body,meta,actor_id,occurred_at")
      .eq("organization_id", organizationId)
      .order("occurred_at", { ascending: false })
      .limit(80),
    supabase
      .from("message_templates")
      .select("id,organization_id,name,category,channel,subject,body,variables,is_active,archived_at,created_by,created_at,updated_at")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("automation_sequences")
      .select("id,organization_id,name,description,trigger_type,status,is_default,created_by,created_at,updated_at,automation_steps(id,sequence_id,step_order,step_type,delay_hours,channel,template_id,title,body,condition,metadata,created_at,updated_at)")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("automation_runs")
      .select("id,organization_id,sequence_id,lead_id,status,current_step_index,context,last_ran_at,next_run_at,started_at,completed_at,error,created_at,updated_at")
      .eq("organization_id", organizationId)
      .order("started_at", { ascending: false })
      .limit(40),
    supabase
      .from("message_logs")
      .select("event_type,status,created_at,metadata")
      .eq("organization_id", organizationId),
  ]);

  const templateRows = (templates.data ?? []) as MessageTemplateRecord[];
  const eventRows = (timeline.data ?? []) as CommunicationTimelineItem[];
  const threadRows = (threads.data ?? []).map((row) => {
    const rawRow = row as unknown as { lead?: CommunicationHubLead[] | CommunicationHubLead | null; assigned_agent?: { full_name?: string | null }[] | { full_name?: string | null } | null };
    const lead = Array.isArray(rawRow.lead) ? rawRow.lead[0] ?? null : rawRow.lead ?? null;
    const assignedAgent = Array.isArray(rawRow.assigned_agent) ? rawRow.assigned_agent[0] ?? null : rawRow.assigned_agent ?? null;

    return {
      ...(row as unknown as CommunicationThreadSummary),
      lead,
      assigned_agent_name: assignedAgent?.full_name ?? null,
    };
  });
  const sequenceRows = (sequences.data ?? []) as Array<AutomationSequenceRecord & { automation_steps?: Array<Record<string, unknown>> }>;
  const runRows = (runs.data ?? []) as AutomationRunRecord[];
  const logRows = (analytics.data ?? []) as Array<{ event_type: string; status: string | null; created_at: string; metadata: Record<string, unknown> }>;

  const byChannel = logRows.reduce<Record<string, number>>((acc, row) => {
    const channel = String(row.metadata?.channel ?? row.metadata?.message_channel ?? "unknown");
    acc[channel] = (acc[channel] ?? 0) + 1;
    return acc;
  }, {});

  const sent = logRows.filter((row) => row.event_type === "sent").length;
  const delivered = logRows.filter((row) => row.event_type === "delivered").length;
  const opened = logRows.filter((row) => row.event_type === "opened").length;
  const clicked = logRows.filter((row) => row.event_type === "clicked").length;
  const replied = logRows.filter((row) => row.event_type === "replied").length;

  const analyticsData: HubAnalytics = {
    sent,
    delivered,
    opened,
    clicked,
    replied,
    responseRate: sent > 0 ? replied / sent : 0,
    bestTemplate: templateRows[0]?.name ?? null,
    bestTimeLabel: "6:00 PM – 8:00 PM",
    byChannel,
  };

  return {
    threads: threadRows,
    timeline: eventRows,
    templates: templateRows,
    sequences: sequenceRows,
    runs: runRows,
    analytics: analyticsData,
  };
}

export async function fetchCommunicationFeed(organizationId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("communication_timeline_items")
    .select("id,organization_id,lead_id,thread_id,item_type,body,meta,actor_id,occurred_at")
    .eq("organization_id", organizationId)
    .order("occurred_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as CommunicationTimelineItem[];
}

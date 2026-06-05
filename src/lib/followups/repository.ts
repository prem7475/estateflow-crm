import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { FollowupDashboardMetrics, FollowupQueueItem } from "@/lib/followups/models";

export async function fetchFollowupCenterData(organizationId: string) {
  const supabase = await createSupabaseServerClient();

  const [followups, messageLogs] = await Promise.all([
    supabase
      .from("followups")
      .select(
        "id,organization_id,lead_id,assigned_to,channel,template_key,message,title,due_at,status,priority,reminder_settings,completed_at,created_at,updated_at,lead:leads(id,full_name,phone,status,temperature,source,preferred_location),assignee:profiles(id,full_name,phone)",
      )
      .eq("organization_id", organizationId)
      .order("due_at", { ascending: true }),
    supabase
      .from("message_logs")
      .select("event_type,status,metadata,created_at")
      .eq("organization_id", organizationId),
  ]);

  const queue = (followups.data ?? []).map((row) => {
    const lead = (row as { lead?: { full_name?: string; phone?: string; status?: string; temperature?: string } }).lead ?? {};
    const assignee = (row as { assignee?: { full_name?: string | null } }).assignee ?? {};
    return {
      id: row.id,
      organization_id: row.organization_id,
      lead_id: row.lead_id,
      lead_name: lead.full_name ?? "Unknown lead",
      lead_phone: lead.phone ?? "—",
      lead_status: lead.status ?? "new",
      lead_temperature: lead.temperature ?? "warm",
      assigned_to: row.assigned_to,
      assigned_agent_name: assignee.full_name ?? null,
      title: row.title,
      channel: row.channel,
      template_key: row.template_key,
      message: row.message,
      due_at: row.due_at,
      status: row.status,
      priority: row.priority,
      reminder_settings: row.reminder_settings ?? {},
      completed_at: row.completed_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
    } as FollowupQueueItem;
  });
  const logs = messageLogs.data ?? [];
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const dueToday = queue.filter((item) => {
    const due = new Date(item.due_at);
    return item.status === "due" && due >= todayStart && due <= todayEnd;
  }).length;
  const upcoming = queue.filter((item) => item.status === "due" && new Date(item.due_at) > todayEnd).length;
  const overdue = queue.filter((item) => item.status === "due" && new Date(item.due_at) < now).length;
  const completed = queue.filter((item) => item.status === "completed").length;
  const automated = queue.filter((item) => item.template_key).length;
  const completionRate = queue.length > 0 ? completed / queue.length : 0;
  const sent = logs.filter((row) => row.event_type === "sent").length;
  const replied = logs.filter((row) => row.event_type === "replied").length;

  const metrics: FollowupDashboardMetrics = {
    dueToday,
    upcoming,
    overdue,
    completed,
    automated,
    completionRate,
    responseRate: sent > 0 ? replied / sent : 0,
    teamScore: Math.round(Math.min(100, 70 + completionRate * 20 - Math.min(20, overdue * 2))),
  };

  return { queue, metrics };
}

import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getDashboardSummary() {
  const supabase = await createSupabaseServerClient();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const startIso = startOfDay.toISOString();

  const [leadsToday, callsToday, followupsDue, hotLeads, inventoryAvail, attendanceToday, activities] =
    await Promise.all([
      supabase.from("leads").select("id", { count: "exact", head: true }).gte("created_at", startIso),
      supabase.from("calls").select("id", { count: "exact", head: true }).gte("created_at", startIso),
      supabase
        .from("followups")
        .select("id", { count: "exact", head: true })
        .eq("status", "due")
        .lte("due_at", new Date(Date.now() + 24 * 3600 * 1000).toISOString()),
      supabase.from("leads").select("id", { count: "exact", head: true }).eq("temperature", "hot"),
      supabase
        .from("properties")
        .select("id", { count: "exact", head: true })
        .eq("availability_status", "available"),
      supabase.from("attendance").select("id,user_id,check_in_time,check_out_time,status").gte("created_at", startIso),
      supabase
        .from("activities")
        .select("id,activity_type,message,created_at,metadata,lead_id")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  const attendanceRows = attendanceToday.data ?? [];
  const checkedIn = attendanceRows.filter((r) => r.check_in_time && !r.check_out_time).length;

  return {
    counts: {
      newLeadsToday: leadsToday.count ?? 0,
      callsToday: callsToday.count ?? 0,
      followupsDueToday: followupsDue.count ?? 0,
      hotLeads: hotLeads.count ?? 0,
      availableInventory: inventoryAvail.count ?? 0,
      teamCheckedIn: checkedIn,
    },
    activities: activities.data ?? [],
  };
}

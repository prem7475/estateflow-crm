import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getLeadById(leadId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("leads")
    .select(
      "id,full_name,phone,email,source,interested_property_type,budget_min,budget_max,preferred_location,status,temperature,assigned_agent_id,notes,next_follow_up_at,last_contacted_at,created_at",
    )
    .eq("id", leadId)
    .single();
  if (error) throw error;
  return data;
}

export async function getLeadTimeline(leadId: string) {
  const supabase = await createSupabaseServerClient();
  const [activities, calls, messages, shares, followups] = await Promise.all([
    supabase
      .from("activities")
      .select("id,activity_type,message,metadata,created_at")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("calls")
      .select("id,status,duration_seconds,recording_url,started_at,ended_at,outcome,created_at")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("messages")
      .select("id,channel,status,to_number,to_email,subject,body,sent_at,created_at")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("lead_property_shares")
      .select("id,channel,share_link,message_text,created_at,property_id")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("followups")
      .select("id,channel,status,due_at,message,created_at")
      .eq("lead_id", leadId)
      .order("due_at", { ascending: false })
      .limit(20),
  ]);

  return {
    activities: activities.data ?? [],
    calls: calls.data ?? [],
    messages: messages.data ?? [],
    shares: shares.data ?? [],
    followups: followups.data ?? [],
  };
}


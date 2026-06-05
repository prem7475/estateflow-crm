import { requireProfile } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fetchFollowupCenterData } from "@/lib/followups/repository";
import { FollowupCenter } from "@/components/followups/FollowupCenter";

export default async function FollowupsPage() {
  const profile = await requireProfile();
  const organizationId = profile.organization_id;
  if (!organizationId) throw new Error("Missing organization for current user.");
  const supabase = await createSupabaseServerClient();
  const [followupData, leads, agents] = await Promise.all([
    fetchFollowupCenterData(organizationId),
    supabase
      .from("leads")
      .select("id,full_name,phone,email,preferred_location,status,temperature,source")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(40),
    supabase
      .from("profiles")
      .select("id,full_name,phone,role,is_active")
      .eq("organization_id", organizationId)
      .eq("is_active", true)
      .order("full_name", { ascending: true }),
  ]);

  return (
    <FollowupCenter
      currentUserId={profile.id}
      queue={followupData.queue}
      metrics={followupData.metrics}
      leads={(leads.data ?? []) as Array<{ id: string; full_name: string; phone: string; email: string | null; preferred_location: string | null; status: string; temperature: string; source: string }>}
      agents={(agents.data ?? []) as Array<{ id: string; full_name: string | null; phone: string | null; role: string; is_active: boolean }>}
    />
  );
}

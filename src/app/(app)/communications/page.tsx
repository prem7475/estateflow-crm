import { requireProfile } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fetchCommunicationHubData } from "@/lib/communications/repository";
import { CommunicationHub } from "@/components/communications/CommunicationHub";

export default async function CommunicationsPage() {
  const profile = await requireProfile();
  const organizationId = profile.organization_id;
  if (!organizationId) throw new Error("Missing organization for current user.");
  const supabase = await createSupabaseServerClient();
  const [hub, leads] = await Promise.all([
    fetchCommunicationHubData(organizationId),
    supabase
      .from("leads")
      .select("id,full_name,phone,email,status,temperature,source,preferred_location")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  return (
    <CommunicationHub
      organizationId={organizationId}
      leads={(leads.data ?? []) as Array<{ id: string; full_name: string; phone: string; email: string | null; status: string; temperature: string; source: string; preferred_location: string | null }>}
      threads={hub.threads}
      timeline={hub.timeline}
      templates={hub.templates}
      sequences={hub.sequences}
      runs={hub.runs}
      analytics={hub.analytics}
    />
  );
}

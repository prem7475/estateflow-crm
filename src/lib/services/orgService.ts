import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function getOrganizationForWebhook(): Promise<{ id: string; name: string } | null> {
  // MVP: single-tenant per deployment. The first organization is used for inbound webhooks.
  // Production: map per-organization secret to identify the org.
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("organizations")
    .select("id,name,created_at")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? { id: data.id, name: data.name } : null;
}


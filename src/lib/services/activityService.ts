import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function logActivity(input: {
  organizationId: string;
  leadId?: string | null;
  activityType: string;
  message?: string | null;
  metadata?: Record<string, unknown>;
  createdBy?: string | null;
}) {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("activities").insert({
    organization_id: input.organizationId,
    lead_id: input.leadId ?? null,
    activity_type: input.activityType,
    message: input.message ?? null,
    metadata: input.metadata ?? {},
    created_by: input.createdBy ?? null,
  });
  if (error) throw error;
}


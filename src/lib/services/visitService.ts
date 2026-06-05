import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logActivity } from "@/lib/services/activityService";
import { notify } from "@/lib/services/notificationService";

export async function schedulePropertyVisit(input: {
  organizationId: string;
  propertyId: string;
  leadId?: string | null;
  assignedTo?: string | null;
  scheduledAt: string;
  notes?: string | null;
  createdBy?: string | null;
  visitLatitude?: number | null;
  visitLongitude?: number | null;
}) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("property_visits")
    .insert({
      organization_id: input.organizationId,
      property_id: input.propertyId,
      lead_id: input.leadId ?? null,
      assigned_to: input.assignedTo ?? null,
      scheduled_at: input.scheduledAt,
      notes: input.notes ?? null,
      status: "scheduled",
      visit_latitude: input.visitLatitude ?? null,
      visit_longitude: input.visitLongitude ?? null,
    })
    .select("id")
    .single();
  if (error) throw error;

  await logActivity({
    organizationId: input.organizationId,
    leadId: input.leadId ?? null,
    activityType: "property_visit_scheduled",
    message: "Site visit scheduled.",
    metadata: { propertyId: input.propertyId, scheduledAt: input.scheduledAt, visitId: data.id },
    createdBy: input.createdBy ?? null,
  });

  if (input.assignedTo) {
    await notify({
      organizationId: input.organizationId,
      userId: input.assignedTo,
      type: "site_visit_scheduled",
      title: "Site visit scheduled",
      body: `Visit planned for ${new Date(input.scheduledAt).toLocaleString()}`,
      href: `/properties/${input.propertyId}`,
    });
  }

  return data;
}

export async function completePropertyVisit(input: {
  organizationId: string;
  visitId: string;
  outcome?: string | null;
  notes?: string | null;
  checkedInAt?: string | null;
  checkedOutAt?: string | null;
}) {
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("property_visits")
    .update({
      status: "completed",
      outcome: input.outcome ?? null,
      notes: input.notes ?? null,
      checked_in_at: input.checkedInAt ?? null,
      checked_out_at: input.checkedOutAt ?? null,
    })
    .eq("id", input.visitId)
    .eq("organization_id", input.organizationId);
  if (error) throw error;
}


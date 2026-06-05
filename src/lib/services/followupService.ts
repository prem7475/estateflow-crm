import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logActivity } from "@/lib/services/activityService";
import { notify } from "@/lib/services/notificationService";
import { recordCommunicationEvent } from "@/lib/services/communicationService";

export async function createFollowupTask(input: {
  organizationId: string;
  leadId: string;
  assignedTo?: string | null;
  title: string;
  channel: "whatsapp" | "sms" | "email" | "call";
  dueAt: string;
  priority?: "low" | "medium" | "high" | "urgent";
  message?: string;
  templateKey?: string | null;
  reminderSettings?: Record<string, unknown>;
  createdBy?: string | null;
}) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("followups")
    .insert({
      organization_id: input.organizationId,
      lead_id: input.leadId,
      assigned_to: input.assignedTo ?? null,
      title: input.title,
      channel: input.channel,
      due_at: input.dueAt,
      priority: input.priority ?? "medium",
      message: input.message ?? null,
      template_key: input.templateKey ?? null,
      reminder_settings: input.reminderSettings ?? {},
      status: "due",
    })
    .select("id")
    .single();
  if (error) throw error;

  await logActivity({
    organizationId: input.organizationId,
    leadId: input.leadId,
    activityType: "followup_created",
    message: input.title,
    metadata: { channel: input.channel, dueAt: input.dueAt, priority: input.priority ?? "medium" },
    createdBy: input.createdBy ?? null,
  });

  await recordCommunicationEvent({
    organizationId: input.organizationId,
    leadId: input.leadId,
    channel: input.channel,
    eventType: "followup_created",
    direction: "system",
    body: input.title,
    metadata: { dueAt: input.dueAt, priority: input.priority ?? "medium", templateKey: input.templateKey ?? null },
    actorId: input.createdBy ?? null,
  });

  if (input.assignedTo) {
    await notify({
      organizationId: input.organizationId,
      userId: input.assignedTo,
      type: "followup_due",
      title: "New follow-up scheduled",
      body: `${input.title} is due at ${new Date(input.dueAt).toLocaleString()}`,
      href: "/followups",
    });
  }

  return data.id as string;
}

export async function completeFollowupTask(input: {
  organizationId: string;
  followupId: string;
  leadId: string;
  completedBy?: string | null;
}) {
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("followups")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
      completed_by: input.completedBy ?? null,
    })
    .eq("id", input.followupId)
    .eq("organization_id", input.organizationId);
  if (error) throw error;

  await logActivity({
    organizationId: input.organizationId,
    leadId: input.leadId,
    activityType: "followup_completed",
    message: "Follow-up completed",
    metadata: { followupId: input.followupId },
    createdBy: input.completedBy ?? null,
  });
}

export async function snoozeFollowupTask(input: {
  organizationId: string;
  followupId: string;
  leadId: string;
  dueAt: string;
  completedBy?: string | null;
}) {
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("followups")
    .update({
      status: "snoozed",
      due_at: input.dueAt,
      completed_at: null,
    })
    .eq("id", input.followupId)
    .eq("organization_id", input.organizationId);
  if (error) throw error;

  await logActivity({
    organizationId: input.organizationId,
    leadId: input.leadId,
    activityType: "followup_snoozed",
    message: "Follow-up snoozed",
    metadata: { followupId: input.followupId, dueAt: input.dueAt },
    createdBy: input.completedBy ?? null,
  });
}


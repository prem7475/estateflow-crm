"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth/session";
import { createFollowupSchema, updateFollowupStatusSchema } from "@/lib/communications/validators";
import { createFollowupTask, completeFollowupTask, snoozeFollowupTask } from "@/lib/services/followupService";

export async function createFollowupAction(input: unknown) {
  const profile = await requireProfile();
  const organizationId = profile.organization_id;
  if (!organizationId) throw new Error("Missing organization for current user.");
  const data = createFollowupSchema.parse(input);
  await createFollowupTask({
    organizationId,
    leadId: data.leadId,
    assignedTo: data.assignedTo ?? profile.id,
    title: data.title,
    channel: data.channel,
    dueAt: data.dueAt,
    priority: data.priority,
    message: data.message,
    templateKey: data.templateKey,
    reminderSettings: data.reminderSettings,
    createdBy: profile.id,
  });
  revalidatePath("/followups");
  revalidatePath("/communications");
  return { ok: true };
}

export async function completeFollowupAction(input: unknown) {
  const profile = await requireProfile();
  const organizationId = profile.organization_id;
  if (!organizationId) throw new Error("Missing organization for current user.");
  const data = updateFollowupStatusSchema.parse(input);
  await completeFollowupTask({
    organizationId,
    followupId: data.followupId,
    leadId: data.leadId ?? "",
    completedBy: profile.id,
  });
  revalidatePath("/followups");
  revalidatePath("/communications");
  return { ok: true };
}

export async function snoozeFollowupAction(input: unknown) {
  const profile = await requireProfile();
  const organizationId = profile.organization_id;
  if (!organizationId) throw new Error("Missing organization for current user.");
  const data = updateFollowupStatusSchema.parse(input);
  await snoozeFollowupTask({
    organizationId,
    followupId: data.followupId,
    leadId: data.leadId ?? "",
    dueAt: data.completedAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    completedBy: profile.id,
  });
  revalidatePath("/followups");
  revalidatePath("/communications");
  return { ok: true };
}

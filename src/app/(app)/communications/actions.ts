"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth/session";
import {
  createSequenceSchema,
  createSequenceStepSchema,
  createTemplateSchema,
  sendCommunicationSchema,
} from "@/lib/communications/validators";
import { createSequenceWithSteps, activateSequence } from "@/lib/services/sequenceService";
import { sendEmail } from "@/lib/services/emailService";
import { sendMessage } from "@/lib/services/messageService";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { upsertMessageTemplate } from "@/lib/services/communicationService";

export async function sendCommunicationAction(input: unknown) {
  const profile = await requireProfile();
  const organizationId = profile.organization_id;
  if (!organizationId) throw new Error("Missing organization for current user.");
  const data = sendCommunicationSchema.parse(input);
  const supabase = await createSupabaseServerClient();
  const { data: lead } = await supabase
    .from("leads")
    .select("phone,email,full_name")
    .eq("id", data.leadId)
    .single();

  if (data.channel === "email") {
    const toEmail = data.toEmail ?? lead?.email ?? "";
    if (!toEmail) throw new Error("No email address found for this lead.");
    await sendEmail({
      organizationId,
      leadId: data.leadId,
      agentId: profile.id,
      threadId: data.threadId ?? null,
      toEmail,
      subject: data.subject ?? `EstateFlow update for ${lead?.full_name ?? "lead"}`,
      body: data.body,
    });
  } else {
    const toNumber = data.toNumber ?? lead?.phone ?? "";
    if (!toNumber) throw new Error("No phone number found for this lead.");
    await sendMessage({
      organizationId,
      leadId: data.leadId,
      agentId: profile.id,
      threadId: data.threadId ?? null,
      channel: data.channel,
      toNumber,
      body: data.body,
      subject: data.subject ?? null,
    });
  }

  revalidatePath("/communications");
  revalidatePath(`/leads/${data.leadId}`);
  return { ok: true };
}

export async function saveTemplateAction(input: unknown) {
  const profile = await requireProfile();
  const organizationId = profile.organization_id;
  if (!organizationId) throw new Error("Missing organization for current user.");
  const data = createTemplateSchema.parse(input);
  await upsertMessageTemplate({
    organizationId,
    createdBy: profile.id,
    name: data.name,
    category: data.category,
    channel: data.channel,
    subject: data.subject,
    body: data.body,
    variables: data.variables,
  });
  revalidatePath("/communications");
  return { ok: true };
}

export async function saveSequenceAction(input: unknown) {
  const profile = await requireProfile();
  const organizationId = profile.organization_id;
  if (!organizationId) throw new Error("Missing organization for current user.");
  const data = createSequenceSchema.parse(input);
  const steps = ((input as { steps?: unknown[] }).steps ?? []).map((step) => createSequenceStepSchema.parse(step));
  const sequenceId = await createSequenceWithSteps({
    organizationId,
    createdBy: profile.id,
    name: data.name,
    description: data.description ?? null,
    triggerType: data.triggerType,
    status: data.status,
    steps,
  });
  revalidatePath("/communications");
  return { ok: true, sequenceId };
}

export async function activateSequenceAction(sequenceId: string) {
  const profile = await requireProfile();
  const organizationId = profile.organization_id;
  if (!organizationId) throw new Error("Missing organization for current user.");
  await activateSequence(organizationId, sequenceId);
  revalidatePath("/communications");
  return { ok: true };
}

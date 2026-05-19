"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { startInstantBridgeCall } from "@/lib/services/callService";
import { logActivity } from "@/lib/services/activityService";
import { serverEnv } from "@/lib/env/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendMessage } from "@/lib/services/messageService";
import { sharePropertyToLead } from "@/lib/services/propertyShareService";

async function canMutateLead(leadId: string) {
  const profile = await requireProfile();
  const supabase = await createSupabaseServerClient();
  const { data: lead, error } = await supabase
    .from("leads")
    .select("id,assigned_agent_id,organization_id,full_name,phone,source")
    .eq("id", leadId)
    .single();
  if (error) throw error;

  const isManager = profile.role === "admin" || profile.role === "sales_manager";
  const isAssignedAgent = lead.assigned_agent_id === profile.id;
  if (!isManager && !isAssignedAgent) throw new Error("Forbidden");

  return { profile, lead };
}

export async function addLeadNoteAction(leadId: string, formData: FormData) {
  const note = z.string().min(2).parse(formData.get("note"));
  const { profile, lead } = await canMutateLead(leadId);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("activities").insert({
    organization_id: lead.organization_id,
    lead_id: lead.id,
    activity_type: "note",
    message: note,
    metadata: {},
    created_by: profile.id,
  });
  if (error) throw error;

  revalidatePath(`/leads/${leadId}`);
}

export async function updateLeadStatusAction(leadId: string, formData: FormData) {
  const status = z.string().min(1).parse(formData.get("status"));
  const temperature = z.string().optional().parse(formData.get("temperature") ?? undefined);
  const { profile, lead } = await canMutateLead(leadId);

  const supabase = await createSupabaseServerClient();
  const patch: Record<string, unknown> = { status };
  if (temperature) patch.temperature = temperature;
  const { error } = await supabase.from("leads").update(patch).eq("id", lead.id);
  if (error) throw error;

  await logActivity({
    organizationId: lead.organization_id,
    leadId: lead.id,
    activityType: "lead_updated",
    message: `Status updated to ${status}.`,
    metadata: { status, temperature },
    createdBy: profile.id,
  });

  revalidatePath(`/leads/${leadId}`);
}

export async function scheduleFollowupAction(leadId: string, formData: FormData) {
  const schema = z.object({
    channel: z.enum(["whatsapp", "sms", "email", "call"]).default("call"),
    dueAt: z.string().datetime(),
    message: z.string().optional(),
  });
  const parsed = schema.parse({
    channel: formData.get("channel") ?? "call",
    dueAt: formData.get("dueAt"),
    message: (formData.get("message") as string) || undefined,
  });

  const { lead } = await canMutateLead(leadId);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("followups").insert({
    organization_id: lead.organization_id,
    lead_id: lead.id,
    assigned_to: lead.assigned_agent_id,
    channel: parsed.channel,
    message: parsed.message ?? null,
    due_at: parsed.dueAt,
    status: "due",
  });
  if (error) throw error;

  revalidatePath(`/leads/${leadId}`);
}

export async function triggerInstantCallAction(leadId: string) {
  const { lead, profile } = await canMutateLead(leadId);

  // Use admin client to ensure we can read agent phone.
  const admin = createSupabaseAdminClient();
  const { data: agent, error: agentErr } = await admin
    .from("profiles")
    .select("id,phone,full_name")
    .eq("id", lead.assigned_agent_id)
    .single();
  if (agentErr) throw agentErr;
  if (!agent.phone) throw new Error("Assigned agent has no phone number configured.");

  await startInstantBridgeCall({
    organizationId: lead.organization_id,
    leadId: lead.id,
    leadName: lead.full_name,
    leadPhone: lead.phone,
    sourceLabel: lead.source,
    agentId: agent.id,
    agentPhone: agent.phone,
  });

  await logActivity({
    organizationId: lead.organization_id,
    leadId: lead.id,
    activityType: "instant_call_triggered",
    message: "Instant bridge call triggered.",
    metadata: { dryRun: serverEnv.TWILIO_DRY_RUN },
    createdBy: profile.id,
  });

  revalidatePath(`/leads/${leadId}`);
}

export async function sendWhatsAppFollowupAction(leadId: string, formData: FormData) {
  const { profile, lead } = await canMutateLead(leadId);
  const message = z.string().min(1).parse(formData.get("message"));

  await sendMessage({
    organizationId: lead.organization_id,
    leadId: lead.id,
    agentId: profile.id,
    channel: "whatsapp",
    toNumber: lead.phone,
    body: message,
  });

  await logActivity({
    organizationId: lead.organization_id,
    leadId: lead.id,
    activityType: "followup_sent",
    message: "WhatsApp follow-up sent.",
    metadata: { dryRun: serverEnv.TWILIO_DRY_RUN },
    createdBy: profile.id,
  });

  revalidatePath(`/leads/${leadId}`);
}

export async function sharePropertyAction(leadId: string, formData: FormData) {
  const propertyId = z.string().uuid().parse(formData.get("propertyId"));
  const channel = z.enum(["whatsapp", "sms", "email"]).parse(formData.get("channel") ?? "whatsapp");

  const { profile, lead } = await canMutateLead(leadId);

  await sharePropertyToLead({
    organizationId: lead.organization_id,
    leadId: lead.id,
    leadName: lead.full_name,
    leadPhone: lead.phone,
    leadEmail: null,
    propertyId,
    channel,
    sentByUserId: profile.id,
  });

  revalidatePath(`/leads/${leadId}`);
}

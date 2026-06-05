import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type EnsureThreadInput = {
  organizationId: string;
  leadId?: string | null;
  channel: "whatsapp" | "sms" | "email" | "call" | "note";
  threadKey: string;
  title?: string | null;
  participantName?: string | null;
  participantPhone?: string | null;
  assignedAgentId?: string | null;
  metadata?: Record<string, unknown>;
};

export async function ensureCommunicationThread(input: EnsureThreadInput) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("communication_threads")
    .upsert(
      {
        organization_id: input.organizationId,
        lead_id: input.leadId ?? null,
        channel: input.channel,
        thread_key: input.threadKey,
        title: input.title ?? null,
        participant_name: input.participantName ?? null,
        participant_phone: input.participantPhone ?? null,
        assigned_agent_id: input.assignedAgentId ?? null,
        metadata: input.metadata ?? {},
      },
      { onConflict: "organization_id,thread_key" },
    )
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function recordCommunicationEvent(input: {
  organizationId: string;
  leadId?: string | null;
  threadId?: string | null;
  channel: "whatsapp" | "sms" | "email" | "call" | "note";
  eventType: string;
  direction?: "inbound" | "outbound" | "system";
  status?: string | null;
  body?: string | null;
  subject?: string | null;
  attachments?: Array<Record<string, unknown>>;
  metadata?: Record<string, unknown>;
  actorId?: string | null;
  occurredAt?: string;
}) {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("communication_events").insert({
    organization_id: input.organizationId,
    lead_id: input.leadId ?? null,
    thread_id: input.threadId ?? null,
    channel: input.channel,
    event_type: input.eventType,
    direction: input.direction ?? "system",
    status: input.status ?? null,
    body: input.body ?? null,
    subject: input.subject ?? null,
    attachments: input.attachments ?? [],
    metadata: input.metadata ?? {},
    actor_id: input.actorId ?? null,
    occurred_at: input.occurredAt ?? new Date().toISOString(),
  });
  if (error) throw error;
}

export async function recordMessageLog(input: {
  organizationId: string;
  messageId?: string | null;
  leadId?: string | null;
  threadId?: string | null;
  eventType: "sent" | "delivered" | "opened" | "clicked" | "replied";
  providerEventId?: string | null;
  status?: string | null;
  metadata?: Record<string, unknown>;
  occurredAt?: string;
}) {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("message_logs").insert({
    organization_id: input.organizationId,
    message_id: input.messageId ?? null,
    lead_id: input.leadId ?? null,
    thread_id: input.threadId ?? null,
    event_type: input.eventType,
    provider_event_id: input.providerEventId ?? null,
    status: input.status ?? null,
    metadata: input.metadata ?? {},
    occurred_at: input.occurredAt ?? new Date().toISOString(),
  });
  if (error) throw error;
}

export async function upsertMessageTemplate(input: {
  organizationId: string;
  createdBy?: string | null;
  name: string;
  category: string;
  channel: "whatsapp" | "sms" | "email";
  subject?: string | null;
  body: string;
  variables?: string[];
}) {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("message_templates").upsert(
    {
      organization_id: input.organizationId,
      created_by: input.createdBy ?? null,
      name: input.name,
      category: input.category,
      channel: input.channel,
      subject: input.subject ?? null,
      body: input.body,
      variables: input.variables ?? [],
      is_active: true,
      archived_at: null,
    },
    { onConflict: "organization_id,name" },
  );
  if (error) throw error;
}

export async function saveAutomationSequence(input: {
  organizationId: string;
  createdBy?: string | null;
  name: string;
  description?: string | null;
  triggerType: "manual" | "lead_created" | "lead_status_changed" | "lead_reactivated" | "followup_due";
  status?: "draft" | "active" | "paused" | "archived";
}) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("automation_sequences")
    .insert({
      organization_id: input.organizationId,
      created_by: input.createdBy ?? null,
      name: input.name,
      description: input.description ?? null,
      trigger_type: input.triggerType,
      status: input.status ?? "draft",
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function saveAutomationStep(input: {
  organizationId: string;
  sequenceId: string;
  stepOrder: number;
  stepType: "wait" | "send_whatsapp" | "send_sms" | "send_email" | "create_task" | "notify_manager" | "assign_lead" | "update_stage";
  delayHours?: number;
  channel?: "whatsapp" | "sms" | "email" | null;
  templateId?: string | null;
  title?: string | null;
  body?: string | null;
  condition?: Record<string, unknown>;
}) {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("automation_steps").insert({
    organization_id: input.organizationId,
    sequence_id: input.sequenceId,
    step_order: input.stepOrder,
    step_type: input.stepType,
    delay_hours: input.delayHours ?? 0,
    channel: input.channel ?? null,
    template_id: input.templateId ?? null,
    title: input.title ?? null,
    body: input.body ?? null,
    condition: input.condition ?? {},
  });
  if (error) throw error;
}

export async function startAutomationRun(input: {
  organizationId: string;
  sequenceId: string;
  leadId?: string | null;
  context?: Record<string, unknown>;
  nextRunAt?: string | null;
}) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("automation_runs")
    .insert({
      organization_id: input.organizationId,
      sequence_id: input.sequenceId,
      lead_id: input.leadId ?? null,
      context: input.context ?? {},
      next_run_at: input.nextRunAt ?? null,
      status: "running",
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function fetchCommunicationMetrics(organizationId: string) {
  const admin = createSupabaseAdminClient();
  const { data } = await admin.from("message_logs").select("event_type,metadata").eq("organization_id", organizationId);
  const rows = data ?? [];
  const sent = rows.filter((row) => row.event_type === "sent").length;
  const replied = rows.filter((row) => row.event_type === "replied").length;
  return {
    sent,
    replied,
    responseRate: sent > 0 ? replied / sent : 0,
  };
}


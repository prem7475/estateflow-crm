import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { saveAutomationSequence, saveAutomationStep, startAutomationRun } from "@/lib/services/communicationService";

export async function createSequenceWithSteps(input: {
  organizationId: string;
  createdBy?: string | null;
  name: string;
  description?: string | null;
  triggerType: "manual" | "lead_created" | "lead_status_changed" | "lead_reactivated" | "followup_due";
  status?: "draft" | "active" | "paused" | "archived";
  steps: Array<{
    stepOrder: number;
    stepType: "wait" | "send_whatsapp" | "send_sms" | "send_email" | "create_task" | "notify_manager" | "assign_lead" | "update_stage";
    delayHours?: number;
    channel?: "whatsapp" | "sms" | "email" | null;
    templateId?: string | null;
    title?: string | null;
    body?: string | null;
    condition?: Record<string, unknown>;
  }>;
}) {
  const sequenceId = await saveAutomationSequence({
    organizationId: input.organizationId,
    createdBy: input.createdBy ?? null,
    name: input.name,
    description: input.description ?? null,
    triggerType: input.triggerType,
    status: input.status ?? "draft",
  });

  for (const step of input.steps) {
    await saveAutomationStep({
      organizationId: input.organizationId,
      sequenceId,
      stepOrder: step.stepOrder,
      stepType: step.stepType,
      delayHours: step.delayHours ?? 0,
      channel: step.channel ?? null,
      templateId: step.templateId ?? null,
      title: step.title ?? null,
      body: step.body ?? null,
      condition: step.condition ?? {},
    });
  }

  return sequenceId;
}

export async function activateSequence(organizationId: string, sequenceId: string) {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("automation_sequences").update({ status: "active" }).eq("id", sequenceId).eq("organization_id", organizationId);
  if (error) throw error;
}

export async function createSequenceRun(input: {
  organizationId: string;
  sequenceId: string;
  leadId?: string | null;
  context?: Record<string, unknown>;
  nextRunAt?: string | null;
}) {
  return startAutomationRun({
    organizationId: input.organizationId,
    sequenceId: input.sequenceId,
    leadId: input.leadId ?? null,
    context: input.context ?? {},
    nextRunAt: input.nextRunAt ?? null,
  });
}


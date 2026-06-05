"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { pickAgentForNewLead } from "@/lib/services/leadAssignmentService";
import { startInstantBridgeCall } from "@/lib/services/callService";
import { logActivity } from "@/lib/services/activityService";
import { notify } from "@/lib/services/notificationService";

export async function startBridgeAction(formData: FormData) {
  const profile = await requireProfile();
  const leadId = String(formData.get("leadId") ?? "").trim();
  if (!leadId) throw new Error("Choose a lead before starting a bridge call.");

  const admin = createSupabaseAdminClient();
  const { data: lead, error } = await admin
    .from("leads")
    .select(
      "id,organization_id,full_name,phone,source,temperature,status,preferred_location,interested_property_type,budget_min,budget_max,assigned_agent_id,assigned_agent:profiles(id,full_name,phone,role)",
    )
    .eq("id", leadId)
    .single();
  if (error || !lead) throw new Error("Lead not found.");

  const assignedAgent = (lead as unknown as {
    assigned_agent?: { id: string; full_name: string | null; phone: string | null; role: string | null } | null;
  }).assigned_agent ?? null;
  const fallbackAgent = await pickAgentForNewLead({ organizationId: profile.organization_id!, mode: "round_robin" });
  const agent = assignedAgent?.phone ? assignedAgent : fallbackAgent;

  if (!agent?.phone) throw new Error("No reachable agent phone number is configured.");

  const result = await startInstantBridgeCall({
    organizationId: profile.organization_id!,
    leadId: lead.id,
    leadName: lead.full_name,
    leadPhone: lead.phone,
    sourceLabel: lead.source,
    agentId: agent.id,
    agentPhone: agent.phone,
  });

  await logActivity({
    organizationId: profile.organization_id!,
    leadId: lead.id,
    activityType: "instant_bridge_call_started",
    message: `Bridge call started for ${lead.full_name}.`,
    metadata: { callId: result.callId, dryRun: result.dryRun, conferenceSid: result.conferenceSid },
    createdBy: profile.id,
  });

  await notify({
    organizationId: profile.organization_id!,
    userId: agent.id,
    type: "new_lead",
    title: "Bridge call started",
    body: `${lead.full_name} (${lead.phone})`,
    href: `/calls?leadId=${lead.id}`,
  });

  revalidatePath("/calls");
  revalidatePath(`/leads/${lead.id}`);
}

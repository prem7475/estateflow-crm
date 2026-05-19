"use server";

import { redirect } from "next/navigation";
import { createLeadSchema, leadSourceSchema, propertyTypeSchema } from "@/lib/validators/leads";
import { requireProfile } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { pickAgentForNewLead } from "@/lib/services/leadAssignmentService";
import { logActivity } from "@/lib/services/activityService";
import { notify } from "@/lib/services/notificationService";
import { startInstantBridgeCall } from "@/lib/services/callService";
import { serverEnv } from "@/lib/env/server";

export async function createLeadAction(formData: FormData) {
  const profile = await requireProfile();
  const parsed = createLeadSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    email: formData.get("email") ?? undefined,
    source: formData.get("source") ?? "manual",
    propertyType: formData.get("propertyType") ?? undefined,
    budgetMin: formData.get("budgetMin") ?? undefined,
    budgetMax: formData.get("budgetMax") ?? undefined,
    preferredLocation: formData.get("preferredLocation") ?? undefined,
    notes: formData.get("notes") ?? undefined,
    nextFollowUpAt: formData.get("nextFollowUpAt") || undefined,
  });
  if (!parsed.success) throw new Error("Invalid lead input.");

  const admin = createSupabaseAdminClient();
  const agent = await pickAgentForNewLead({ organizationId: profile.organization_id!, mode: "round_robin" });

  const source = leadSourceSchema.parse(parsed.data.source);
  const propertyType = parsed.data.propertyType ? propertyTypeSchema.parse(parsed.data.propertyType) : null;

  const { data: lead, error: leadErr } = await admin
    .from("leads")
    .insert({
      organization_id: profile.organization_id,
      full_name: parsed.data.fullName,
      phone: parsed.data.phone,
      email: parsed.data.email ?? null,
      source,
      interested_property_type: propertyType,
      budget_min: parsed.data.budgetMin ?? null,
      budget_max: parsed.data.budgetMax ?? null,
      preferred_location: parsed.data.preferredLocation ?? null,
      notes: parsed.data.notes ?? null,
      next_follow_up_at: parsed.data.nextFollowUpAt ?? null,
      status: "new",
      temperature: "cold",
      assigned_agent_id: agent?.id ?? profile.id, // fallback to creator
    })
    .select("id,full_name,phone,assigned_agent_id")
    .single();
  if (leadErr) throw new Error(leadErr.message);

  await logActivity({
    organizationId: profile.organization_id!,
    leadId: lead.id,
    activityType: "lead_created",
    message: "Lead created.",
    metadata: { source: "manual" },
    createdBy: profile.id,
  });

  await notify({
    organizationId: profile.organization_id!,
    userId: lead.assigned_agent_id,
    type: "lead_assigned",
    title: "New lead assigned",
    body: `${lead.full_name} (${lead.phone})`,
    href: `/leads/${lead.id}`,
  });

  // Trigger instant bridge call (best-effort).
  if (agent?.phone) {
    await startInstantBridgeCall({
      organizationId: profile.organization_id!,
      leadId: lead.id,
      leadName: lead.full_name,
      leadPhone: lead.phone,
      sourceLabel: "Manual",
      agentId: agent.id,
      agentPhone: agent.phone,
    });
    await logActivity({
      organizationId: profile.organization_id!,
      leadId: lead.id,
      activityType: "instant_call_triggered",
      message: "Instant bridge call triggered.",
      metadata: { dryRun: serverEnv.TWILIO_DRY_RUN },
      createdBy: profile.id,
    });
  }

  redirect(`/leads/${lead.id}`);
}

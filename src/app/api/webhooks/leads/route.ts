import { NextResponse } from "next/server";
import { serverEnv } from "@/lib/env/server";
import { leadWebhookSchema, leadSourceSchema, propertyTypeSchema } from "@/lib/validators/leads";
import { getOrganizationForWebhook } from "@/lib/services/orgService";
import { pickAgentForNewLead } from "@/lib/services/leadAssignmentService";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logActivity } from "@/lib/services/activityService";
import { notify } from "@/lib/services/notificationService";
import { startInstantBridgeCall } from "@/lib/services/callService";

export async function POST(request: Request) {
  try {
    const secretHeader = request.headers.get("x-estateflow-webhook-secret") ?? "";
    if (serverEnv.LEAD_WEBHOOK_SECRET && secretHeader !== serverEnv.LEAD_WEBHOOK_SECRET) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const json = await request.json().catch(() => null);
    const parsed = leadWebhookSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
    }

    const org = await getOrganizationForWebhook();
    if (!org) return NextResponse.json({ ok: false, error: "No organization configured" }, { status: 409 });

    const source = leadSourceSchema.parse(parsed.data.source ?? "other");
    const propertyType = parsed.data.propertyType ? propertyTypeSchema.parse(parsed.data.propertyType) : null;

    const admin = createSupabaseAdminClient();
    const agent = await pickAgentForNewLead({ organizationId: org.id, mode: "round_robin" });

    const { data: lead, error: leadErr } = await admin
      .from("leads")
      .insert({
        organization_id: org.id,
        full_name: parsed.data.fullName,
        phone: parsed.data.phone,
        email: parsed.data.email ?? null,
        source,
        interested_property_type: propertyType,
        budget_min: parsed.data.budgetMin ?? null,
        budget_max: parsed.data.budgetMax ?? null,
        preferred_location: parsed.data.preferredLocation ?? null,
        notes: parsed.data.notes ?? null,
        status: "new",
        temperature: "cold",
        assigned_agent_id: agent?.id ?? null,
      })
      .select("id,full_name,phone,source,assigned_agent_id,organization_id")
      .single();
    if (leadErr) throw leadErr;

    await logActivity({
      organizationId: org.id,
      leadId: lead.id,
      activityType: "lead_intake_webhook",
      message: `New lead from ${parsed.data.source ?? "Webhook"} assigned.`,
      metadata: { rawSource: parsed.data.source, payload: parsed.data },
      createdBy: null,
    });

    await notify({
      organizationId: org.id,
      userId: agent?.id ?? null,
      type: "lead_assigned",
      title: "New lead assigned",
      body: `${lead.full_name} (${lead.phone})`,
      href: `/leads/${lead.id}`,
    });

    // Trigger instant bridge call (best-effort)
    if (agent?.phone) {
      await startInstantBridgeCall({
        organizationId: org.id,
        leadId: lead.id,
        leadName: lead.full_name,
        leadPhone: lead.phone,
        sourceLabel: parsed.data.source ?? "Webhook",
        agentId: agent.id,
        agentPhone: agent.phone,
      });
      await logActivity({
        organizationId: org.id,
        leadId: lead.id,
        activityType: "instant_call_triggered",
        message: "Instant bridge call triggered.",
        metadata: { dryRun: serverEnv.TWILIO_DRY_RUN },
        createdBy: null,
      });
    } else {
      await admin.from("leads").update({ status: "call_pending" }).eq("id", lead.id);
      await logActivity({
        organizationId: org.id,
        leadId: lead.id,
        activityType: "call_pending",
        message: "No agent phone configured; call pending.",
        metadata: {},
      });
    }

    return NextResponse.json({ ok: true, leadId: lead.id, assignedAgentId: agent?.id ?? null });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}


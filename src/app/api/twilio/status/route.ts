import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { pickNextAgentAfter } from "@/lib/services/leadAssignmentService";
import { notify } from "@/lib/services/notificationService";
import { startInstantBridgeCall } from "@/lib/services/callService";
import { logActivity } from "@/lib/services/activityService";
import { verifyTwilioWebhook } from "@/lib/calling/twilio";

export async function POST(request: Request) {
  const url = new URL(request.url);
  const callId = url.searchParams.get("callId");
  const leg = url.searchParams.get("leg") ?? "unknown";
  if (!callId) return NextResponse.json({ ok: false }, { status: 400 });

  const form = await request.clone().formData();
  if (!(await verifyTwilioWebhook(request, Object.fromEntries(form.entries())))) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();
  const { data: callRow } = await admin.from("calls").select("organization_id,lead_id,agent_id,conference_sid").eq("id", callId).maybeSingle();
  const organizationId = String(url.searchParams.get("orgId") ?? callRow?.organization_id ?? "");
  const callStatus = String(form.get("CallStatus") ?? "");
  const callSid = String(form.get("CallSid") ?? "");
  const callDuration = Number(form.get("CallDuration") ?? 0);
  const conferenceSid = String(form.get("ConferenceSid") ?? "");

  const patch: Record<string, unknown> = {
    status: callStatus || "unknown",
    live_state:
      callStatus === "answered" ? "bridged" : callStatus === "in-progress" ? "connecting" : callStatus || "unknown",
  };
  if (leg === "agent" && callSid && callSid !== "null") patch.call_sid = callSid;
  if (Number.isFinite(callDuration) && callDuration > 0) patch.duration_seconds = callDuration;
  if (callStatus === "completed") patch.ended_at = new Date().toISOString();

  await admin.from("calls").update(patch).eq("id", callId);
  if (organizationId && conferenceSid) {
    await admin
      .from("call_conferences")
      .upsert(
        {
          organization_id: organizationId,
          call_id: callId,
          conference_sid: conferenceSid,
          status: callStatus || "unknown",
          participant_count: Number(form.get("Participants") ?? form.get("ParticipantCount") ?? 0) || 0,
          ended_at: callStatus === "completed" ? new Date().toISOString() : null,
          metadata: { callStatus, leg, callSid },
        },
        { onConflict: "call_id" },
      );
  }
  if (organizationId) {
    await admin.from("call_events").insert({
      organization_id: organizationId,
      call_id: callId,
      event_type: `twilio_${leg}_status`,
      payload: { callStatus, callSid, callDuration, conferenceSid },
    });
  }

  const failStatuses = new Set(["no-answer", "busy", "failed", "canceled"]);
  if (leg === "agent" && failStatuses.has(callStatus)) {
    if (callRow?.lead_id && callRow.agent_id) {
      const { data: lead } = await admin
        .from("leads")
        .select("id,full_name,phone,source,organization_id")
        .eq("id", callRow.lead_id)
        .single();
      if (lead) {
        const next = await pickNextAgentAfter({
          organizationId: lead.organization_id,
          afterAgentId: callRow.agent_id,
        });

        if (next?.phone) {
          await admin.from("leads").update({ assigned_agent_id: next.id }).eq("id", lead.id);
          await logActivity({
            organizationId: lead.organization_id,
            leadId: lead.id,
            activityType: "agent_no_answer_retry",
            message: `Agent missed call; retrying with next agent.`,
            metadata: { previousAgentId: callRow.agent_id, nextAgentId: next.id, status: callStatus },
            createdBy: null,
          });
          await notify({
            organizationId: lead.organization_id,
            userId: next.id,
            type: "lead_assigned",
            title: "New lead retry assigned",
            body: `${lead.full_name} (${lead.phone})`,
            href: `/leads/${lead.id}`,
          });
          await startInstantBridgeCall({
            organizationId: lead.organization_id,
            leadId: lead.id,
            leadName: lead.full_name,
            leadPhone: lead.phone,
            sourceLabel: lead.source,
            agentId: next.id,
            agentPhone: next.phone,
          });
        } else {
          await admin.from("leads").update({ status: "call_pending" }).eq("id", lead.id);
          await logActivity({
            organizationId: lead.organization_id,
            leadId: lead.id,
            activityType: "call_pending",
            message: "All agents missed call or no phone configured. Call pending.",
            metadata: { status: callStatus },
            createdBy: null,
          });
          // notify a manager/admin
          const { data: manager } = await admin
            .from("profiles")
            .select("id")
            .eq("organization_id", lead.organization_id)
            .in("role", ["sales_manager", "admin"])
            .order("created_at", { ascending: true })
            .limit(1)
            .maybeSingle();
          await notify({
            organizationId: lead.organization_id,
            userId: manager?.id ?? null,
            type: "missed_lead_call",
            title: "Lead call pending",
            body: `${lead.full_name} (${lead.phone})`,
            href: `/leads/${lead.id}`,
          });
        }
      }
    }
  }

  return NextResponse.json({ ok: true });
}

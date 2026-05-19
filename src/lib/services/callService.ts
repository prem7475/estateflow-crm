import "server-only";
import twilio from "twilio";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { serverEnv } from "@/lib/env/server";

export type StartBridgeCallInput = {
  organizationId: string;
  leadId: string;
  leadName: string;
  leadPhone: string;
  sourceLabel?: string;
  agentId: string;
  agentPhone: string;
};

export type StartBridgeCallResult = {
  callId: string;
  dryRun: boolean;
  conferenceSid?: string | null;
  agentCallSid?: string | null;
};

function canUseTwilio() {
  return Boolean(serverEnv.TWILIO_ACCOUNT_SID && serverEnv.TWILIO_AUTH_TOKEN && serverEnv.TWILIO_FROM_NUMBER);
}

export async function startInstantBridgeCall(input: StartBridgeCallInput): Promise<StartBridgeCallResult> {
  const admin = createSupabaseAdminClient();

  const shouldDryRun = serverEnv.TWILIO_DRY_RUN || !canUseTwilio();
  if (shouldDryRun) {
    const startedAt = new Date().toISOString();
    const endedAt = new Date(Date.now() + 25_000).toISOString();
    const { data: callRow, error } = await admin
      .from("calls")
      .insert({
        organization_id: input.organizationId,
        lead_id: input.leadId,
        agent_id: input.agentId,
        status: "dry_run_completed",
        duration_seconds: 25,
        started_at: startedAt,
        ended_at: endedAt,
        outcome: "dry_run_connected",
      })
      .select("id")
      .single();
    if (error) throw error;

    return { callId: callRow.id, dryRun: true, conferenceSid: null, agentCallSid: null };
  }

  const baseUrl = serverEnv.TWILIO_PUBLIC_VOICE_BASE_URL;
  if (!baseUrl) throw new Error("Missing TWILIO_PUBLIC_VOICE_BASE_URL for production Twilio webhooks.");

  const client = twilio(serverEnv.TWILIO_ACCOUNT_SID!, serverEnv.TWILIO_AUTH_TOKEN!);

  // We create a call log first, then pass its id to Twilio so subsequent webhooks can update it.
  const { data: callRow, error: callErr } = await admin
    .from("calls")
    .insert({
      organization_id: input.organizationId,
      lead_id: input.leadId,
      agent_id: input.agentId,
      status: "queued",
      started_at: new Date().toISOString(),
      outcome: null,
    })
    .select("id")
    .single();
  if (callErr) throw callErr;

  const voiceUrl = new URL("/api/twilio/voice/agent", baseUrl);
  voiceUrl.searchParams.set("callId", callRow.id);
  voiceUrl.searchParams.set("leadPhone", input.leadPhone);
  voiceUrl.searchParams.set("leadName", input.leadName);
  voiceUrl.searchParams.set("source", input.sourceLabel ?? "");
  voiceUrl.searchParams.set("orgId", input.organizationId);
  voiceUrl.searchParams.set("agentId", input.agentId);

  const statusUrl = new URL("/api/twilio/status", baseUrl);
  statusUrl.searchParams.set("callId", callRow.id);
  statusUrl.searchParams.set("leg", "agent");

  const agentCall = await client.calls.create({
    to: input.agentPhone,
    from: serverEnv.TWILIO_FROM_NUMBER!,
    url: voiceUrl.toString(),
    statusCallback: statusUrl.toString(),
    statusCallbackEvent: ["initiated", "ringing", "answered", "completed"],
  });

  await admin.from("calls").update({ call_sid: agentCall.sid }).eq("id", callRow.id);

  return { callId: callRow.id, dryRun: false, conferenceSid: null, agentCallSid: agentCall.sid };
}

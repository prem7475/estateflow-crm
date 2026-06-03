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
    const conferenceSid = `ef_${crypto.randomUUID()}`;
    const { data: callRow, error } = await admin
      .from("calls")
      .insert({
        organization_id: input.organizationId,
        lead_id: input.leadId,
        agent_id: input.agentId,
        status: "dry_run_completed",
        live_state: "completed",
        duration_seconds: 25,
        started_at: startedAt,
        ended_at: endedAt,
        outcome: "dry_run_connected",
        conference_sid: conferenceSid,
        recording_status: "dry_run",
      })
      .select("id")
      .single();
    if (error) throw error;

    await admin
      .from("call_conferences")
      .upsert(
        {
          organization_id: input.organizationId,
          call_id: callRow.id,
          conference_sid: conferenceSid,
          status: "completed",
          participant_count: 2,
          started_at: startedAt,
          ended_at: endedAt,
          transcript_status: "dry_run",
          metadata: {
            dryRun: true,
            sourceLabel: input.sourceLabel ?? null,
            leadPhone: input.leadPhone,
            agentPhone: input.agentPhone,
          },
        },
        { onConflict: "call_id" },
      );
    await admin.from("call_queue").insert({
      organization_id: input.organizationId,
      lead_id: input.leadId,
      assigned_agent_id: input.agentId,
      call_id: callRow.id,
      queue_state: "dry_run_completed",
      priority: 100,
      retry_count: 0,
      source_label: input.sourceLabel ?? null,
      last_error: null,
      next_retry_at: null,
    });

    return { callId: callRow.id, dryRun: true, conferenceSid, agentCallSid: null };
  }

  const baseUrl = serverEnv.TWILIO_PUBLIC_VOICE_BASE_URL;
  if (!baseUrl) throw new Error("Missing TWILIO_PUBLIC_VOICE_BASE_URL for production Twilio webhooks.");

  const client = twilio(serverEnv.TWILIO_ACCOUNT_SID!, serverEnv.TWILIO_AUTH_TOKEN!);
  const conferenceSid = `ef_${crypto.randomUUID()}`;

  // We create a call log first, then pass its id to Twilio so subsequent webhooks can update it.
  const { data: callRow, error: callErr } = await admin
    .from("calls")
    .insert({
      organization_id: input.organizationId,
      lead_id: input.leadId,
      agent_id: input.agentId,
      status: "queued",
      live_state: "ringing",
      conference_sid: conferenceSid,
      recording_status: serverEnv.TWILIO_RECORD_CALLS ? "pending" : "not_requested",
      started_at: new Date().toISOString(),
      outcome: null,
    })
    .select("id")
    .single();
  if (callErr) throw callErr;

  await admin
    .from("call_conferences")
    .upsert(
      {
        organization_id: input.organizationId,
        call_id: callRow.id,
        conference_sid: conferenceSid,
        status: "dialing_agent",
        participant_count: 0,
        transcript_status: "pending",
        metadata: {
          sourceLabel: input.sourceLabel ?? null,
          leadPhone: input.leadPhone,
          leadName: input.leadName,
          agentPhone: input.agentPhone,
          agentId: input.agentId,
        },
      },
      { onConflict: "call_id" },
    );
  await admin.from("call_queue").insert({
    organization_id: input.organizationId,
    lead_id: input.leadId,
    assigned_agent_id: input.agentId,
    call_id: callRow.id,
    queue_state: "dialing_agent",
    priority: 100,
    retry_count: 0,
    source_label: input.sourceLabel ?? null,
    last_error: null,
    next_retry_at: null,
  });
  await admin.from("call_events").insert({
    organization_id: input.organizationId,
    call_id: callRow.id,
    event_type: "bridge_requested",
    payload: { leadPhone: input.leadPhone, agentPhone: input.agentPhone, sourceLabel: input.sourceLabel ?? null },
  });

  const voiceUrl = new URL("/api/twilio/voice/agent", baseUrl);
  voiceUrl.searchParams.set("callId", callRow.id);
  voiceUrl.searchParams.set("conferenceSid", conferenceSid);
  voiceUrl.searchParams.set("leadPhone", input.leadPhone);
  voiceUrl.searchParams.set("leadName", input.leadName);
  voiceUrl.searchParams.set("source", input.sourceLabel ?? "");
  voiceUrl.searchParams.set("orgId", input.organizationId);
  voiceUrl.searchParams.set("agentId", input.agentId);

  const statusUrl = new URL("/api/twilio/status", baseUrl);
  statusUrl.searchParams.set("callId", callRow.id);
  statusUrl.searchParams.set("leg", "agent");

  const recordingUrl = new URL("/api/twilio/recording", baseUrl);
  recordingUrl.searchParams.set("callId", callRow.id);
  recordingUrl.searchParams.set("orgId", input.organizationId);

  const agentCall = await client.calls.create({
    to: input.agentPhone,
    from: serverEnv.TWILIO_FROM_NUMBER!,
    url: voiceUrl.toString(),
    statusCallback: statusUrl.toString(),
    statusCallbackEvent: ["initiated", "ringing", "answered", "completed"],
    recordingStatusCallback: recordingUrl.toString(),
    recordingStatusCallbackEvent: ["completed"],
    record: serverEnv.TWILIO_RECORD_CALLS ? true : undefined,
  });

  await admin
    .from("calls")
    .update({ call_sid: agentCall.sid, status: "ringing", live_state: "ringing" })
    .eq("id", callRow.id);
  await admin.from("call_events").insert({
    organization_id: input.organizationId,
    call_id: callRow.id,
    event_type: "agent_dial_started",
    payload: { agentCallSid: agentCall.sid },
  });

  return { callId: callRow.id, dryRun: false, conferenceSid, agentCallSid: agentCall.sid };
}

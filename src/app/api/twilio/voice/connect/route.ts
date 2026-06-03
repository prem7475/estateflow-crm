import twilio from "twilio";
import { serverEnv } from "@/lib/env/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { buildTwimlResponse, verifyTwilioWebhook } from "@/lib/calling/twilio";

function canUseTwilio() {
  return Boolean(serverEnv.TWILIO_ACCOUNT_SID && serverEnv.TWILIO_AUTH_TOKEN && serverEnv.TWILIO_FROM_NUMBER);
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const callId = url.searchParams.get("callId");
  const conferenceSid = url.searchParams.get("conferenceSid") ?? `ef_${callId}`;
  const leadPhone = url.searchParams.get("leadPhone");
  const orgId = url.searchParams.get("orgId");

  const form = await request.clone().formData().catch(() => new FormData());
  const payload = Object.fromEntries(form.entries());
  if (!(await verifyTwilioWebhook(request, payload))) {
    return buildTwimlResponse(`<Response><Say>Unauthorized request.</Say><Hangup/></Response>`);
  }

  if (!callId || !leadPhone || !orgId) return buildTwimlResponse(`<Response><Say>Invalid call.</Say><Hangup/></Response>`);

  const admin = createSupabaseAdminClient();

  if (!canUseTwilio()) {
    await admin
      .from("call_conferences")
      .upsert(
        {
          organization_id: orgId,
          call_id: callId,
          conference_sid: conferenceSid,
          status: "simulated",
          participant_count: 1,
          started_at: new Date().toISOString(),
          transcript_status: "dry_run",
          metadata: { simulated: true },
        },
        { onConflict: "call_id" },
      );
    await admin.from("calls").update({ conference_sid: conferenceSid, status: "bridged", live_state: "bridged" }).eq("id", callId);
    return buildTwimlResponse(`<Response><Say>Twilio is not configured.</Say><Hangup/></Response>`);
  }

  await admin.from("calls").update({ conference_sid: conferenceSid, status: "connecting", live_state: "connecting" }).eq("id", callId);
  await admin
    .from("call_conferences")
    .upsert(
      {
        organization_id: orgId,
        call_id: callId,
        conference_sid: conferenceSid,
        status: "connecting",
        participant_count: 1,
        started_at: new Date().toISOString(),
        transcript_status: "pending",
        metadata: { stage: "connect", leadPhone },
      },
      { onConflict: "call_id" },
    );
  await admin.from("call_events").insert({
    organization_id: orgId,
    call_id: callId,
    event_type: "conference_connect_started",
    payload: { conferenceName, leadPhone },
  });

  const baseUrl = serverEnv.TWILIO_PUBLIC_VOICE_BASE_URL ?? "http://localhost:3000";
  const leadUrl = new URL("/api/twilio/voice/lead", baseUrl);
  leadUrl.searchParams.set("callId", callId);
  leadUrl.searchParams.set("conference", conferenceName);

  const statusUrl = new URL("/api/twilio/status", baseUrl);
  statusUrl.searchParams.set("callId", callId);
  statusUrl.searchParams.set("leg", "lead");

  const recordingUrl = new URL("/api/twilio/recording", baseUrl);
  recordingUrl.searchParams.set("callId", callId);
  recordingUrl.searchParams.set("orgId", orgId);

  const conferenceStatusUrl = new URL("/api/twilio/conference", baseUrl);
  conferenceStatusUrl.searchParams.set("callId", callId);
  conferenceStatusUrl.searchParams.set("orgId", orgId);
  conferenceStatusUrl.searchParams.set("conferenceSid", conferenceSid);

  const client = twilio(serverEnv.TWILIO_ACCOUNT_SID!, serverEnv.TWILIO_AUTH_TOKEN!);
  await client.calls.create({
    to: leadPhone,
    from: serverEnv.TWILIO_FROM_NUMBER!,
    url: leadUrl.toString(),
    statusCallback: statusUrl.toString(),
    statusCallbackEvent: ["initiated", "ringing", "answered", "completed"],
    recordingStatusCallback: recordingUrl.toString(),
    recordingStatusCallbackEvent: ["completed"],
    record: serverEnv.TWILIO_RECORD_CALLS ? true : undefined,
  });

  return buildTwimlResponse(`
<Response>
  <Say>Connecting you now.</Say>
  <Dial>
    <Conference
      startConferenceOnEnter="true"
      endConferenceOnExit="true"
      statusCallback="${conferenceStatusUrl.toString()}"
      statusCallbackEvent="start end join leave"
    >${conferenceSid}</Conference>
  </Dial>
</Response>`.trim());
}

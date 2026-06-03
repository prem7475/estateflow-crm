import { buildTwimlResponse, verifyTwilioWebhook } from "@/lib/calling/twilio";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const form = await request.clone().formData().catch(() => new FormData());
  const payload = Object.fromEntries(form.entries());
  if (!(await verifyTwilioWebhook(request, payload))) {
    return buildTwimlResponse(`<Response><Say>Unauthorized request.</Say><Hangup/></Response>`);
  }

  const conferenceSid = String(form.get("ConferenceSid") ?? "");
  const conferenceStatus = String(form.get("ConferenceStatus") ?? form.get("CallStatus") ?? "unknown");
  const callSid = String(form.get("CallSid") ?? "");
  const participantCount = Number(form.get("Participants") ?? form.get("ParticipantCount") ?? 0) || 0;
  const callId = new URL(request.url).searchParams.get("callId");
  const orgId = new URL(request.url).searchParams.get("orgId");

  if (!conferenceSid || !callId || !orgId) {
    return buildTwimlResponse(`<Response><Say>Invalid conference event.</Say><Hangup/></Response>`);
  }

  const admin = createSupabaseAdminClient();
  await admin
    .from("call_conferences")
    .upsert(
      {
        organization_id: orgId,
        call_id: callId,
        conference_sid: conferenceSid,
        status: conferenceStatus,
        participant_count: participantCount,
        started_at: conferenceStatus === "in-progress" ? new Date().toISOString() : null,
        ended_at: conferenceStatus === "completed" || conferenceStatus === "ended" ? new Date().toISOString() : null,
        metadata: { callSid, conferenceStatus },
      },
      { onConflict: "call_id" },
    );
  await admin.from("call_events").insert({
    organization_id: orgId,
    call_id: callId,
    event_type: "conference_status",
    payload: { conferenceSid, conferenceStatus, participantCount, callSid },
  });
  if (conferenceStatus === "completed" || conferenceStatus === "ended") {
    await admin.from("calls").update({ status: "completed", live_state: "completed", ended_at: new Date().toISOString() }).eq("id", callId);
  }

  return buildTwimlResponse(`<Response><Say>Conference event received.</Say></Response>`);
}

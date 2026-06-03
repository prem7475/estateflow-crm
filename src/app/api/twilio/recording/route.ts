import { buildTwimlResponse, verifyTwilioWebhook } from "@/lib/calling/twilio";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const form = await request.clone().formData().catch(() => new FormData());
  const payload = Object.fromEntries(form.entries());
  if (!(await verifyTwilioWebhook(request, payload))) {
    return buildTwimlResponse(`<Response><Say>Unauthorized request.</Say><Hangup/></Response>`);
  }

  const callId = new URL(request.url).searchParams.get("callId");
  const orgId = new URL(request.url).searchParams.get("orgId");
  const recordingSid = String(form.get("RecordingSid") ?? "");
  const recordingUrl = String(form.get("RecordingUrl") ?? "");
  const recordingDuration = Number(form.get("RecordingDuration") ?? 0) || null;

  if (!callId || !orgId || !recordingSid) {
    return buildTwimlResponse(`<Response><Say>Invalid recording event.</Say><Hangup/></Response>`);
  }

  const admin = createSupabaseAdminClient();
  await admin
    .from("call_recordings")
    .upsert(
      {
        organization_id: orgId,
        call_id: callId,
        recording_sid: recordingSid,
        url: recordingUrl || null,
        duration_seconds: recordingDuration,
        transcription_status: "pending",
      },
      { onConflict: "call_id" },
    );
  await admin.from("calls").update({ recording_url: recordingUrl || null, recording_status: "ready" }).eq("id", callId);
  await admin.from("call_events").insert({
    organization_id: orgId,
    call_id: callId,
    event_type: "recording_available",
    payload: { recordingSid, recordingUrl, recordingDuration },
  });

  return buildTwimlResponse(`<Response><Say>Recording stored.</Say></Response>`);
}

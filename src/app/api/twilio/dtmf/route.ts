import { buildTwimlResponse, verifyTwilioWebhook, escapeXml } from "@/lib/calling/twilio";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { serverEnv } from "@/lib/env/server";

export async function POST(request: Request) {
  const url = new URL(request.url);
  const callId = url.searchParams.get("callId");
  const conferenceSid = url.searchParams.get("conferenceSid");
  const leadPhone = url.searchParams.get("leadPhone");
  const leadName = url.searchParams.get("leadName") ?? "the lead";
  const source = url.searchParams.get("source") ?? "unknown source";
  const orgId = url.searchParams.get("orgId");
  const agentId = url.searchParams.get("agentId");

  const form = await request.clone().formData().catch(() => new FormData());
  const payload = Object.fromEntries(form.entries());
  if (!(await verifyTwilioWebhook(request, payload))) {
    return buildTwimlResponse(`<Response><Say>Unauthorized request.</Say><Hangup/></Response>`);
  }

  const digits = String(form.get("Digits") ?? "").trim();
  if (!callId || !leadPhone || !orgId || !agentId) {
    return buildTwimlResponse(`<Response><Say>Invalid bridge request.</Say><Hangup/></Response>`);
  }

  const admin = createSupabaseAdminClient();
  await admin.from("call_events").insert({
    organization_id: orgId,
    call_id: callId,
    event_type: "dtmf_received",
    payload: { digits, leadName, source, agentId, conferenceSid },
  });

  if (!digits) {
    return buildTwimlResponse(`<Response><Say>No confirmation received.</Say><Hangup/></Response>`);
  }

  const connectUrl = new URL("/api/twilio/voice/connect", serverEnv.TWILIO_PUBLIC_VOICE_BASE_URL ?? "http://localhost:3000");
  connectUrl.searchParams.set("callId", callId);
  if (conferenceSid) connectUrl.searchParams.set("conferenceSid", conferenceSid);
  connectUrl.searchParams.set("leadPhone", leadPhone);
  connectUrl.searchParams.set("leadName", leadName);
  connectUrl.searchParams.set("source", source);
  connectUrl.searchParams.set("orgId", orgId);
  connectUrl.searchParams.set("agentId", agentId);

  return buildTwimlResponse(`
<Response>
  <Say>Connecting you now.</Say>
  <Redirect method="POST">${escapeXml(connectUrl.toString())}</Redirect>
</Response>`.trim());
}

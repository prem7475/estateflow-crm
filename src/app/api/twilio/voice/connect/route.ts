import { NextResponse } from "next/server";
import twilio from "twilio";
import { serverEnv } from "@/lib/env/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function twiml(xml: string) {
  return new NextResponse(xml, {
    headers: { "Content-Type": "text/xml; charset=utf-8" },
  });
}

function canUseTwilio() {
  return Boolean(serverEnv.TWILIO_ACCOUNT_SID && serverEnv.TWILIO_AUTH_TOKEN && serverEnv.TWILIO_FROM_NUMBER);
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const callId = url.searchParams.get("callId");
  const leadPhone = url.searchParams.get("leadPhone");
  const orgId = url.searchParams.get("orgId");

  if (!callId || !leadPhone || !orgId) return twiml(`<Response><Say>Invalid call.</Say><Hangup/></Response>`);

  const conferenceName = `ef_${callId}`;

  if (!canUseTwilio()) {
    return twiml(`<Response><Say>Twilio is not configured.</Say><Hangup/></Response>`);
  }

  const admin = createSupabaseAdminClient();
  await admin.from("calls").update({ conference_sid: conferenceName, status: "connecting" }).eq("id", callId);

  const baseUrl = serverEnv.TWILIO_PUBLIC_VOICE_BASE_URL ?? "http://localhost:3000";
  const leadUrl = new URL("/api/twilio/voice/lead", baseUrl);
  leadUrl.searchParams.set("callId", callId);
  leadUrl.searchParams.set("conference", conferenceName);

  const statusUrl = new URL("/api/twilio/status", baseUrl);
  statusUrl.searchParams.set("callId", callId);
  statusUrl.searchParams.set("leg", "lead");

  const client = twilio(serverEnv.TWILIO_ACCOUNT_SID!, serverEnv.TWILIO_AUTH_TOKEN!);
  await client.calls.create({
    to: leadPhone,
    from: serverEnv.TWILIO_FROM_NUMBER!,
    url: leadUrl.toString(),
    statusCallback: statusUrl.toString(),
    statusCallbackEvent: ["initiated", "ringing", "answered", "completed"],
  });

  return twiml(`
<Response>
  <Say>Connecting you now.</Say>
  <Dial>
    <Conference startConferenceOnEnter="true" endConferenceOnExit="true">${conferenceName}</Conference>
  </Dial>
</Response>`.trim());
}

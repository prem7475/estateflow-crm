import { serverEnv } from "@/lib/env/server";
import { buildTwimlResponse, escapeXml } from "@/lib/calling/twilio";

export async function POST(request: Request) {
  const url = new URL(request.url);
  const callId = url.searchParams.get("callId");
  const conferenceSid = url.searchParams.get("conferenceSid");
  const leadName = url.searchParams.get("leadName") ?? "the lead";
  const source = url.searchParams.get("source") ?? "unknown source";

  if (!callId) return buildTwimlResponse(`<Response><Say>Missing call.</Say></Response>`);

  const message = `New real estate lead from ${source}. Press any key to connect with ${leadName}.`;

  const dtmfUrl = new URL("/api/twilio/dtmf", serverEnv.TWILIO_PUBLIC_VOICE_BASE_URL ?? "http://localhost:3000");
  dtmfUrl.searchParams.set("callId", callId);
  if (conferenceSid) dtmfUrl.searchParams.set("conferenceSid", conferenceSid);
  dtmfUrl.searchParams.set("leadPhone", url.searchParams.get("leadPhone") ?? "");
  dtmfUrl.searchParams.set("leadName", leadName);
  dtmfUrl.searchParams.set("source", source);
  dtmfUrl.searchParams.set("orgId", url.searchParams.get("orgId") ?? "");
  dtmfUrl.searchParams.set("agentId", url.searchParams.get("agentId") ?? "");

  return buildTwimlResponse(`
<Response>
  <Say>${escapeXml(message)}</Say>
  <Gather numDigits="1" timeout="8" action="${dtmfUrl.toString()}" method="POST">
    <Say>Press any key now.</Say>
  </Gather>
  <Say>No input received. Goodbye.</Say>
  <Hangup/>
</Response>`.trim());
}

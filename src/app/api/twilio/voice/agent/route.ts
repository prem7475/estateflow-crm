import { NextResponse } from "next/server";
import { serverEnv } from "@/lib/env/server";

function twiml(xml: string) {
  return new NextResponse(xml, {
    headers: { "Content-Type": "text/xml; charset=utf-8" },
  });
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const callId = url.searchParams.get("callId");
  const leadName = url.searchParams.get("leadName") ?? "the lead";
  const source = url.searchParams.get("source") ?? "unknown source";

  if (!callId) return twiml(`<Response><Say>Missing call.</Say></Response>`);

  const connectUrl = new URL("/api/twilio/voice/connect", serverEnv.TWILIO_PUBLIC_VOICE_BASE_URL ?? "http://localhost:3000");
  connectUrl.searchParams.set("callId", callId);
  connectUrl.searchParams.set("leadPhone", url.searchParams.get("leadPhone") ?? "");
  connectUrl.searchParams.set("leadName", leadName);
  connectUrl.searchParams.set("orgId", url.searchParams.get("orgId") ?? "");
  connectUrl.searchParams.set("agentId", url.searchParams.get("agentId") ?? "");

  const message = `New real estate lead from ${source}. Press any key to connect with ${leadName}.`;

  return twiml(`
<Response>
  <Say>${escapeXml(message)}</Say>
  <Gather numDigits="1" timeout="8" action="${connectUrl.toString()}" method="POST">
    <Say>Press any key now.</Say>
  </Gather>
  <Say>No input received. Goodbye.</Say>
  <Hangup/>
</Response>`.trim());
}

function escapeXml(s: string) {
  return s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", "\"": "&quot;" }[c] as string));
}


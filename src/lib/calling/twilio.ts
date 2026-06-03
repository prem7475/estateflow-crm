import twilio from "twilio";
import { serverEnv } from "@/lib/env/server";

export function canVerifyTwilioWebhook() {
  return Boolean(serverEnv.TWILIO_AUTH_TOKEN);
}

export async function verifyTwilioWebhook(request: Request, payload: Record<string, unknown>) {
  if (!canVerifyTwilioWebhook()) return true;

  const signature = request.headers.get("x-twilio-signature");
  if (!signature) return false;

  return twilio.validateRequest(
    serverEnv.TWILIO_AUTH_TOKEN!,
    signature,
    request.url,
    Object.fromEntries(
      Object.entries(payload).map(([key, value]) => [key, value == null ? "" : String(value)]),
    ),
  );
}

export function buildTwimlResponse(xml: string) {
  return new Response(xml, {
    headers: { "Content-Type": "text/xml; charset=utf-8" },
  });
}

export function escapeXml(value: string) {
  return value.replace(/[<>&'"]/g, (character) => {
    switch (character) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case "'":
        return "&apos;";
      case '"':
        return "&quot;";
      default:
        return character;
    }
  });
}

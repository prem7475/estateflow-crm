import "server-only";
import twilio from "twilio";
import { serverEnv } from "@/lib/env/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type SendMessageInput = {
  organizationId: string;
  leadId?: string | null;
  agentId?: string | null;
  channel: "whatsapp" | "sms";
  toNumber: string;
  body: string;
};

function canUseTwilioMessaging() {
  return Boolean(serverEnv.TWILIO_ACCOUNT_SID && serverEnv.TWILIO_AUTH_TOKEN);
}

function resolveFrom(channel: "whatsapp" | "sms") {
  if (channel === "whatsapp") return serverEnv.TWILIO_WHATSAPP_FROM_NUMBER;
  return serverEnv.TWILIO_SMS_FROM_NUMBER ?? serverEnv.TWILIO_FROM_NUMBER;
}

export async function sendMessage(input: SendMessageInput) {
  const admin = createSupabaseAdminClient();
  const shouldDryRun = serverEnv.TWILIO_DRY_RUN || !canUseTwilioMessaging() || !resolveFrom(input.channel);

  if (shouldDryRun) {
    const { data, error } = await admin
      .from("messages")
      .insert({
        organization_id: input.organizationId,
        lead_id: input.leadId ?? null,
        agent_id: input.agentId ?? null,
        channel: input.channel,
        provider_message_id: `dry_${Date.now()}`,
        status: "sent",
        to_number: input.toNumber,
        body: input.body,
        sent_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (error) throw error;
    return { messageId: data.id, dryRun: true as const };
  }

  const from = resolveFrom(input.channel)!;
  const client = twilio(serverEnv.TWILIO_ACCOUNT_SID!, serverEnv.TWILIO_AUTH_TOKEN!);
  const msg = await client.messages.create({
    from: input.channel === "whatsapp" ? `whatsapp:${from}` : from,
    to: input.channel === "whatsapp" ? `whatsapp:${input.toNumber}` : input.toNumber,
    body: input.body,
  });

  const { data, error } = await admin
    .from("messages")
    .insert({
      organization_id: input.organizationId,
      lead_id: input.leadId ?? null,
      agent_id: input.agentId ?? null,
      channel: input.channel,
      provider_message_id: msg.sid,
      status: "sent",
      to_number: input.toNumber,
      body: input.body,
      sent_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) throw error;

  return { messageId: data.id, dryRun: false as const };
}


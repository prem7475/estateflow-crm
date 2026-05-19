import "server-only";
import { Resend } from "resend";
import { serverEnv } from "@/lib/env/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type SendEmailInput = {
  organizationId: string;
  leadId?: string | null;
  agentId?: string | null;
  toEmail: string;
  subject: string;
  body: string;
  fromEmail?: string;
};

export async function sendEmail(input: SendEmailInput) {
  const admin = createSupabaseAdminClient();
  const shouldDryRun = !serverEnv.RESEND_API_KEY;

  if (shouldDryRun) {
    const { data, error } = await admin
      .from("messages")
      .insert({
        organization_id: input.organizationId,
        lead_id: input.leadId ?? null,
        agent_id: input.agentId ?? null,
        channel: "email",
        provider_message_id: `dry_${Date.now()}`,
        status: "sent",
        to_email: input.toEmail,
        subject: input.subject,
        body: input.body,
        sent_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    if (error) throw error;
    return { messageId: data.id, dryRun: true as const };
  }

  const resend = new Resend(serverEnv.RESEND_API_KEY);
  const result = await resend.emails.send({
    from: input.fromEmail ?? "EstateFlow CRM <noreply@estateflow.local>",
    to: input.toEmail,
    subject: input.subject,
    text: input.body,
  });

  const { data, error } = await admin
    .from("messages")
    .insert({
      organization_id: input.organizationId,
      lead_id: input.leadId ?? null,
      agent_id: input.agentId ?? null,
      channel: "email",
      provider_message_id: result.data?.id ?? null,
      status: result.error ? "failed" : "sent",
      to_email: input.toEmail,
      subject: input.subject,
      body: input.body,
      error: result.error ? `${result.error.name}: ${result.error.message}` : null,
      sent_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) throw error;

  return { messageId: data.id, dryRun: false as const };
}


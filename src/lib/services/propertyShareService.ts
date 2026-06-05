import "server-only";
import { headers } from "next/headers";
import { nanoid } from "nanoid";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendMessage } from "@/lib/services/messageService";
import { sendEmail } from "@/lib/services/emailService";
import { logActivity } from "@/lib/services/activityService";
import { publicEnv } from "@/lib/env/public";

export type ShareChannel = "whatsapp" | "sms" | "email";

export async function sharePropertyToLead(input: {
  organizationId: string;
  leadId: string;
  leadName: string;
  leadPhone?: string | null;
  leadEmail?: string | null;
  propertyId: string;
  channel: ShareChannel;
  sentByUserId: string;
}) {
  const admin = createSupabaseAdminClient();
  const { data: property, error } = await admin
    .from("properties")
    .select("id,title,location,city,locality,price,share_slug,shares")
    .eq("id", input.propertyId)
    .single();
  if (error) throw error;

  let slug = property.share_slug as string | null;
  if (!slug) {
    slug = nanoid(10);
    await admin.from("properties").update({ share_slug: slug }).eq("id", property.id);
  }

  const origin = publicEnv.NEXT_PUBLIC_APP_URL ?? (await headers()).get("origin") ?? "http://localhost:3000";
  const shareLink = new URL(`/share/property/${slug}`, origin).toString();

  const price = property.price ? `₹${Number(property.price).toLocaleString()}` : "—";
  const locality = property.locality ?? property.location ?? "—";
  const body = `Hi ${input.leadName}, sharing details of ${property.title} in ${locality}. Price: ${price}. Photos and details: ${shareLink}`;

  if (input.channel === "email") {
    if (!input.leadEmail) throw new Error("Lead email is required for email sharing.");
    await sendEmail({
      organizationId: input.organizationId,
      leadId: input.leadId,
      agentId: input.sentByUserId,
      toEmail: input.leadEmail,
      subject: `Property details: ${property.title}`,
      body,
    });
  } else {
    const toNumber = input.leadPhone;
    if (!toNumber) throw new Error("Lead phone is required for WhatsApp/SMS sharing.");
    await sendMessage({
      organizationId: input.organizationId,
      leadId: input.leadId,
      agentId: input.sentByUserId,
      channel: input.channel,
      toNumber,
      body,
    });
  }

  await admin.from("property_shares").insert({
    organization_id: input.organizationId,
    property_id: property.id,
    lead_id: input.leadId,
    channel: input.channel,
    recipient: input.channel === "email" ? input.leadEmail ?? null : input.leadPhone ?? null,
    share_link: shareLink,
    message_text: body,
    sent_by: input.sentByUserId,
  });

  await admin.from("lead_property_shares").insert({
    organization_id: input.organizationId,
    lead_id: input.leadId,
    property_id: property.id,
    channel: input.channel,
    share_link: shareLink,
    message_text: body,
    sent_by: input.sentByUserId,
  });

  await admin.from("properties").update({ shares: Number(property.shares ?? 0) + 1 }).eq("id", property.id);

  await logActivity({
    organizationId: input.organizationId,
    leadId: input.leadId,
    activityType: "property_shared",
    message: `Shared ${property.title} via ${input.channel}.`,
    metadata: { propertyId: property.id, channel: input.channel, shareLink },
    createdBy: input.sentByUserId,
  });

  return { ok: true as const, shareLink };
}


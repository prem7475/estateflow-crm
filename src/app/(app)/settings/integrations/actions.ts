"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.object({
  twilioPhoneNumber: z.string().optional(),
  whatsappSenderNumber: z.string().optional(),
  leadAssignmentMode: z.enum(["round_robin", "manual", "least_busy"]).default("round_robin"),
});

export async function saveIntegrationSettingsAction(formData: FormData) {
  const profile = await requireRole(["admin"]);
  const parsed = schema.safeParse({
    twilioPhoneNumber: (formData.get("twilioPhoneNumber") as string) || undefined,
    whatsappSenderNumber: (formData.get("whatsappSenderNumber") as string) || undefined,
    leadAssignmentMode: (formData.get("leadAssignmentMode") as string) || "round_robin",
  });
  if (!parsed.success) throw new Error("Invalid settings input.");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("integration_settings").upsert({
    organization_id: profile.organization_id,
    twilio_phone_number: parsed.data.twilioPhoneNumber ?? null,
    whatsapp_sender_number: parsed.data.whatsappSenderNumber ?? null,
    lead_assignment_mode: parsed.data.leadAssignmentMode,
  });
  if (error) throw new Error(error.message);

  revalidatePath("/settings/integrations");
}

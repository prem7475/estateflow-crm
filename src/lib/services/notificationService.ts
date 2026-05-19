import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function notify(input: {
  organizationId: string;
  userId: string | null;
  type: string;
  title: string;
  body?: string;
  href?: string;
}) {
  if (!input.userId) return;
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("notifications").insert({
    organization_id: input.organizationId,
    user_id: input.userId,
    type: input.type,
    title: input.title,
    body: input.body ?? null,
    href: input.href ?? null,
  });
  if (error) throw error;
}


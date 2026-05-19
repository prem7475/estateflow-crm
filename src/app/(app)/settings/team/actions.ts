"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const schema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2),
  role: z.enum(["admin", "sales_manager", "sales_agent", "field_executive", "social_media_manager"]),
  phone: z.string().optional(),
  password: z.string().min(8).optional(),
});

export async function inviteTeamMemberAction(formData: FormData) {
  const me = await requireRole(["admin"]);

  const parsed = schema.safeParse({
    email: formData.get("email"),
    fullName: formData.get("fullName"),
    role: formData.get("role"),
    phone: (formData.get("phone") as string) || undefined,
    password: (formData.get("password") as string) || undefined,
  });
  if (!parsed.success) throw new Error("Invalid invite input.");

  const admin = createSupabaseAdminClient();
  const password = parsed.data.password ?? "Password123!";
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: parsed.data.fullName },
  });
  if (createErr) throw new Error(createErr.message);

  const userId = created.user.id;
  const { error: profileErr } = await admin.from("profiles").upsert({
    id: userId,
    organization_id: me.organization_id,
    role: parsed.data.role,
    full_name: parsed.data.fullName,
    phone: parsed.data.phone ?? null,
    is_active: true,
  });
  if (profileErr) throw new Error(profileErr.message);

  await admin.from("team_members").upsert({
    organization_id: me.organization_id,
    email: parsed.data.email,
    role: parsed.data.role,
    invited_by: me.id,
    status: "accepted",
  });

  revalidatePath("/settings/team");
}

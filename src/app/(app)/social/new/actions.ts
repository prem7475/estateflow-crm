"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const schema = z.object({
  postType: z.enum(["instagram_reel", "instagram_post", "facebook_post", "linkedin_post", "story"]),
  caption: z.string().optional(),
  status: z.enum(["idea", "draft", "scheduled", "published"]).default("idea"),
  scheduledAt: z.string().optional(),
  notes: z.string().optional(),
});

export async function createSocialPostAction(formData: FormData) {
  const profile = await requireProfile();
  const parsed = schema.safeParse({
    postType: formData.get("postType"),
    caption: (formData.get("caption") as string) || undefined,
    status: (formData.get("status") as string) || "idea",
    scheduledAt: (formData.get("scheduledAt") as string) || undefined,
    notes: (formData.get("notes") as string) || undefined,
  });
  if (!parsed.success) throw new Error("Invalid social post input.");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("social_posts")
    .insert({
      organization_id: profile.organization_id,
      assigned_to: profile.id,
      post_type: parsed.data.postType,
      caption: parsed.data.caption ?? null,
      status: parsed.data.status,
      scheduled_at: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt).toISOString() : null,
      notes: parsed.data.notes ?? null,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  redirect(`/social/${data.id}`);
}

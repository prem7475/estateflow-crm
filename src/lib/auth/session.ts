import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AppRole, Profile } from "@/lib/auth/types";

export const getSessionUser = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ?? null;
});

export const getCurrentProfile = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const user = await getSessionUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("id, organization_id, role, full_name, phone, is_active")
    .eq("id", user.id)
    .single();
  if (error) return null;
  return data as Profile;
});

export async function requireProfile() {
  const profile = await getCurrentProfile();
  if (!profile?.organization_id) redirect("/login");
  return profile;
}

export async function requireRole(roles: AppRole[]) {
  const profile = await requireProfile();
  if (!roles.includes(profile.role)) redirect("/dashboard");
  return profile;
}


"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const coordsSchema = z.object({
  latitude: z.coerce.number(),
  longitude: z.coerce.number(),
  selfiePath: z.string().optional(),
});

function startOfDayIso() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export async function checkInAction(input: { latitude: number; longitude: number; selfiePath?: string }) {
  const profile = await requireProfile();
  const supabase = await createSupabaseServerClient();

  const parsed = coordsSchema.parse(input);
  const { data: existing } = await supabase
    .from("attendance")
    .select("id,check_in_time,check_out_time")
    .eq("user_id", profile.id)
    .gte("created_at", startOfDayIso())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing?.check_in_time && !existing.check_out_time) {
    return { ok: true as const, id: existing.id, already: true as const };
  }

  const { data, error } = await supabase
    .from("attendance")
    .insert({
      organization_id: profile.organization_id,
      user_id: profile.id,
      check_in_time: new Date().toISOString(),
      check_in_latitude: parsed.latitude,
      check_in_longitude: parsed.longitude,
      status: "present",
      notes: parsed.selfiePath ? `selfie:${parsed.selfiePath}` : null,
    })
    .select("id")
    .single();
  if (error) throw error;

  revalidatePath("/attendance");
  return { ok: true as const, id: data.id, already: false as const };
}

export async function checkOutAction(input: { latitude: number; longitude: number }) {
  const profile = await requireProfile();
  const supabase = await createSupabaseServerClient();
  const parsed = coordsSchema.pick({ latitude: true, longitude: true }).parse(input);

  const { data: open } = await supabase
    .from("attendance")
    .select("id,check_in_time,check_out_time")
    .eq("user_id", profile.id)
    .gte("created_at", startOfDayIso())
    .is("check_out_time", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!open) return { ok: false as const, error: "No active check-in found." };

  const { error } = await supabase
    .from("attendance")
    .update({
      check_out_time: new Date().toISOString(),
      check_out_latitude: parsed.latitude,
      check_out_longitude: parsed.longitude,
    })
    .eq("id", open.id);
  if (error) throw error;

  revalidatePath("/attendance");
  return { ok: true as const };
}


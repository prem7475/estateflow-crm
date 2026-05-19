"use server";

import { redirect } from "next/navigation";
import { nanoid } from "nanoid";
import { createPropertySchema } from "@/lib/validators/properties";
import { requireProfile } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function createPropertyAction(formData: FormData) {
  const profile = await requireProfile();
  const parsed = createPropertySchema.safeParse({
    title: formData.get("title"),
    location: formData.get("location") || undefined,
    address: formData.get("address") || undefined,
    propertyType: formData.get("propertyType"),
    price: formData.get("price") || undefined,
    sizeSqft: formData.get("sizeSqft") || undefined,
    bedrooms: formData.get("bedrooms") || undefined,
    bathrooms: formData.get("bathrooms") || undefined,
    floor: formData.get("floor") || undefined,
    furnishingStatus: formData.get("furnishingStatus") || undefined,
    availabilityStatus: formData.get("availabilityStatus") || "available",
    description: formData.get("description") || undefined,
  });
  if (!parsed.success) throw new Error("Invalid property input.");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("properties")
    .insert({
      organization_id: profile.organization_id,
      title: parsed.data.title,
      location: parsed.data.location ?? null,
      address: parsed.data.address ?? null,
      property_type: parsed.data.propertyType,
      price: parsed.data.price ?? null,
      size_sqft: parsed.data.sizeSqft ?? null,
      bedrooms: parsed.data.bedrooms ?? null,
      bathrooms: parsed.data.bathrooms ?? null,
      floor: parsed.data.floor ?? null,
      furnishing_status: parsed.data.furnishingStatus ?? null,
      availability_status: parsed.data.availabilityStatus,
      description: parsed.data.description ?? null,
      share_slug: nanoid(10),
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  redirect(`/properties/${data.id}`);
}

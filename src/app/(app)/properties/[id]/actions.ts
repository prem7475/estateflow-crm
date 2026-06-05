"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { schedulePropertyVisit } from "@/lib/services/visitService";
import { createPropertySchema } from "@/lib/validators/properties";

function safeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_");
}

export async function uploadPropertyMediaAction(formData: FormData) {
  await requireProfile();
  const propertyId = String(formData.get("propertyId") ?? "").trim();
  const mediaKind = String(formData.get("mediaKind") ?? "image");
  const files = formData.getAll("files").filter((file): file is File => file instanceof File && file.size > 0);

  if (!propertyId || files.length === 0) throw new Error("Select files to upload.");

  const admin = createSupabaseAdminClient();
  const bucket =
    mediaKind === "document" ? "property-documents" : mediaKind === "video" ? "property-videos" : "property-images";

  const { data: property, error } = await admin
    .from("properties")
    .select("id,organization_id")
    .eq("id", propertyId)
    .single();
  if (error || !property) throw new Error("Property not found.");

  for (const [index, file] of files.entries()) {
    const path = `org/${property.organization_id}/properties/${property.id}/${Date.now()}-${index}-${safeFileName(file.name)}`;
    const { error: uploadError } = await admin.storage.from(bucket).upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || undefined,
    });
    if (uploadError) throw uploadError;

    if (bucket === "property-images") {
      const { error: insertError } = await admin.from("property_images").insert({
        organization_id: property.organization_id,
        property_id: property.id,
        bucket,
        path,
        sort_order: index,
        file_name: file.name,
        mime_type: file.type || null,
        file_size: file.size,
        caption: file.name.replace(/\.[^.]+$/, ""),
        alt_text: file.name.replace(/\.[^.]+$/, ""),
        title: file.name.replace(/\.[^.]+$/, ""),
      });
      if (insertError) throw insertError;
    } else if (bucket === "property-documents") {
      const { error: insertError } = await admin.from("property_documents").insert({
        organization_id: property.organization_id,
        property_id: property.id,
        bucket,
        path,
        label: file.name,
        document_type: "brochure",
        file_name: file.name,
        mime_type: file.type || null,
        file_size: file.size,
      });
      if (insertError) throw insertError;
    } else {
      const { error: insertError } = await admin.from("property_videos").insert({
        organization_id: property.organization_id,
        property_id: property.id,
        bucket,
        path,
        title: file.name,
        sort_order: index,
        duration_seconds: null,
      });
      if (insertError) throw insertError;
    }
  }

  revalidatePath(`/properties/${property.id}`);
  revalidatePath("/properties");
  revalidatePath("/dashboard");
}

export async function scheduleVisitAction(formData: FormData) {
  const profile = await requireProfile();
  const propertyId = String(formData.get("propertyId") ?? "").trim();
  const leadId = String(formData.get("leadId") ?? "").trim() || null;
  const assignedTo = String(formData.get("assignedTo") ?? "").trim() || null;
  const scheduledAt = String(formData.get("scheduledAt") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!propertyId || !scheduledAt) throw new Error("Property and schedule date are required.");

  await schedulePropertyVisit({
    organizationId: profile.organization_id!,
    propertyId,
    leadId,
    assignedTo,
    scheduledAt,
    notes,
    createdBy: profile.id,
  });

  revalidatePath(`/properties/${propertyId}`);
  revalidatePath("/properties");
}

export async function updatePropertyAction(formData: FormData) {
  const profile = await requireProfile();
  const propertyId = String(formData.get("propertyId") ?? "").trim();
  if (!propertyId) throw new Error("Missing property id.");

  const parsed = createPropertySchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug") || undefined,
    propertyCode: formData.get("propertyCode") || undefined,
    category: formData.get("category") || undefined,
    listingType: formData.get("listingType") || undefined,
    city: formData.get("city") || undefined,
    locality: formData.get("locality") || undefined,
    location: formData.get("location") || undefined,
    address: formData.get("address") || undefined,
    propertyType: formData.get("propertyType"),
    pincode: formData.get("pincode") || undefined,
    latitude: formData.get("latitude") || undefined,
    longitude: formData.get("longitude") || undefined,
    price: formData.get("price") || undefined,
    negotiable: formData.get("negotiable") === "on",
    maintenance: formData.get("maintenance") || undefined,
    bookingAmount: formData.get("bookingAmount") || undefined,
    sizeSqft: formData.get("sizeSqft") || undefined,
    carpetArea: formData.get("carpetArea") || undefined,
    builtupArea: formData.get("builtupArea") || undefined,
    bedrooms: formData.get("bedrooms") || undefined,
    bathrooms: formData.get("bathrooms") || undefined,
    balconies: formData.get("balconies") || undefined,
    floor: formData.get("floor") || undefined,
    totalFloors: formData.get("totalFloors") || undefined,
    facing: formData.get("facing") || undefined,
    furnishing: formData.get("furnishing") || undefined,
    furnishingStatus: formData.get("furnishingStatus") || undefined,
    availabilityStatus: formData.get("availabilityStatus") || "available",
    description: formData.get("description") || undefined,
    amenities: String(formData.get("amenities") ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
    highlights: String(formData.get("highlights") ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
    tags: String(formData.get("tags") ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
    notes: formData.get("notes") || undefined,
    developerName: formData.get("developerName") || undefined,
    brokerName: formData.get("brokerName") || undefined,
    ownerName: formData.get("ownerName") || undefined,
  });
  if (!parsed.success) throw new Error("Invalid property input.");

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("properties")
    .update({
      title: parsed.data.title,
      slug: parsed.data.slug ?? null,
      property_code: parsed.data.propertyCode ?? null,
      category: parsed.data.category ?? null,
      listing_type: parsed.data.listingType ?? null,
      city: parsed.data.city ?? null,
      locality: parsed.data.locality ?? null,
      location: parsed.data.location ?? null,
      address: parsed.data.address ?? null,
      property_type: parsed.data.propertyType,
      pincode: parsed.data.pincode ?? null,
      latitude: parsed.data.latitude ?? null,
      longitude: parsed.data.longitude ?? null,
      price: parsed.data.price ?? null,
      negotiable: parsed.data.negotiable ?? false,
      maintenance: parsed.data.maintenance ?? null,
      booking_amount: parsed.data.bookingAmount ?? null,
      size_sqft: parsed.data.sizeSqft ?? null,
      carpet_area: parsed.data.carpetArea ?? null,
      builtup_area: parsed.data.builtupArea ?? null,
      bedrooms: parsed.data.bedrooms ?? null,
      bathrooms: parsed.data.bathrooms ?? null,
      balconies: parsed.data.balconies ?? null,
      floor: parsed.data.floor ?? null,
      total_floors: parsed.data.totalFloors ?? null,
      facing: parsed.data.facing ?? null,
      furnishing: parsed.data.furnishing ?? null,
      furnishing_status: parsed.data.furnishingStatus ?? null,
      availability_status: parsed.data.availabilityStatus,
      description: parsed.data.description ?? null,
      amenities: parsed.data.amenities ?? [],
      highlights: parsed.data.highlights ?? [],
      tags: parsed.data.tags ?? [],
      notes: parsed.data.notes ?? null,
      developer_name: parsed.data.developerName ?? null,
      broker_name: parsed.data.brokerName ?? null,
      owner_name: parsed.data.ownerName ?? null,
    })
    .eq("id", propertyId)
    .eq("organization_id", profile.organization_id!);
  if (error) throw error;

  revalidatePath(`/properties/${propertyId}`);
  revalidatePath("/properties");
}

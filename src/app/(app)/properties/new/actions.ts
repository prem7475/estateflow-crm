"use server";

import { redirect } from "next/navigation";
import { createPropertySchema } from "@/lib/validators/properties";
import { requireProfile } from "@/lib/auth/session";
import { createPropertyRecord } from "@/lib/services/propertyService";

export async function createPropertyAction(formData: FormData) {
  const profile = await requireProfile();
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

  const data = await createPropertyRecord({
    organizationId: profile.organization_id!,
    title: parsed.data.title,
    slug: parsed.data.slug ?? null,
    propertyCode: parsed.data.propertyCode ?? null,
    category: parsed.data.category ?? null,
    listingType: parsed.data.listingType ?? null,
    city: parsed.data.city ?? null,
    locality: parsed.data.locality ?? null,
    location: parsed.data.location ?? null,
    address: parsed.data.address ?? null,
    pincode: parsed.data.pincode ?? null,
    propertyType: parsed.data.propertyType,
    latitude: parsed.data.latitude ?? null,
    longitude: parsed.data.longitude ?? null,
    price: parsed.data.price ?? null,
    sizeSqft: parsed.data.sizeSqft ?? null,
    carpetArea: parsed.data.carpetArea ?? null,
    builtupArea: parsed.data.builtupArea ?? null,
    bedrooms: parsed.data.bedrooms ?? null,
    bathrooms: parsed.data.bathrooms ?? null,
    floor: parsed.data.floor ?? null,
    availabilityStatus: parsed.data.availabilityStatus,
    notes: parsed.data.notes ?? null,
    ownerName: parsed.data.ownerName ?? null,
  });

  redirect(`/properties/${data.id}`);
}

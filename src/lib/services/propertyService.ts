import "server-only";
import { nanoid } from "nanoid";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type {
  PropertyMediaRecord,
  PropertyOwnerRecord,
  PropertyRecord,
  PropertyShareRecord,
  PropertyVisitRecord,
  PropertyMatchRecord,
} from "@/lib/properties/models";
import { sharePropertyToLead } from "@/lib/services/propertyShareService";

function toNumber(value: unknown) {
  return value == null ? null : Number(value);
}

function normalizeProperty(row: Record<string, unknown>): PropertyRecord {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    title: String(row.title ?? ""),
    slug: row.slug ? String(row.slug) : null,
    share_slug: row.share_slug ? String(row.share_slug) : null,
    property_code: row.property_code ? String(row.property_code) : null,
    property_type: String(row.property_type ?? "apartment") as PropertyRecord["property_type"],
    category: row.category ? String(row.category) : null,
    listing_type: row.listing_type ? String(row.listing_type) : null,
    city: row.city ? String(row.city) : null,
    locality: row.locality ? String(row.locality) : null,
    location: row.location ? String(row.location) : null,
    address: row.address ? String(row.address) : null,
    pincode: row.pincode ? String(row.pincode) : null,
    latitude: toNumber(row.latitude),
    longitude: toNumber(row.longitude),
    price: toNumber(row.price),
    negotiable: Boolean(row.negotiable),
    maintenance: toNumber(row.maintenance),
    booking_amount: toNumber(row.booking_amount),
    carpet_area: toNumber(row.carpet_area),
    builtup_area: toNumber(row.builtup_area),
    size_sqft: toNumber(row.size_sqft),
    bedrooms: toNumber(row.bedrooms),
    bathrooms: toNumber(row.bathrooms),
    balconies: toNumber(row.balconies),
    floor: toNumber(row.floor),
    total_floors: toNumber(row.total_floors),
    facing: row.facing ? String(row.facing) : null,
    furnishing: row.furnishing ? String(row.furnishing) : null,
    furnishing_status: row.furnishing_status ? String(row.furnishing_status) : null,
    availability_status: String(row.availability_status ?? "available"),
    description: row.description ? String(row.description) : null,
    amenities: Array.isArray(row.amenities) ? row.amenities.map(String) : [],
    highlights: Array.isArray(row.highlights) ? row.highlights.map(String) : [],
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    notes: row.notes ? String(row.notes) : null,
    owner_name: row.owner_name ? String(row.owner_name) : null,
    developer_name: row.developer_name ? String(row.developer_name) : null,
    broker_name: row.broker_name ? String(row.broker_name) : null,
    views: Number(row.views ?? 0),
    shares: Number(row.shares ?? 0),
    enquiries: Number(row.enquiries ?? 0),
    site_visits: Number(row.site_visits ?? 0),
    match_score: Number(row.match_score ?? 0),
    brochure_count: Number(row.brochure_count ?? 0),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
  };
}

function normalizeMedia(row: Record<string, unknown>): PropertyMediaRecord {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    property_id: String(row.property_id),
    bucket: String(row.bucket ?? "property-images"),
    path: String(row.path ?? ""),
    sort_order: Number(row.sort_order ?? 0),
    title: row.title ? String(row.title) : null,
    caption: row.caption ? String(row.caption) : null,
    alt_text: row.alt_text ? String(row.alt_text) : null,
    file_name: row.file_name ? String(row.file_name) : null,
    mime_type: row.mime_type ? String(row.mime_type) : null,
    file_size: row.file_size == null ? null : Number(row.file_size),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
  };
}

function normalizeVisit(row: Record<string, unknown>): PropertyVisitRecord {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    property_id: String(row.property_id),
    lead_id: row.lead_id ? String(row.lead_id) : null,
    assigned_to: row.assigned_to ? String(row.assigned_to) : null,
    scheduled_at: String(row.scheduled_at),
    status: String(row.status ?? "scheduled"),
    notes: row.notes ? String(row.notes) : null,
    outcome: row.outcome ? String(row.outcome) : null,
    visit_latitude: row.visit_latitude == null ? null : Number(row.visit_latitude),
    visit_longitude: row.visit_longitude == null ? null : Number(row.visit_longitude),
    checked_in_at: row.checked_in_at ? String(row.checked_in_at) : null,
    checked_out_at: row.checked_out_at ? String(row.checked_out_at) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
  };
}

function normalizeMatch(row: Record<string, unknown>): PropertyMatchRecord {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    lead_id: String(row.lead_id),
    property_id: String(row.property_id),
    match_score: Number(row.match_score ?? 0),
    match_reasons: (row.match_reasons as Record<string, unknown>[]) ?? [],
    explanation: row.explanation ? String(row.explanation) : null,
    status: String(row.status ?? "recommended"),
    created_by: row.created_by ? String(row.created_by) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
  };
}

function normalizeOwner(row: Record<string, unknown>): PropertyOwnerRecord {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    property_id: String(row.property_id),
    owner_kind: String(row.owner_kind ?? "owner"),
    name: String(row.name ?? ""),
    phone: row.phone ? String(row.phone) : null,
    email: row.email ? String(row.email) : null,
    notes: row.notes ? String(row.notes) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
  };
}

function normalizeShare(row: Record<string, unknown>): PropertyShareRecord {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    property_id: String(row.property_id),
    lead_id: row.lead_id ? String(row.lead_id) : null,
    channel: String(row.channel ?? "whatsapp"),
    recipient: row.recipient ? String(row.recipient) : null,
    share_link: String(row.share_link ?? ""),
    message_text: row.message_text ? String(row.message_text) : null,
    sent_by: row.sent_by ? String(row.sent_by) : null,
    opens: Number(row.opens ?? 0),
    last_opened_at: row.last_opened_at ? String(row.last_opened_at) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
  };
}

async function signMediaUrls(admin: ReturnType<typeof createSupabaseAdminClient>, medias: PropertyMediaRecord[]) {
  return Promise.all(
    medias.map(async (media) => {
      const { data } = await admin.storage.from(media.bucket).createSignedUrl(media.path, 60 * 60);
      return { ...media, url: data?.signedUrl ?? null };
    }),
  );
}

export async function fetchPropertyCatalog(organizationId: string, limit = 24) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("properties")
    .select(
      "id,organization_id,title,slug,share_slug,property_code,property_type,category,listing_type,city,locality,location,address,pincode,latitude,longitude,price,negotiable,maintenance,booking_amount,carpet_area,builtup_area,size_sqft,bedrooms,bathrooms,balconies,floor,total_floors,facing,furnishing,furnishing_status,availability_status,description,amenities,highlights,tags,notes,owner_name,developer_name,broker_name,views,shares,enquiries,site_visits,match_score,brochure_count,created_at,updated_at",
    )
    .eq("organization_id", organizationId)
    .order("match_score", { ascending: false })
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (error) throw error;

  const properties = ((data ?? []) as Record<string, unknown>[]).map(normalizeProperty);
  const signed = await Promise.all(
    properties.map(async (property) => {
      const { data: imageRows } = await admin
        .from("property_images")
        .select("id,organization_id,property_id,bucket,path,sort_order,title,caption,alt_text,file_name,mime_type,file_size,created_at,updated_at")
        .eq("property_id", property.id)
        .order("sort_order", { ascending: true })
        .limit(6);
      const images = await signMediaUrls(admin, ((imageRows ?? []) as Record<string, unknown>[]).map(normalizeMedia));
      return { ...property, images, heroImageUrl: images[0]?.url ?? null };
    }),
  );

  return signed;
}

export async function fetchPropertyDetail(organizationId: string, propertyId: string) {
  const admin = createSupabaseAdminClient();
  const [propertyRes, imagesRes, documentsRes, videosRes, visitsRes, matchesRes, ownersRes, sharesRes] = await Promise.all([
    admin
      .from("properties")
      .select(
        "id,organization_id,title,slug,share_slug,property_code,property_type,category,listing_type,city,locality,location,address,pincode,latitude,longitude,price,negotiable,maintenance,booking_amount,carpet_area,builtup_area,size_sqft,bedrooms,bathrooms,balconies,floor,total_floors,facing,furnishing,furnishing_status,availability_status,description,amenities,highlights,tags,notes,owner_name,developer_name,broker_name,views,shares,enquiries,site_visits,match_score,brochure_count,created_at,updated_at",
      )
      .eq("organization_id", organizationId)
      .eq("id", propertyId)
      .maybeSingle(),
    admin
      .from("property_images")
      .select("id,organization_id,property_id,bucket,path,sort_order,title,caption,alt_text,file_name,mime_type,file_size,created_at,updated_at")
      .eq("organization_id", organizationId)
      .eq("property_id", propertyId)
      .order("sort_order", { ascending: true }),
    admin
      .from("property_documents")
      .select("id,organization_id,property_id,bucket,path,sort_order,label,document_type,file_name,mime_type,file_size,created_at,updated_at")
      .eq("organization_id", organizationId)
      .eq("property_id", propertyId)
      .order("created_at", { ascending: false }),
    admin
      .from("property_videos")
      .select("id,organization_id,property_id,bucket,path,thumbnail_path,title,sort_order,duration_seconds,created_at,updated_at")
      .eq("organization_id", organizationId)
      .eq("property_id", propertyId)
      .order("sort_order", { ascending: true }),
    admin
      .from("property_visits")
      .select("id,organization_id,property_id,lead_id,assigned_to,scheduled_at,status,notes,outcome,visit_latitude,visit_longitude,checked_in_at,checked_out_at,created_at,updated_at")
      .eq("organization_id", organizationId)
      .eq("property_id", propertyId)
      .order("scheduled_at", { ascending: false })
      .limit(20),
    admin
      .from("property_matches")
      .select("id,organization_id,lead_id,property_id,match_score,match_reasons,explanation,status,created_by,created_at,updated_at")
      .eq("organization_id", organizationId)
      .eq("property_id", propertyId)
      .order("match_score", { ascending: false })
      .limit(20),
    admin
      .from("property_owners")
      .select("id,organization_id,property_id,owner_kind,name,phone,email,notes,created_at,updated_at")
      .eq("organization_id", organizationId)
      .eq("property_id", propertyId)
      .order("created_at", { ascending: false }),
    admin
      .from("property_shares")
      .select("id,organization_id,property_id,lead_id,channel,recipient,share_link,message_text,sent_by,opens,last_opened_at,created_at,updated_at")
      .eq("organization_id", organizationId)
      .eq("property_id", propertyId)
      .order("created_at", { ascending: false })
      .limit(24),
  ]);

  if (propertyRes.error || !propertyRes.data) throw propertyRes.error ?? new Error("Property not found");

  const property = normalizeProperty(propertyRes.data as Record<string, unknown>);
  const images = await signMediaUrls(admin, ((imagesRes.data ?? []) as Record<string, unknown>[]).map(normalizeMedia));
  const documents = ((documentsRes.data ?? []) as Record<string, unknown>[]).map(normalizeMedia);
  const videos = ((videosRes.data ?? []) as Record<string, unknown>[]).map(normalizeMedia);

  return {
    property,
    images,
    documents,
    videos,
    visits: ((visitsRes.data ?? []) as Record<string, unknown>[]).map(normalizeVisit),
    matches: ((matchesRes.data ?? []) as Record<string, unknown>[]).map(normalizeMatch),
    owners: ((ownersRes.data ?? []) as Record<string, unknown>[]).map(normalizeOwner),
    shares: ((sharesRes.data ?? []) as Record<string, unknown>[]).map(normalizeShare),
  };
}

export async function fetchPropertyBySlug(slug: string) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("properties")
    .select(
      "id,organization_id,title,slug,share_slug,property_code,property_type,category,listing_type,city,locality,location,address,pincode,latitude,longitude,price,negotiable,maintenance,booking_amount,carpet_area,builtup_area,size_sqft,bedrooms,bathrooms,balconies,floor,total_floors,facing,furnishing,furnishing_status,availability_status,description,amenities,highlights,tags,notes,owner_name,developer_name,broker_name,views,shares,enquiries,site_visits,match_score,brochure_count,created_at,updated_at",
    )
    .eq("share_slug", slug)
    .maybeSingle();
  if (error || !data) return null;
  return normalizeProperty(data as Record<string, unknown>);
}

export async function createPropertyRecord(input: {
  organizationId: string;
  title: string;
  propertyType: string;
  category?: string | null;
  listingType?: string | null;
  city?: string | null;
  locality?: string | null;
  location?: string | null;
  address?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  price?: number | null;
  negotiable?: boolean;
  maintenance?: number | null;
  bookingAmount?: number | null;
  sizeSqft?: number | null;
  carpetArea?: number | null;
  builtupArea?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  floor?: number | null;
  balconies?: number | null;
  totalFloors?: number | null;
  facing?: string | null;
  furnishing?: string | null;
  availabilityStatus: string;
  slug?: string | null;
  propertyCode?: string | null;
  notes?: string | null;
  ownerName?: string | null;
  developerName?: string | null;
  brokerName?: string | null;
  amenities?: string[];
  highlights?: string[];
  tags?: string[];
}) {
  const admin = createSupabaseAdminClient();
  const payload = {
    organization_id: input.organizationId,
    title: input.title,
    slug: input.slug ?? nanoid(10),
    property_code: input.propertyCode ?? `PROP-${nanoid(6).toUpperCase()}`,
    property_type: input.propertyType,
    category: input.category ?? "residential",
    listing_type: input.listingType ?? "sale",
    city: input.city ?? null,
    locality: input.locality ?? null,
    location: input.location ?? null,
    address: input.address ?? null,
    pincode: input.pincode ?? null,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    price: input.price ?? null,
    negotiable: input.negotiable ?? false,
    maintenance: input.maintenance ?? null,
    booking_amount: input.bookingAmount ?? null,
    size_sqft: input.sizeSqft ?? null,
    carpet_area: input.carpetArea ?? null,
    builtup_area: input.builtupArea ?? null,
    bedrooms: input.bedrooms ?? null,
    bathrooms: input.bathrooms ?? null,
    floor: input.floor ?? null,
    balconies: input.balconies ?? null,
    total_floors: input.totalFloors ?? null,
    facing: input.facing ?? null,
    furnishing: input.furnishing ?? null,
    availability_status: input.availabilityStatus,
    notes: input.notes ?? null,
    owner_name: input.ownerName ?? null,
    developer_name: input.developerName ?? null,
    broker_name: input.brokerName ?? null,
    amenities: input.amenities ?? [],
    highlights: input.highlights ?? [],
    tags: input.tags ?? [],
  };

  const { data, error } = await admin.from("properties").insert(payload).select("id").single();
  if (error) throw error;
  return data;
}

export async function updatePropertyCounters(input: {
  propertyId: string;
  patch: Partial<Pick<PropertyRecord, "views" | "shares" | "enquiries" | "site_visits" | "match_score">>;
}) {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("properties").update(input.patch).eq("id", input.propertyId);
  if (error) throw error;
}

export async function createPropertyMatchRecord(input: {
  organizationId: string;
  leadId: string;
  propertyId: string;
  matchScore: number;
  explanation?: string | null;
  matchReasons?: Record<string, unknown>[];
  createdBy?: string | null;
}) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("property_matches")
    .upsert(
      {
        organization_id: input.organizationId,
        lead_id: input.leadId,
        property_id: input.propertyId,
        match_score: input.matchScore,
        explanation: input.explanation ?? null,
        match_reasons: input.matchReasons ?? [],
        created_by: input.createdBy ?? null,
      },
      { onConflict: "lead_id,property_id" },
    )
    .select("id")
    .single();
  if (error) throw error;
  return data;
}

export async function sharePropertyWithLead(input: Parameters<typeof sharePropertyToLead>[0]) {
  return sharePropertyToLead(input);
}

export type PropertyAvailability = "available" | "hold" | "sold" | "rented" | "upcoming";
export type PropertyType = "apartment" | "villa" | "plot" | "commercial" | "rental";
export type PropertyCategory = "residential" | "commercial" | "land" | "investment" | "rental";
export type ListingType = "sale" | "rent" | "lease" | "prelaunch";

export type PropertyRecord = {
  id: string;
  organization_id: string;
  title: string;
  slug: string | null;
  share_slug: string | null;
  property_code: string | null;
  property_type: PropertyType;
  category: PropertyCategory | string | null;
  listing_type: ListingType | string | null;
  city: string | null;
  locality: string | null;
  location: string | null;
  address: string | null;
  pincode: string | null;
  latitude: number | null;
  longitude: number | null;
  price: number | null;
  negotiable: boolean;
  maintenance: number | null;
  booking_amount: number | null;
  carpet_area: number | null;
  builtup_area: number | null;
  size_sqft: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  balconies: number | null;
  floor: number | null;
  total_floors: number | null;
  facing: string | null;
  furnishing: string | null;
  furnishing_status: string | null;
  availability_status: PropertyAvailability | string;
  description: string | null;
  amenities: string[];
  highlights: string[];
  tags: string[];
  notes: string | null;
  owner_name: string | null;
  developer_name: string | null;
  broker_name: string | null;
  views: number;
  shares: number;
  enquiries: number;
  site_visits: number;
  match_score: number;
  brochure_count: number;
  created_at: string;
  updated_at: string;
};

export type PropertyMediaRecord = {
  id: string;
  organization_id: string;
  property_id: string;
  bucket: string;
  path: string;
  sort_order: number;
  title: string | null;
  caption: string | null;
  alt_text: string | null;
  file_name: string | null;
  mime_type: string | null;
  file_size: number | null;
  created_at: string;
  updated_at: string;
};

export type PropertyShareRecord = {
  id: string;
  organization_id: string;
  property_id: string;
  lead_id: string | null;
  channel: string;
  recipient: string | null;
  share_link: string;
  message_text: string | null;
  sent_by: string | null;
  opens: number;
  last_opened_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PropertyMatchRecord = {
  id: string;
  organization_id: string;
  lead_id: string;
  property_id: string;
  match_score: number;
  match_reasons: Record<string, unknown>[] | unknown[];
  explanation: string | null;
  status: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type PropertyVisitRecord = {
  id: string;
  organization_id: string;
  property_id: string;
  lead_id: string | null;
  assigned_to: string | null;
  scheduled_at: string;
  status: string;
  notes: string | null;
  outcome: string | null;
  visit_latitude: number | null;
  visit_longitude: number | null;
  checked_in_at: string | null;
  checked_out_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PropertyOwnerRecord = {
  id: string;
  organization_id: string;
  property_id: string;
  owner_kind: string;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};


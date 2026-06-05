import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { rankPropertyMatches } from "@/lib/properties/matching";
import type { Lead } from "@/lib/leads/models";
import type { PropertyRecord } from "@/lib/properties/models";
import { createPropertyMatchRecord } from "@/lib/services/propertyService";

export async function fetchRecommendedPropertiesForLead(input: {
  organizationId: string;
  leadId: string;
  limit?: number;
}) {
  const admin = createSupabaseAdminClient();
  const [leadRes, propertiesRes] = await Promise.all([
    admin
      .from("leads")
      .select(
        "id,organization_id,full_name,phone,email,source,temperature,status,preferred_location,interested_property_type,budget_min,budget_max,assigned_agent_id,notes,next_follow_up_at,created_at,updated_at,last_contacted_at,last_outbound_at,score,engagement_score,conversion_probability",
      )
      .eq("organization_id", input.organizationId)
      .eq("id", input.leadId)
      .single(),
    admin
      .from("properties")
      .select(
        "id,organization_id,title,slug,share_slug,property_code,property_type,category,listing_type,city,locality,location,address,pincode,latitude,longitude,price,negotiable,maintenance,booking_amount,carpet_area,builtup_area,size_sqft,bedrooms,bathrooms,balconies,floor,total_floors,facing,furnishing,furnishing_status,availability_status,description,amenities,highlights,tags,notes,owner_name,developer_name,broker_name,views,shares,enquiries,site_visits,match_score,brochure_count,created_at,updated_at",
      )
      .eq("organization_id", input.organizationId)
      .order("match_score", { ascending: false })
      .order("updated_at", { ascending: false })
      .limit(100),
  ]);

  if (leadRes.error || !leadRes.data) throw leadRes.error ?? new Error("Lead not found");
  if (propertiesRes.error) throw propertiesRes.error;

  const lead = leadRes.data as unknown as Lead;
  const properties = (propertiesRes.data ?? []) as Record<string, unknown>[];
  const ranked = rankPropertyMatches(lead, properties as PropertyRecord[], input.limit ?? 8);

  const saved = await Promise.all(
    ranked.map(async (match) => {
      await createPropertyMatchRecord({
        organizationId: input.organizationId,
        leadId: input.leadId,
        propertyId: match.property.id,
        matchScore: match.matchScore,
        explanation: match.reasons.join(" • "),
        matchReasons: match.reasons.map((reason) => ({ reason })),
      });
      return match;
    }),
  );

  return saved;
}


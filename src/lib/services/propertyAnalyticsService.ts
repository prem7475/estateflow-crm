import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function fetchPropertyAnalytics(organizationId: string) {
  const admin = createSupabaseAdminClient();
  const [propertiesRes, sharesRes, viewsRes, matchesRes, visitsRes] = await Promise.all([
    admin.from("properties").select("id,availability_status,city,created_at,views,shares,enquiries,site_visits,match_score").eq("organization_id", organizationId),
    admin.from("property_shares").select("id,property_id,created_at").eq("organization_id", organizationId),
    admin.from("property_views").select("id,property_id,created_at").eq("organization_id", organizationId),
    admin.from("property_matches").select("id,property_id,match_score,created_at").eq("organization_id", organizationId),
    admin.from("property_visits").select("id,property_id,status,scheduled_at,created_at").eq("organization_id", organizationId),
  ]);

  if (propertiesRes.error) throw propertiesRes.error;
  if (sharesRes.error) throw sharesRes.error;
  if (viewsRes.error) throw viewsRes.error;
  if (matchesRes.error) throw matchesRes.error;
  if (visitsRes.error) throw visitsRes.error;

  const properties = (propertiesRes.data ?? []) as Array<Record<string, unknown>>;
  const countBy = (key: string) => properties.reduce<Record<string, number>>((acc, row) => {
    const value = String(row[key] ?? "unknown");
    acc[value] = (acc[value] ?? 0) + 1;
    return acc;
  }, {});

  return {
    totalProperties: properties.length,
    byStatus: countBy("availability_status"),
    byCity: countBy("city"),
    totalViews: properties.reduce((sum, row) => sum + Number(row.views ?? 0), 0),
    totalShares: sharesRes.data?.length ?? 0,
    totalEnquiries: properties.reduce((sum, row) => sum + Number(row.enquiries ?? 0), 0),
    totalVisits: visitsRes.data?.length ?? 0,
    topMatchScore: Math.max(0, ...properties.map((row) => Number(row.match_score ?? 0))),
    recentMatches: matchesRes.data?.length ?? 0,
    recentViews: viewsRes.data?.length ?? 0,
  };
}


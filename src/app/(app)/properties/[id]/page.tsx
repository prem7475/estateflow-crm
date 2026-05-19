import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { requireProfile } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LinkButton } from "@/components/ui/link-button";

export default async function PropertyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireProfile();
  const supabase = await createSupabaseServerClient();

  const { data: property, error } = await supabase
    .from("properties")
    .select(
      "id,title,location,address,property_type,price,size_sqft,bedrooms,bathrooms,floor,furnishing_status,availability_status,description,share_slug,created_at",
    )
    .eq("id", (await params).id)
    .single();
  if (error || !property) notFound();

  const { data: images } = await supabase
    .from("property_images")
    .select("id,path,bucket,sort_order,created_at")
    .eq("property_id", property.id)
    .order("sort_order", { ascending: true });

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold truncate">{property.title}</h1>
          <p className="text-sm text-muted-foreground truncate">{property.location ?? "—"}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge variant="secondary">{property.availability_status}</Badge>
            <Badge>{property.property_type}</Badge>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          {property.share_slug ? (
            <LinkButton href={`/share/property/${property.share_slug}`} target="_blank" rel="noreferrer" size="sm" variant="secondary">
              Public link
            </LinkButton>
          ) : null}
          <LinkButton href="/properties" size="sm" variant="outline">
            Back
          </LinkButton>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Price</span>
              <span>{property.price ? `₹${Number(property.price).toLocaleString()}` : "—"}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Size</span>
              <span>{property.size_sqft ? `${property.size_sqft} sqft` : "—"}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Beds/Baths</span>
              <span>
                {property.bedrooms ?? "—"}/{property.bathrooms ?? "—"}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">Address</span>
              <span className="text-right">{property.address ?? "—"}</span>
            </div>
            {property.description ? <p className="pt-2 text-muted-foreground">{property.description}</p> : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Images</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {(images ?? []).length === 0 ? (
              <p className="text-muted-foreground">No images yet. Upload UI is next (Supabase Storage bucket: `property-images`).</p>
            ) : (
              (images ?? []).map((img) => (
                <div key={img.id} className="rounded-md border p-3">
                  <div className="font-medium">Image</div>
                  <div className="text-xs text-muted-foreground">{img.bucket}/{img.path}</div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

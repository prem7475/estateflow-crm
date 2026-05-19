import { notFound } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function PublicPropertySharePage({ params }: { params: Promise<{ slug: string }> }) {
  const admin = createSupabaseAdminClient();
  const { data: property, error } = await admin
    .from("properties")
    .select("id,title,location,address,property_type,price,size_sqft,bedrooms,bathrooms,description,share_slug")
    .eq("share_slug", (await params).slug)
    .single();
  if (error || !property) notFound();

  const { data: images } = await admin
    .from("property_images")
    .select("bucket,path,sort_order")
    .eq("property_id", property.id)
    .order("sort_order", { ascending: true })
    .limit(12);

  const signed = await Promise.all(
    (images ?? []).map(async (img) => {
      const { data } = await admin.storage.from(img.bucket).createSignedUrl(img.path, 60 * 60);
      return { ...img, url: data?.signedUrl ?? null };
    }),
  );

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-2xl p-4 space-y-4">
        <div>
          <div className="text-sm text-muted-foreground">EstateFlow CRM Share</div>
          <h1 className="text-2xl font-semibold">{property.title}</h1>
          <div className="mt-1 text-sm text-muted-foreground">
            {property.location ?? "—"} • {property.property_type}
          </div>
        </div>

        <div className="rounded-lg border p-4 space-y-2">
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-muted-foreground">Price</span>
            <span>{property.price ? `₹${Number(property.price).toLocaleString()}` : "—"}</span>
          </div>
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-muted-foreground">Size</span>
            <span>{property.size_sqft ? `${property.size_sqft} sqft` : "—"}</span>
          </div>
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-muted-foreground">Beds/Baths</span>
            <span>
              {property.bedrooms ?? "—"}/{property.bathrooms ?? "—"}
            </span>
          </div>
          {property.address ? <div className="pt-2 text-sm text-muted-foreground">{property.address}</div> : null}
          {property.description ? <div className="pt-2 text-sm">{property.description}</div> : null}
        </div>

        <div className="space-y-2">
          <div className="font-medium">Photos</div>
          {signed.length === 0 ? (
            <div className="text-sm text-muted-foreground">Photos not uploaded yet.</div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {signed.map((img) => (
                <div key={`${img.bucket}/${img.path}`} className="overflow-hidden rounded-md border bg-muted/20">
                  {img.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img.url} alt="Property photo" className="h-40 w-full object-cover" />
                  ) : (
                    <div className="p-3 text-xs text-muted-foreground">{img.bucket}/{img.path}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

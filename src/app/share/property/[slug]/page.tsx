import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, Download, MapPin, MessageSquare, PhoneCall, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { fetchPropertyBySlug, fetchPropertyDetail } from "@/lib/services/propertyService";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PublicPropertySharePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const property = await fetchPropertyBySlug(slug);
  if (!property) notFound();

  const detail = await fetchPropertyDetail(property.organization_id, property.id);
  const title = detail.property.title;
  const location = detail.property.locality ?? detail.property.location ?? detail.property.city ?? "Unknown";
  const price = detail.property.price ? `₹${Number(detail.property.price).toLocaleString()}` : "Price on request";
  const hero = detail.images[0]?.url ?? null;

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-5xl px-4 py-4 pb-28 sm:px-6 lg:py-8">
        <div className="overflow-hidden rounded-[2rem] border bg-card shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
          <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
            <div className="relative min-h-[260px] bg-muted/30">
              {hero ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={hero} alt={title} className="h-full min-h-[260px] w-full object-cover" />
              ) : (
                <div className="flex min-h-[260px] items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.2),_transparent_45%),linear-gradient(135deg,_rgba(15,23,42,0.92),_rgba(15,23,42,0.8))] text-white">
                  <Building2 className="h-12 w-12 opacity-80" />
                </div>
              )}
              <div className="absolute left-4 top-4 flex gap-2">
                <Badge className="rounded-full bg-background/90 text-foreground">{detail.property.availability_status.replaceAll("_", " ")}</Badge>
                <Badge variant="secondary" className="rounded-full">
                  {detail.property.property_type}
                </Badge>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
                <Sparkles className="h-4 w-4 text-primary" />
                EstateFlow Property
              </div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight">{title}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {location}
                </span>
                <span>•</span>
                <span>{price}</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {[detail.property.category, detail.property.listing_type, detail.property.facing].filter(Boolean).map((item) => (
                  <Badge key={item!} variant="outline" className="rounded-full px-3 py-1">
                    {String(item).replaceAll("_", " ")}
                  </Badge>
                ))}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat label="Bedrooms" value={detail.property.bedrooms ?? "—"} />
                <Stat label="Bathrooms" value={detail.property.bathrooms ?? "—"} />
                <Stat label="Area" value={detail.property.builtup_area ?? detail.property.carpet_area ?? detail.property.size_sqft ?? "—"} />
                <Stat label="Match" value={`${detail.property.match_score}%`} />
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <a
                  href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${title} • ${price}`)}`}
                  className={cn(buttonVariants({ className: "rounded-2xl" }))}
                >
                  <MessageSquare className="h-4 w-4" />
                  Enquire
                </a>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${title} • ${price}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className={cn(buttonVariants({ variant: "outline", className: "rounded-2xl" }))}
                >
                  <PhoneCall className="h-4 w-4" />
                  WhatsApp
                </a>
                <Link href="#gallery" className={cn(buttonVariants({ variant: "outline", className: "rounded-2xl" }))}>
                  <Download className="h-4 w-4" />
                  Brochure
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_0.8fr]">
          <div className="space-y-4">
            <div id="gallery">
              <Section title="Gallery">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {detail.images.length === 0 ? (
                    <div className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">Photos not uploaded yet.</div>
                  ) : (
                    detail.images.slice(0, 6).map((image) => (
                      <div key={image.id} className="overflow-hidden rounded-2xl border bg-muted/20">
                        {image.url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={image.url} alt={image.caption ?? title} className="h-44 w-full object-cover" />
                        ) : (
                          <div className="grid h-44 place-items-center text-xs text-muted-foreground">{image.caption ?? "Image"}</div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </Section>
            </div>

            <Section title="Highlights">
              <div className="flex flex-wrap gap-2">
                {[...detail.property.highlights, ...detail.property.amenities].slice(0, 18).map((item) => (
                  <Badge key={item} variant="secondary" className="rounded-full px-3 py-1">
                    {item}
                  </Badge>
                ))}
                {[...detail.property.highlights, ...detail.property.amenities].length === 0 ? (
                  <div className="text-sm text-muted-foreground">Highlights will appear here once added by the team.</div>
                ) : null}
              </div>
            </Section>

            <Section title="Description">
              <p className="text-sm leading-6 text-muted-foreground">{detail.property.description ?? "Description not available."}</p>
            </Section>
          </div>

          <div className="space-y-4">
            <Section title="Quick facts">
              <div className="space-y-2">
                <Row label="Address" value={detail.property.address ?? "—"} />
                <Row label="City" value={detail.property.city ?? "—"} />
                <Row label="Locality" value={detail.property.locality ?? "—"} />
                <Row label="Pincode" value={detail.property.pincode ?? "—"} />
                <Row label="Owner" value={detail.property.owner_name ?? detail.property.developer_name ?? detail.property.broker_name ?? "—"} />
              </div>
            </Section>

            <Section title="Contact">
              <div className="space-y-2 text-sm text-muted-foreground">
                <div>Need a site visit or more details?</div>
                <button className={buttonVariants({ className: "w-full rounded-2xl" })}>
                  <PhoneCall className="h-4 w-4" />
                  Call now
                </button>
                <button className={buttonVariants({ variant: "outline", className: "w-full rounded-2xl" })}>
                  <MessageSquare className="h-4 w-4" />
                  Send WhatsApp
                </button>
              </div>
            </Section>
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[1.75rem] border bg-card p-4 shadow-[0_12px_40px_rgba(15,23,42,0.04)]">
      <div className="text-sm font-semibold">{title}</div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border bg-muted/20 px-3 py-2">
      <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border bg-muted/20 px-3 py-3">
      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm font-semibold">{value}</div>
    </div>
  );
}

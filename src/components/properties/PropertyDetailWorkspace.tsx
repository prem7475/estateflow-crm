"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  CalendarClock,
  Copy,
  Eye,
  FileText,
  MapPin,
  MessageSquare,
  PencilLine,
  Share2,
  Smartphone,
  SquareChartGantt,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type MediaItem = {
  id: string;
  bucket: string;
  path: string;
  url?: string | null;
  caption?: string | null;
  title?: string | null;
  document_type?: string | null;
  file_name?: string | null;
};

type PropertyBundle = {
  property: {
    id: string;
    title: string;
    slug: string | null;
    share_slug: string | null;
    property_code: string | null;
    property_type: string;
    category: string | null;
    listing_type: string | null;
    city: string | null;
    locality: string | null;
    location: string | null;
    address: string | null;
    pincode: string | null;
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
    availability_status: string;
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
  };
  images: MediaItem[];
  documents: MediaItem[];
  videos: MediaItem[];
  owners: Array<{ id: string; name: string; owner_kind: string; phone: string | null; email: string | null; notes: string | null }>;
  visits: Array<{ id: string; scheduled_at: string; status: string; notes: string | null; outcome: string | null }>;
  matches: Array<{ id: string; lead_id: string; match_score: number; explanation: string | null; status: string }>;
  shares: Array<{ id: string; channel: string; share_link: string; recipient: string | null; created_at: string }>;
  shareUrl: string;
  uploadAction: (formData: FormData) => Promise<void>;
  scheduleVisitAction: (formData: FormData) => Promise<void>;
};

const sections = ["Overview", "Amenities", "Gallery", "Documents", "Notes", "Lead Matches", "Performance", "Activity"] as const;

export function PropertyDetailWorkspace(bundle: PropertyBundle) {
  const [activeSection, setActiveSection] = useState<(typeof sections)[number]>("Overview");
  const [galleryIndex, setGalleryIndex] = useState(0);
  const shareText = bundle.shareUrl;
  const hero = bundle.images[galleryIndex] ?? bundle.images[0] ?? null;
  const price = bundle.property.price ? `₹${Number(bundle.property.price).toLocaleString()}` : "—";
  const area = bundle.property.builtup_area ?? bundle.property.carpet_area ?? bundle.property.size_sqft;

  const tabContent = useMemo(() => {
    switch (activeSection) {
      case "Overview":
        return (
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="rounded-[1.75rem] border bg-background lg:col-span-2">
              <CardContent className="p-4">
                <div className="text-sm font-semibold">Overview</div>
                <p className="mt-2 text-sm text-muted-foreground">{bundle.property.description ?? "No description yet."}</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Stat label="Property code" value={bundle.property.property_code ?? "—"} />
                  <Stat label="Category" value={bundle.property.category ?? "—"} />
                  <Stat label="Listing type" value={bundle.property.listing_type ?? "—"} />
                  <Stat label="Negotiable" value={bundle.property.negotiable ? "Yes" : "No"} />
                </div>
              </CardContent>
            </Card>
            <Card className="rounded-[1.75rem] border bg-background">
              <CardContent className="p-4">
                <div className="text-sm font-semibold">Quick facts</div>
                <div className="mt-3 space-y-2">
                  <Fact label="Bedrooms" value={bundle.property.bedrooms ?? "—"} />
                  <Fact label="Bathrooms" value={bundle.property.bathrooms ?? "—"} />
                  <Fact label="Balconies" value={bundle.property.balconies ?? "—"} />
                  <Fact label="Floor" value={bundle.property.floor ?? "—"} />
                  <Fact label="Total floors" value={bundle.property.total_floors ?? "—"} />
                </div>
              </CardContent>
            </Card>
          </div>
        );
      case "Amenities":
        return (
          <Card className="rounded-[1.75rem] border bg-background">
            <CardContent className="p-4">
              <div className="text-sm font-semibold">Amenities & highlights</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {[...bundle.property.amenities, ...bundle.property.highlights, ...bundle.property.tags].map((item) => (
                  <Badge key={item} variant="secondary" className="rounded-full px-3 py-1">
                    {item}
                  </Badge>
                ))}
                {bundle.property.amenities.length === 0 && bundle.property.highlights.length === 0 ? (
                  <div className="text-sm text-muted-foreground">No amenities yet.</div>
                ) : null}
              </div>
            </CardContent>
          </Card>
        );
      case "Gallery":
        return (
          <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
            <Card className="rounded-[1.75rem] border bg-background">
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold">Media manager</div>
                  <Badge variant="outline" className="rounded-full">{bundle.images.length} images</Badge>
                </div>
                <form action={bundle.uploadAction} className="mt-4 space-y-3" encType="multipart/form-data">
                  <input type="hidden" name="propertyId" value={bundle.property.id} />
                  <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                    <select name="mediaKind" className="h-11 rounded-2xl border bg-background px-3 text-sm">
                      <option value="image">Images</option>
                      <option value="document">Brochure / Document</option>
                      <option value="video">Video</option>
                    </select>
                    <Button type="submit" className="h-11 rounded-2xl">
                      <Upload className="h-4 w-4" />
                      Upload
                    </Button>
                  </div>
                  <Input type="file" name="files" multiple className="h-11 rounded-2xl" />
                </form>
              </CardContent>
            </Card>
            <Card className="rounded-[1.75rem] border bg-background">
              <CardContent className="p-4">
                <div className="text-sm font-semibold">Gallery preview</div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {bundle.images.length === 0 ? (
                    <div className="col-span-3 rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">No images uploaded yet.</div>
                  ) : (
                    bundle.images.slice(0, 6).map((image, index) => (
                      <button
                        key={image.id}
                        type="button"
                        onClick={() => setGalleryIndex(index)}
                        className={cn("overflow-hidden rounded-2xl border", galleryIndex === index && "ring-2 ring-primary")}
                      >
                        {image.url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={image.url} alt={image.caption ?? "Property image"} className="h-24 w-full object-cover" />
                        ) : (
                          <div className="grid h-24 place-items-center bg-muted/30 text-xs text-muted-foreground">{image.caption ?? "Image"}</div>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        );
      case "Documents":
        return (
          <Card className="rounded-[1.75rem] border bg-background">
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold">Documents & brochures</div>
                <Badge variant="outline" className="rounded-full">{bundle.documents.length} files</Badge>
              </div>
              <div className="mt-3 space-y-2">
                {bundle.documents.length === 0 ? (
                  <div className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">Upload brochures, floor plans, and PDFs here.</div>
                ) : (
                  bundle.documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between rounded-2xl border bg-muted/20 px-3 py-3 text-sm">
                      <div className="min-w-0">
                        <div className="truncate font-medium">{doc.file_name ?? doc.title ?? "Document"}</div>
                        <div className="text-xs text-muted-foreground">{doc.document_type ?? "brochure"}</div>
                      </div>
                      <Button variant="ghost" size="icon" className="rounded-2xl">
                        <FileText className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        );
      case "Notes":
        return (
          <Card className="rounded-[1.75rem] border bg-background">
            <CardContent className="p-4">
              <div className="text-sm font-semibold">Notes</div>
              <p className="mt-2 text-sm text-muted-foreground">{bundle.property.notes ?? "Add internal notes about pricing, owner intent, and follow-up context."}</p>
            </CardContent>
          </Card>
        );
      case "Lead Matches":
        return (
          <div className="grid gap-3 lg:grid-cols-2">
            {bundle.matches.length === 0 ? (
              <Card className="rounded-[1.75rem] border bg-background lg:col-span-2">
                <CardContent className="p-6 text-sm text-muted-foreground">No lead matches yet. Matches will surface automatically from lead preferences.</CardContent>
              </Card>
            ) : (
              bundle.matches.map((match) => (
                <Card key={match.id} className="rounded-[1.75rem] border bg-background">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm font-semibold">Lead {match.lead_id.slice(0, 6)}</div>
                      <Badge variant="secondary" className="rounded-full">{match.match_score}%</Badge>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">{match.explanation ?? "Budget, location, and type match."}</p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        );
      case "Performance":
        return (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Views" value={bundle.property.views} icon={<Eye className="h-4 w-4" />} />
            <Metric label="Shares" value={bundle.property.shares} icon={<Share2 className="h-4 w-4" />} />
            <Metric label="Enquiries" value={bundle.property.enquiries} icon={<MessageSquare className="h-4 w-4" />} />
            <Metric label="Visits" value={bundle.property.site_visits} icon={<MapPin className="h-4 w-4" />} />
          </div>
        );
      case "Activity":
        return (
          <div className="grid gap-3 lg:grid-cols-2">
            <Card className="rounded-[1.75rem] border bg-background">
              <CardContent className="p-4">
                <div className="text-sm font-semibold">Share history</div>
                <div className="mt-3 space-y-2">
                  {bundle.shares.length === 0 ? (
                    <div className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">No shares yet.</div>
                  ) : (
                    bundle.shares.slice(0, 6).map((share) => (
                      <div key={share.id} className="rounded-2xl border bg-muted/20 px-3 py-2 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-medium">{share.channel.replaceAll("_", " ")}</div>
                          <div className="text-xs text-muted-foreground">{new Date(share.created_at).toLocaleString()}</div>
                        </div>
                        <div className="mt-1 truncate text-xs text-muted-foreground">{share.share_link}</div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
            <Card id="property-visit-scheduler" className="rounded-[1.75rem] border bg-background">
              <CardContent className="p-4">
                <div className="text-sm font-semibold">Visit scheduler</div>
                <form action={bundle.scheduleVisitAction} className="mt-3 space-y-3">
                  <input type="hidden" name="propertyId" value={bundle.property.id} />
                  <Input name="leadId" placeholder="Lead ID (optional)" className="h-11 rounded-2xl" />
                  <Input name="assignedTo" placeholder="Assign executive (optional)" className="h-11 rounded-2xl" />
                  <Input name="scheduledAt" type="datetime-local" className="h-11 rounded-2xl" />
                  <Textarea name="notes" placeholder="Notes for the visit" className="min-h-[110px] rounded-2xl" />
                  <Button type="submit" className="w-full rounded-2xl">
                    <CalendarClock className="h-4 w-4" />
                    Schedule visit
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        );
    }
  }, [activeSection, bundle, galleryIndex]);

  return (
    <div className="space-y-4 pb-24">
      <Card className="overflow-hidden rounded-[2rem] border bg-card/90 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
        <div className="grid gap-0 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="relative min-h-[280px] bg-muted/40">
            {hero?.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={hero.url} alt={bundle.property.title} className="h-full min-h-[280px] w-full object-cover" />
            ) : (
              <div className="flex min-h-[280px] items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.2),_transparent_45%),linear-gradient(135deg,_rgba(15,23,42,0.92),_rgba(15,23,42,0.82))] text-white">
                <SquareChartGantt className="h-12 w-12 opacity-80" />
              </div>
            )}
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              <Badge className="rounded-full bg-background/90 text-foreground">{bundle.property.availability_status.replaceAll("_", " ")}</Badge>
              <Badge variant="secondary" className="rounded-full">{bundle.property.property_type}</Badge>
            </div>
          </div>

          <div className="flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">Property workspace</div>
                  <h1 className="mt-2 text-2xl font-semibold tracking-tight">{bundle.property.title}</h1>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {bundle.property.locality ?? bundle.property.location ?? bundle.property.city ?? "Unknown"}
                    </span>
                    <span>•</span>
                    <span>{price}</span>
                    <span>•</span>
                    <span>{area ? `${area} sqft` : "Area n/a"}</span>
                  </div>
                </div>
                <div className="rounded-2xl border bg-muted/20 px-3 py-2 text-right">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Match</div>
                  <div className="text-xl font-semibold">{bundle.property.match_score}%</div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {[bundle.property.city, bundle.property.category, bundle.property.listing_type, bundle.property.facing].filter(Boolean).map((item) => (
                  <Badge key={item!} variant="outline" className="rounded-full px-3 py-1">
                    {String(item).replaceAll("_", " ")}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <TopStat label="Views" value={bundle.property.views} />
              <TopStat label="Shares" value={bundle.property.shares} />
              <TopStat label="Visits" value={bundle.property.site_visits} />
            </div>
          </div>
        </div>
      </Card>

      <div className="sticky top-[4.25rem] z-20 flex gap-2 overflow-x-auto rounded-[1.5rem] border bg-background/85 p-2 backdrop-blur">
        <ActionButton icon={<Share2 className="h-4 w-4" />} label="Share" onClick={() => window.open(bundle.shareUrl, "_blank", "noopener,noreferrer")} />
        <ActionButton icon={<Smartphone className="h-4 w-4" />} label="WhatsApp" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(bundle.shareUrl)}`, "_blank", "noopener,noreferrer")} />
        <ActionButton icon={<PencilLine className="h-4 w-4" />} label="Edit" onClick={() => window.location.assign(`/properties/${bundle.property.id}/edit`)} />
        <ActionButton icon={<CalendarClock className="h-4 w-4" />} label="Site visit" onClick={() => document.getElementById("property-visit-scheduler")?.scrollIntoView({ behavior: "smooth", block: "center" })} />
        <div className="ml-auto flex items-center gap-2 rounded-2xl border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
          <Copy className="h-3.5 w-3.5" />
          <span className="max-w-[220px] truncate">{shareText}</span>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {sections.map((section) => (
          <button
            key={section}
            type="button"
            onClick={() => setActiveSection(section)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-2 text-xs font-semibold transition-colors",
              activeSection === section ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted/40",
            )}
          >
            {section}
          </button>
        ))}
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {tabContent}
      </motion.div>
    </div>
  );
}

function ActionButton({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-2xl border bg-background px-3 py-2 text-sm font-medium hover:bg-muted/40"
    >
      {icon}
      {label}
    </button>
  );
}

function TopStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border bg-background px-3 py-2">
      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
      <div className="mt-1 text-base font-semibold">{value}</div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border bg-muted/20 px-3 py-2">
      <div className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm font-medium">{value}</div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border bg-muted/20 px-3 py-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function Metric({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <Card className="rounded-[1.75rem] border bg-background">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {icon}
          {label}
        </div>
        <div className="mt-2 text-2xl font-semibold">{value}</div>
      </CardContent>
    </Card>
  );
}

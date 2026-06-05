"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  ChevronRight,
  Eye,
  GalleryVerticalEnd,
  Globe,
  Layers3,
  MapPinned,
  Search,
  SlidersHorizontal,
  Share2,
  SquareDashedBottomCode,
  SquareStack,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type ExplorerProperty = {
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
  price: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  builtup_area: number | null;
  carpet_area: number | null;
  availability_status: string;
  match_score: number;
  heroImageUrl?: string | null;
  views: number;
  shares: number;
  enquiries: number;
  site_visits: number;
  images?: Array<{ id: string; url: string | null; caption?: string | null }>;
  tags?: string[];
  highlights?: string[];
};

type ExplorerAnalytics = {
  totalProperties: number;
  totalViews: number;
  totalShares: number;
  totalVisits: number;
  byStatus: Record<string, number>;
  byCity: Record<string, number>;
};

const filterLabels = [
  { key: "available", label: "Available" },
  { key: "hold", label: "Hold" },
  { key: "sold", label: "Sold" },
  { key: "rented", label: "Rented" },
  { key: "upcoming", label: "Upcoming" },
] as const;

export function PropertyExplorer({
  properties,
  analytics,
}: {
  properties: ExplorerProperty[];
  analytics: ExplorerAnalytics;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [city, setCity] = useState<string>("all");
  const [view, setView] = useState<"grid" | "list" | "map">("grid");
  const [visibleCount, setVisibleCount] = useState(9);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return properties.filter((property) => {
      const matchesSearch =
        !query ||
        [property.title, property.locality, property.location, property.city, property.property_code]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));
      const matchesStatus = status === "all" || property.availability_status === status;
      const matchesCity = city === "all" || (property.city ?? property.location ?? property.locality ?? "").toLowerCase() === city.toLowerCase();
      return matchesSearch && matchesStatus && matchesCity;
    });
  }, [properties, search, status, city]);

  const visible = filtered.slice(0, visibleCount);

  useEffect(() => {
    setVisibleCount(9);
  }, [search, status, city, view]);

  useEffect(() => {
    const element = sentinelRef.current;
    if (!element) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setVisibleCount((value) => Math.min(filtered.length, value + 8));
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [filtered.length]);

  const compareItems = properties.filter((property) => compareIds.includes(property.id)).slice(0, 3);

  return (
    <div className="space-y-4 pb-24">
      <Card className="rounded-[2rem] border bg-card/80 shadow-[0_16px_50px_rgba(15,23,42,0.08)]">
        <CardContent className="p-4">
          <div className="grid gap-3 lg:grid-cols-[1.25fr_0.75fr]">
            <div className="rounded-[1.75rem] border bg-background p-4">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
                <SquareDashedBottomCode className="h-4 w-4" />
                Property explorer
              </div>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight">Search inventory in seconds</h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                Premium, inventory-centric explorer with instant search, saved status filters, comparison mode, and a visual performance layer.
              </p>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <MiniStat label="Inventory" value={analytics.totalProperties} icon={<Building2 className="h-4 w-4" />} />
              <MiniStat label="Views" value={analytics.totalViews} icon={<Eye className="h-4 w-4" />} />
              <MiniStat label="Shares" value={analytics.totalShares} icon={<Share2 className="h-4 w-4" />} />
              <MiniStat label="Site visits" value={analytics.totalVisits} icon={<MapPinned className="h-4 w-4" />} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="sticky top-[4.25rem] z-20 space-y-3 rounded-[1.75rem] border bg-background/80 p-3 backdrop-blur">
        <div className="flex gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-2xl border bg-background px-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, locality, code, city..."
              className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            />
          </div>
          <Button variant="outline" size="icon" className="rounded-2xl" onClick={() => setFilterSheetOpen(true)}>
            <SlidersHorizontal className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <FilterChip active={status === "all"} label="All" onClick={() => setStatus("all")} />
          {filterLabels.map((chip) => (
            <FilterChip key={chip.key} active={status === chip.key} label={chip.label} onClick={() => setStatus(chip.key)} />
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <FilterChip active={city === "all"} label="All cities" onClick={() => setCity("all")} />
          {Object.entries(analytics.byCity).slice(0, 6).map(([cityName]) => (
            <FilterChip key={cityName} active={city === cityName} label={cityName} onClick={() => setCity(cityName)} />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="text-sm text-muted-foreground">
            {filtered.length} matches • {visible.length} shown
          </div>
          <div className="flex gap-2">
            <ViewToggle active={view === "grid"} onClick={() => setView("grid")} icon={<SquareStack className="h-4 w-4" />} />
            <ViewToggle active={view === "list"} onClick={() => setView("list")} icon={<Layers3 className="h-4 w-4" />} />
            <ViewToggle active={view === "map"} onClick={() => setView("map")} icon={<Globe className="h-4 w-4" />} />
          </div>
        </div>
      </div>

      {view === "map" ? (
        <Card className="rounded-[2rem] border bg-card/80">
          <CardContent className="p-4">
            <div className="rounded-[1.75rem] border bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.2),_transparent_48%),linear-gradient(180deg,_rgba(15,23,42,0.04),_rgba(15,23,42,0.02))] p-6">
              <div className="flex items-center gap-2 text-sm font-medium">
                <MapPinned className="h-4 w-4 text-primary" />
                Map view placeholder
              </div>
              <div className="mt-2 text-sm text-muted-foreground">
                Locations and hot clusters can be plotted here with real geospatial pins once map tiles are configured.
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {visible.slice(0, 6).map((property) => (
                  <div key={property.id} className="rounded-2xl border bg-background/90 p-3">
                    <div className="text-sm font-semibold">{property.title}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{property.locality ?? property.location ?? property.city ?? "Unknown"}</div>
                    <div className="mt-2 text-xs text-muted-foreground">Match {property.match_score}%</div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className={cn("grid gap-3", view === "grid" ? "sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-1")}>
          <AnimatePresence>
            {visible.map((property, index) => (
              <motion.div
                key={property.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, delay: index * 0.015 }}
              >
                <PropertyExplorerCard
                  property={property}
                  view={view}
                  isCompared={compareIds.includes(property.id)}
                  onCompare={() =>
                    setCompareIds((current) =>
                      current.includes(property.id) ? current.filter((item) => item !== property.id) : [...current, property.id].slice(0, 3),
                    )
                  }
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {visible.length < filtered.length ? (
        <div ref={sentinelRef} className="flex justify-center py-3">
          <Button variant="outline" className="rounded-2xl" onClick={() => setVisibleCount((value) => value + 8)}>
            Load more
          </Button>
        </div>
      ) : null}

      <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
        <SheetContent side="bottom" className="rounded-t-[2rem] p-0">
          <div className="border-b px-5 py-4">
            <SheetHeader>
              <SheetTitle>Advanced filters</SheetTitle>
            </SheetHeader>
          </div>
          <div className="grid gap-3 px-5 py-4 sm:grid-cols-2">
            <div className="space-y-2 rounded-2xl border bg-background p-3">
              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">City</div>
              <div className="flex flex-wrap gap-2">
                <FilterChip active={city === "all"} label="All" onClick={() => setCity("all")} />
                {Object.entries(analytics.byCity).slice(0, 8).map(([cityName]) => (
                  <FilterChip key={cityName} active={city === cityName} label={cityName} onClick={() => setCity(cityName)} />
                ))}
              </div>
            </div>
            <div className="space-y-2 rounded-2xl border bg-background p-3">
              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Availability</div>
              <div className="flex flex-wrap gap-2">
                <FilterChip active={status === "all"} label="All" onClick={() => setStatus("all")} />
                {filterLabels.map((chip) => (
                  <FilterChip key={chip.key} active={status === chip.key} label={chip.label} onClick={() => setStatus(chip.key)} />
                ))}
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {compareItems.length > 0 ? (
        <Card className="rounded-[2rem] border bg-card/80">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold">Compare shortlist</div>
                <div className="text-xs text-muted-foreground">Up to 3 properties at a time.</div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setCompareIds([])}>
                Clear
              </Button>
            </div>
            <div className="mt-3 grid gap-3 lg:grid-cols-3">
              {compareItems.map((property) => (
                <div key={property.id} className="rounded-[1.5rem] border bg-background p-4">
                  <div className="text-sm font-semibold">{property.title}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{property.locality ?? property.location ?? property.city}</div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <MiniCompare label="Price" value={property.price ? `₹${Number(property.price).toLocaleString()}` : "—"} />
                    <MiniCompare label="Area" value={property.builtup_area ? `${property.builtup_area} sqft` : property.carpet_area ? `${property.carpet_area} sqft` : "—"} />
                    <MiniCompare label="Status" value={property.availability_status.replaceAll("_", " ")} />
                    <MiniCompare label="Match" value={`${property.match_score}%`} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function PropertyExplorerCard({
  property,
  view,
  isCompared,
  onCompare,
}: {
  property: ExplorerProperty;
  view: "grid" | "list";
  isCompared: boolean;
  onCompare: () => void;
}) {
  const price = property.price ? `₹${Number(property.price).toLocaleString()}` : "—";
  const locality = property.locality ?? property.location ?? property.city ?? "Unknown";
  return (
    <Card className={cn("group overflow-hidden rounded-[2rem] border bg-card/80 transition-shadow hover:shadow-[0_18px_50px_rgba(15,23,42,0.12)]", isCompared && "ring-2 ring-primary/40")}>
      <CardContent className="p-0">
        <div className={cn("grid", view === "list" ? "md:grid-cols-[220px_1fr]" : "grid-cols-1")}>
          <div className="relative min-h-[220px] bg-muted/40">
            {property.heroImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={property.heroImageUrl} alt={property.title} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
            ) : (
              <div className="flex h-full min-h-[220px] items-center justify-center bg-[linear-gradient(135deg,_rgba(59,130,246,0.18),_rgba(14,165,233,0.08))] text-primary">
                <GalleryVerticalEnd className="h-10 w-10" />
              </div>
            )}
            <div className="absolute left-3 top-3 flex gap-2">
              <Badge className="rounded-full bg-background/90 text-foreground shadow-sm">{property.match_score}% match</Badge>
              <Badge variant="secondary" className="rounded-full">{property.availability_status.replaceAll("_", " ")}</Badge>
            </div>
          </div>

          <div className="flex flex-col justify-between p-4">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-base font-semibold">{property.title}</div>
                  <div className="mt-1 text-sm text-muted-foreground">{locality}</div>
                </div>
                <div className="text-right">
                  <div className="text-base font-semibold">{price}</div>
                  <div className="text-xs text-muted-foreground">{property.property_code ?? property.property_type}</div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                <Badge variant="outline" className="rounded-full">{property.bedrooms ?? "—"} BHK</Badge>
                <Badge variant="outline" className="rounded-full">{property.builtup_area ? `${property.builtup_area} sqft` : property.carpet_area ? `${property.carpet_area} sqft` : "Area —"}</Badge>
                {property.tags?.slice(0, 2).map((tag) => (
                  <Badge key={tag} variant="secondary" className="rounded-full">{tag}</Badge>
                ))}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/properties/${property.id}`} className={cn(buttonVariants({ variant: "secondary", className: "rounded-2xl" }))}>
                View
                <ChevronRight className="ml-1 h-4 w-4" />
              </Link>
              <Button variant="outline" className="rounded-2xl" onClick={onCompare}>
                {isCompared ? "Remove" : "Compare"}
              </Button>
              <Button variant="ghost" size="icon" className="rounded-2xl">
                <Share2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function MiniStat({ label, value, icon }: { label: string; value: number | string; icon: React.ReactNode }) {
  return (
    <div className="rounded-[1.5rem] border bg-background p-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-2 text-lg font-semibold">{value}</div>
    </div>
  );
}

function FilterChip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full border px-3 py-2 text-xs font-semibold transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted/50",
      )}
    >
      {label}
    </button>
  );
}

function ViewToggle({ active, onClick, icon }: { active: boolean; onClick: () => void; icon: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-2xl border transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted/50",
      )}
    >
      {icon}
    </button>
  );
}

function MiniCompare({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border bg-muted/20 p-3">
      <div className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm font-medium">{value}</div>
    </div>
  );
}

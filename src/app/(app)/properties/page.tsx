import { requireProfile } from "@/lib/auth/session";
import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { LinkButton } from "@/components/ui/link-button";
import { PropertyExplorer } from "@/components/properties/PropertyExplorer";
import { fetchPropertyCatalog } from "@/lib/services/propertyService";
import { fetchPropertyAnalytics } from "@/lib/services/propertyAnalyticsService";
import { Building2, Sparkles } from "lucide-react";

export default async function PropertiesPage() {
  const profile = await requireProfile();
  const [properties, analytics] = await Promise.all([
    fetchPropertyCatalog(profile.organization_id!, 40),
    fetchPropertyAnalytics(profile.organization_id!),
  ]);

  return (
    <PageContainer className="space-y-6 py-6">
      <SectionHeader
        title="Properties"
        description="Premium, searchable inventory with match-aware cards and performance tracking."
        right={
          <div className="flex gap-2">
            <LinkButton href="/properties/new" size="sm">
              <Building2 className="h-4 w-4" />
              Add property
            </LinkButton>
          </div>
        }
      />

      <div className="rounded-[2rem] border bg-card/70 p-4">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold">Property operating system</div>
            <p className="mt-1 text-sm text-muted-foreground">
              Inventory, media, shares, visits, and lead matching in one fast mobile-first workspace.
            </p>
          </div>
        </div>
      </div>

      <PropertyExplorer
        properties={properties.map((property) => ({
          ...property,
          images: property.images?.map((image) => ({
            id: image.id,
            url: image.url,
            caption: image.caption,
          })),
        }))}
        analytics={analytics}
      />
    </PageContainer>
  );
}

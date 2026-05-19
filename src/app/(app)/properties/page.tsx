import { requireProfile } from "@/lib/auth/session";
import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { SmartSearchBar } from "@/components/search/SmartSearchBar";
import { ResponsiveGrid } from "@/components/layout/ResponsiveGrid";
import { PropertyCard } from "@/components/crm/PropertyCard";
import { LinkButton } from "@/components/ui/link-button";

export default async function PropertiesPage() {
  await requireProfile();

  return (
    <PageContainer className="py-6 space-y-6">
      <SectionHeader
        title="Properties"
        description="Premium inventory cards with share-first layout (mock data)."
        right={
          <LinkButton href="/properties/new" size="sm">
            Add property
          </LinkButton>
        }
      />

      <SmartSearchBar placeholder="Search by location, type, price…" />

      <ResponsiveGrid className="lg:grid-cols-2">
        <PropertyCard title="Property 12 • 3BHK" location="Gurgaon • Golf Course Rd" priceLabel="₹1.2Cr" type="Apartment" availability="Available" />
        <PropertyCard title="Property 7 • Villa" location="Sohna • Gated community" priceLabel="₹2.4Cr" type="Villa" availability="Hold" />
        <PropertyCard title="Property 3 • Plot" location="Noida • Sector 50" priceLabel="₹95L" type="Plot" availability="Available" />
        <PropertyCard title="Property 19 • Commercial" location="Gurgaon • Cyber City" priceLabel="₹3.8Cr" type="Commercial" availability="Available" />
      </ResponsiveGrid>
    </PageContainer>
  );
}

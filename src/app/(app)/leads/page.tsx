import { requireProfile } from "@/lib/auth/session";
import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { SmartSearchBar } from "@/components/search/SmartSearchBar";
import { ResponsiveGrid } from "@/components/layout/ResponsiveGrid";
import { LeadCard } from "@/components/crm/LeadCard";
import { LinkButton } from "@/components/ui/link-button";
import { Filter } from "lucide-react";

export default async function LeadsPage(_props: { searchParams?: Promise<{ q?: string; status?: string }> }) {
  await requireProfile();

  return (
    <PageContainer className="py-6 space-y-6">
      <SectionHeader
        title="Leads"
        description="Premium list patterns, filters, and mobile-first cards (mock data for now)."
        right={
          <div className="flex gap-2">
            <LinkButton href="/leads/new" size="sm">
              Add lead
            </LinkButton>
            <LinkButton href="/leads" variant="outline" size="sm">
              <Filter className="h-4 w-4" /> Filters
            </LinkButton>
          </div>
        }
      />

      <SmartSearchBar placeholder="Search leads, phone, location…" />

      <ResponsiveGrid className="lg:grid-cols-2">
        <LeadCard name="Rahul Sharma" phone="+91 99999 99999" location="Gurgaon" status="Negotiation" temperature="Hot" />
        <LeadCard name="Priya Kapoor" phone="+91 88888 88888" location="Noida" status="Site Visit Scheduled" temperature="Warm" />
        <LeadCard name="Amit Verma" phone="+91 77777 77777" location="South Delhi" status="New" temperature="Cold" />
        <LeadCard name="Neha Jain" phone="+91 66666 66666" location="Dwarka" status="Contacted" temperature="Warm" />
      </ResponsiveGrid>
    </PageContainer>
  );
}

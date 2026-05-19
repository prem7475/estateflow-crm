import { requireProfile } from "@/lib/auth/session";
import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { ResponsiveGrid } from "@/components/layout/ResponsiveGrid";
import { MetricCard } from "@/components/crm/MetricCard";
import { QuickActionCard } from "@/components/crm/QuickActionCard";
import { LeadCard } from "@/components/crm/LeadCard";
import { PropertyCard } from "@/components/crm/PropertyCard";
import { ActivityCard } from "@/components/crm/ActivityCard";
import { ChartPlaceholder } from "@/components/dashboard/ChartPlaceholder";
import { LinkButton } from "@/components/ui/link-button";
import { Building2, CalendarCheck2, Flame, PhoneCall, Plus, Sparkles } from "lucide-react";

export default async function DashboardPage() {
  await requireProfile();

  return (
    <PageContainer className="py-6 space-y-6">
      <SectionHeader
        title="Dashboard"
        description="A premium, mobile-first CRM foundation with mock data placeholders."
        right={
          <div className="flex gap-2">
            <LinkButton href="/leads/new" size="sm">
              <Plus className="h-4 w-4" /> Lead
            </LinkButton>
            <LinkButton href="/properties/new" variant="outline" size="sm">
              <Building2 className="h-4 w-4" /> Property
            </LinkButton>
          </div>
        }
      />

      <ResponsiveGrid className="lg:grid-cols-4">
        <MetricCard label="New leads" value={12} hint="Today" icon={<Sparkles className="h-5 w-5" />} />
        <MetricCard label="Calls" value={38} hint="Today" icon={<PhoneCall className="h-5 w-5" />} />
        <MetricCard label="Follow-ups due" value={7} hint="Next 24h" icon={<CalendarCheck2 className="h-5 w-5" />} />
        <MetricCard label="Hot leads" value={5} hint="High intent" icon={<Flame className="h-5 w-5" />} />
      </ResponsiveGrid>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <ChartPlaceholder title="Lead funnel (mock)" subtitle="Conversion stages preview" />
          <div className="grid gap-3 sm:grid-cols-2">
            <QuickActionCard
              title="One-click follow-up"
              description="Fast templates, minimal typing, consistent touch targets."
              href="/followups"
              icon={<CalendarCheck2 className="h-4 w-4" />}
            />
            <QuickActionCard
              title="Instant call bridge"
              description="Call agent first, then auto-bridge to the lead."
              href="/leads"
              icon={<PhoneCall className="h-4 w-4" />}
            />
          </div>
        </div>

        <div className="space-y-4">
          <ChartPlaceholder title="Team attendance (mock)" subtitle="Who’s checked in right now" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-3">
          <div className="text-sm font-semibold">Hot leads</div>
          <div className="space-y-2">
            <LeadCard name="Rahul Sharma" phone="+91 99999 99999" location="Gurgaon" status="Negotiation" temperature="Hot" />
            <LeadCard name="Priya Kapoor" phone="+91 88888 88888" location="Noida" status="Site Visit Scheduled" temperature="Warm" />
            <LeadCard name="Amit Verma" phone="+91 77777 77777" location="South Delhi" status="New" temperature="Cold" />
          </div>
        </div>
        <div className="space-y-3">
          <div className="text-sm font-semibold">Recommended inventory</div>
          <div className="space-y-2">
            <PropertyCard title="Property 12 • 3BHK" location="Gurgaon • Golf Course Rd" priceLabel="₹1.2Cr" type="Apartment" availability="Available" />
            <PropertyCard title="Property 7 • Villa" location="Sohna • Gated community" priceLabel="₹2.4Cr" type="Villa" availability="Hold" />
            <PropertyCard title="Property 3 • Plot" location="Noida • Sector 50" priceLabel="₹95L" type="Plot" availability="Available" />
          </div>
        </div>
        <div className="space-y-3">
          <div className="text-sm font-semibold">Recent activity</div>
          <div className="space-y-2">
            <ActivityCard type="call" title="Connected call" description="Rahul Sharma • 4m 12s" time="4m ago" />
            <ActivityCard type="note" title="Added note" description="Budget confirmed; sharing 3 properties." time="18m ago" />
            <ActivityCard type="share" title="Property shared" description="Property 12 sent via WhatsApp" time="1h ago" />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}

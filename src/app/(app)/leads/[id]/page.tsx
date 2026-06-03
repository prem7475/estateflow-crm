import { requireProfile } from "@/lib/auth/session";
import { PageContainer } from "@/components/layout/PageContainer";
import { LeadWorkspace } from "@/components/leads/workspace/LeadWorkspace";

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const { id } = await params;
  return (
    <PageContainer className="py-3">
      <LeadWorkspace leadId={id} organizationId={profile.organization_id!} userId={profile.id} />
    </PageContainer>
  );
}

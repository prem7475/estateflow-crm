import { requireProfile } from "@/lib/auth/session";
import { PageContainer } from "@/components/layout/PageContainer";
import { LeadPipelineBoard } from "@/components/leads/pipeline/LeadPipelineBoard";

export default async function LeadsPipelinePage() {
  await requireProfile();
  return (
    <PageContainer className="py-4">
      <LeadPipelineBoard />
    </PageContainer>
  );
}


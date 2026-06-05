import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth/session";
import { PageContainer } from "@/components/layout/PageContainer";
import { PropertyDetailWorkspace } from "@/components/properties/PropertyDetailWorkspace";
import { fetchPropertyDetail } from "@/lib/services/propertyService";
import { uploadPropertyMediaAction, scheduleVisitAction } from "./actions";
import { publicEnv } from "@/lib/env/public";

export default async function PropertyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const { id } = await params;

  try {
    const detail = await fetchPropertyDetail(profile.organization_id!, id);
    const shareUrl = `${publicEnv.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/share/property/${detail.property.share_slug ?? detail.property.slug ?? detail.property.id}`;

    return (
      <PageContainer className="py-6">
        <PropertyDetailWorkspace
          {...detail}
          shareUrl={shareUrl}
          uploadAction={uploadPropertyMediaAction}
          scheduleVisitAction={scheduleVisitAction}
        />
      </PageContainer>
    );
  } catch {
    notFound();
  }
}


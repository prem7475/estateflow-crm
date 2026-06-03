import { requireProfile } from "@/lib/auth/session";
import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { CallCenterWorkspace } from "@/components/calls/CallCenterWorkspace";
import { startBridgeAction } from "./actions";
import { LinkButton } from "@/components/ui/link-button";
import { PhoneCall, Sparkles } from "lucide-react";

export default async function CallsPage({
  searchParams,
}: {
  searchParams?: Promise<{ leadId?: string } | undefined>;
}) {
  const profile = await requireProfile();
  const params = (await searchParams) ?? {};

  return (
    <PageContainer className="space-y-6 py-6">
      <SectionHeader
        title="Calls"
        description="Realtime bridge calls, smart retries, and a premium sales dialer workspace."
        right={
          <div className="flex gap-2">
            <LinkButton href="/leads" variant="outline" size="sm">
              Leads
            </LinkButton>
            <LinkButton href="/leads" size="sm">
              <PhoneCall className="h-4 w-4" />
              Pick a lead
            </LinkButton>
          </div>
        }
      />

      <div className="rounded-[2rem] border bg-card/60 p-4 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold">AI-ready realtime call bridge</div>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
              Agent availability, conference events, retries, outcomes, and recordings stay in sync through Supabase Realtime.
            </p>
          </div>
        </div>
      </div>

      <CallCenterWorkspace
        organizationId={profile.organization_id!}
        userId={profile.id}
        userLabel={profile.full_name || "User"}
        leadId={params.leadId ?? null}
        startBridgeAction={startBridgeAction}
      />
    </PageContainer>
  );
}

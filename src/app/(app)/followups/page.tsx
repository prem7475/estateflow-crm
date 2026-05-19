import { requireProfile } from "@/lib/auth/session";
import { PageContainer } from "@/components/layout/PageContainer";
import { SectionHeader } from "@/components/layout/SectionHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SmartSearchBar } from "@/components/search/SmartSearchBar";
import { CalendarCheck2, MessageSquareText } from "lucide-react";

export default async function FollowupsPage() {
  await requireProfile();

  return (
    <PageContainer className="py-6 space-y-6">
      <SectionHeader title="Follow-ups" description="Fast, tactile follow-up queue patterns (mock data)." />
      <SmartSearchBar placeholder="Search follow-ups…" />

      <div className="space-y-2">
        <FollowupRow channel="WhatsApp" status="due" due="Today, 3:30 PM" text="Checking if you reviewed the property details." />
        <FollowupRow channel="Call" status="due" due="Today, 6:00 PM" text="Quick call to discuss budget and locations." />
        <FollowupRow channel="SMS" status="snoozed" due="Tomorrow, 11:00 AM" text="We have new options matching your budget." />
      </div>
    </PageContainer>
  );
}

function FollowupRow({
  channel,
  status,
  due,
  text,
}: {
  channel: string;
  status: "due" | "completed" | "snoozed";
  due: string;
  text: string;
}) {
  return (
    <Card className="rounded-2xl ef-elevation-1 hover:ef-elevation-2 transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded-xl border bg-muted/40 p-2 text-muted-foreground">
                {status === "due" ? <CalendarCheck2 className="h-4 w-4" /> : <MessageSquareText className="h-4 w-4" />}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-medium">{channel}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">{due}</div>
              </div>
            </div>
            <div className="mt-2 text-sm text-muted-foreground line-clamp-2">{text}</div>
          </div>
          <Badge variant={status === "due" ? "default" : "secondary"} className="rounded-full text-[10px]">
            {status}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}

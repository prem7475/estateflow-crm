import { requireProfile } from "@/lib/auth/session";
import { LeadInboxScreen } from "@/components/leads/LeadInboxScreen";

export default async function LeadsPage() {
  const profile = await requireProfile();
  return <LeadInboxScreen userId={profile.id} />;
}

import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { notify } from "@/lib/services/notificationService";

export async function dispatchFollowupReminders(input: { organizationId: string }) {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("followups")
    .select("id,lead_id,assigned_to,title,due_at,status")
    .eq("organization_id", input.organizationId)
    .eq("status", "due")
    .lte("due_at", new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString());
  if (error) throw error;

  for (const followup of data ?? []) {
    if (followup.assigned_to) {
      await notify({
        organizationId: input.organizationId,
        userId: followup.assigned_to,
        type: "followup_due",
        title: `Follow-up due: ${followup.title}`,
        body: `Due ${new Date(followup.due_at).toLocaleString()}`,
        href: "/followups",
      });
    }
  }
}


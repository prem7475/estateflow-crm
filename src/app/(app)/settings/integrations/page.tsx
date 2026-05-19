import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveIntegrationSettingsAction } from "./actions";
import { LinkButton } from "@/components/ui/link-button";

export default async function IntegrationsSettingsPage() {
  const profile = await requireRole(["admin"]);
  const supabase = await createSupabaseServerClient();
  const { data: settings } = await supabase
    .from("integration_settings")
    .select("twilio_phone_number,whatsapp_sender_number,lead_assignment_mode")
    .eq("organization_id", profile.organization_id)
    .maybeSingle();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Integrations</h1>
          <p className="text-sm text-muted-foreground">Non-secret settings are stored in the database.</p>
        </div>
        <LinkButton href="/settings" variant="outline" size="sm">
          Back
        </LinkButton>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={saveIntegrationSettingsAction} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="twilioPhoneNumber">Twilio phone number</Label>
              <Input id="twilioPhoneNumber" name="twilioPhoneNumber" defaultValue={settings?.twilio_phone_number ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="whatsappSenderNumber">WhatsApp sender number</Label>
              <Input
                id="whatsappSenderNumber"
                name="whatsappSenderNumber"
                defaultValue={settings?.whatsapp_sender_number ?? ""}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="leadAssignmentMode">Lead assignment mode</Label>
              <select
                id="leadAssignmentMode"
                name="leadAssignmentMode"
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                defaultValue={settings?.lead_assignment_mode ?? "round_robin"}
              >
                <option value="round_robin">Round Robin</option>
                <option value="manual">Manual</option>
                <option value="least_busy">Least Busy</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">Save</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Secrets</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-1">
          <div>Set secrets via environment variables in Vercel/Supabase:</div>
          <ul className="list-disc pl-5">
            <li>`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`</li>
            <li>`LEAD_WEBHOOK_SECRET` (send as `x-estateflow-webhook-secret`)</li>
            <li>`RESEND_API_KEY` (optional)</li>
            <li>`OPENAI_COMPAT_API_KEY` (optional)</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

import { requireRole } from "@/lib/auth/session";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";

export default async function SettingsPage() {
  await requireRole(["admin"]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Settings & Integrations</h1>
        <p className="text-sm text-muted-foreground">
          Configure Twilio, webhook secret, messaging, and AI (UI + adapters wired next).
        </p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Integrations</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-3">
          <div className="text-sm text-muted-foreground">
            Twilio, webhook intake, lead assignment mode, and optional AI/email.
          </div>
          <LinkButton href="/settings/integrations" variant="outline" size="sm">
            Configure
          </LinkButton>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Team</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-3">
          <div className="text-sm text-muted-foreground">Invite users, set roles, and manage access.</div>
          <LinkButton href="/settings/team" variant="outline" size="sm">
            Manage
          </LinkButton>
        </CardContent>
      </Card>
    </div>
  );
}

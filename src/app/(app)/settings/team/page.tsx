import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inviteTeamMemberAction } from "./actions";
import { LinkButton } from "@/components/ui/link-button";

export default async function TeamSettingsPage() {
  await requireRole(["admin"]);
  const supabase = await createSupabaseServerClient();
  const { data: members } = await supabase
    .from("profiles")
    .select("id,full_name,role,phone,is_active,created_at")
    .order("created_at", { ascending: true });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Team settings</h1>
          <p className="text-sm text-muted-foreground">Invite users and assign roles.</p>
        </div>
        <LinkButton href="/settings" variant="outline" size="sm">
          Back
        </LinkButton>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Invite / create user</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={inviteTeamMemberAction} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fullName">Full name</Label>
              <Input id="fullName" name="fullName" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <select id="role" name="role" className="h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue="sales_agent">
                <option value="admin">Admin / Owner</option>
                <option value="sales_manager">Sales Manager</option>
                <option value="sales_agent">Sales Agent</option>
                <option value="field_executive">Field Executive</option>
                <option value="social_media_manager">Social Media Manager</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" placeholder="+919999999999" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="password">Password (optional; defaults to Password123!)</Label>
              <Input id="password" name="password" type="password" />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">Create</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Members</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(members ?? []).map((m) => (
            <div key={m.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
              <div className="min-w-0">
                <div className="font-medium truncate">{m.full_name ?? m.id}</div>
                <div className="text-xs text-muted-foreground truncate">{m.phone ?? "—"}</div>
              </div>
              <div className="text-xs text-muted-foreground">{m.role}</div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

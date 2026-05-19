import { requireRole } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function TeamPage() {
  await requireRole(["admin", "sales_manager"]);
  const supabase = await createSupabaseServerClient();
  const { data: members } = await supabase
    .from("profiles")
    .select("id,full_name,role,is_active,phone,created_at")
    .order("created_at", { ascending: true });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Team</h1>
        <p className="text-sm text-muted-foreground">Manage members and roles (invites in Settings).</p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Members</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(members ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No members.</p>
          ) : (
            (members ?? []).map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <div className="min-w-0">
                  <div className="font-medium truncate">{m.full_name ?? m.id}</div>
                  <div className="text-xs text-muted-foreground truncate">{m.phone ?? "—"}</div>
                </div>
                <div className="text-xs text-muted-foreground">{m.role}</div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}


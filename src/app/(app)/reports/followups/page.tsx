import { requireRole } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function FollowupsReport() {
  await requireRole(["admin", "sales_manager"]);
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("followups").select("status,channel");

  const byStatus = new Map<string, number>();
  const byChannel = new Map<string, number>();
  for (const f of data ?? []) {
    byStatus.set(f.status, (byStatus.get(f.status) ?? 0) + 1);
    byChannel.set(f.channel, (byChannel.get(f.channel) ?? 0) + 1);
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Follow-ups</h1>
      <div className="grid gap-3 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">By status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Array.from(byStatus.entries()).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <div className="font-medium">{k}</div>
                <div className="text-muted-foreground">{v}</div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">By channel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Array.from(byChannel.entries()).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <div className="font-medium">{k}</div>
                <div className="text-muted-foreground">{v}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


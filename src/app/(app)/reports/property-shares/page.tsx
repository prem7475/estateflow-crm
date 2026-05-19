import { requireRole } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function PropertySharesReport() {
  await requireRole(["admin", "sales_manager"]);
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("lead_property_shares").select("channel");

  const byChannel = new Map<string, number>();
  for (const r of data ?? []) byChannel.set(r.channel, (byChannel.get(r.channel) ?? 0) + 1);
  const items = Array.from(byChannel.entries()).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Properties shared</h1>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">By channel</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">No shares yet.</p>
          ) : (
            items.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <div className="font-medium">{k}</div>
                <div className="text-muted-foreground">{v}</div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}


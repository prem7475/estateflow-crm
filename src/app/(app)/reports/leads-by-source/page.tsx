import { requireRole } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function LeadsBySourceReport() {
  await requireRole(["admin", "sales_manager"]);
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("leads").select("source");

  const counts = new Map<string, number>();
  for (const row of data ?? []) counts.set(row.source, (counts.get(row.source) ?? 0) + 1);
  const items = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Leads by source</h1>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">No data.</p>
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


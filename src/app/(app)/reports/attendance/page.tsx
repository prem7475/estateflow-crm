import { requireRole } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AttendanceReport() {
  await requireRole(["admin", "sales_manager"]);
  const supabase = await createSupabaseServerClient();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const { data } = await supabase.from("attendance").select("status,check_in_time,check_out_time").gte("created_at", start.toISOString());

  const byStatus = new Map<string, number>();
  let currentlyIn = 0;
  for (const a of data ?? []) {
    byStatus.set(a.status, (byStatus.get(a.status) ?? 0) + 1);
    if (a.check_in_time && !a.check_out_time) currentlyIn += 1;
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Attendance summary</h1>
      <div className="grid gap-3 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Today</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between rounded-md border p-3 text-sm">
              <div className="font-medium">Currently checked in</div>
              <div className="text-muted-foreground">{currentlyIn}</div>
            </div>
            {Array.from(byStatus.entries()).map(([k, v]) => (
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


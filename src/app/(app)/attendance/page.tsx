import { requireProfile } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AttendanceClient } from "./AttendanceClient";

export default async function AttendancePage() {
  const profile = await requireProfile();
  const supabase = await createSupabaseServerClient();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const { data: rows } = await supabase
    .from("attendance")
    .select("id,user_id,check_in_time,check_out_time,status,notes,created_at")
    .gte("created_at", startOfDay.toISOString())
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Attendance</h1>
        <p className="text-sm text-muted-foreground">Check-in/out with GPS and optional selfie.</p>
      </div>

      <AttendanceClient organizationId={profile.organization_id!} userId={profile.id} />

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Today</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(rows ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No check-ins yet.</p>
          ) : (
            (rows ?? []).map((r) => (
              <div key={r.id} className="rounded-md border p-3 text-sm">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{r.user_id}</div>
                  <div className="text-xs text-muted-foreground">{r.status}</div>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  In: {r.check_in_time ? new Date(r.check_in_time).toLocaleTimeString() : "—"} • Out:{" "}
                  {r.check_out_time ? new Date(r.check_out_time).toLocaleTimeString() : "—"}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

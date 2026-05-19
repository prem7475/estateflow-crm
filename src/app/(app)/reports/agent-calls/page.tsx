import { requireRole } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type AgentAgg = { agentId: string; calls: number; totalDuration: number; connected: number };

export default async function AgentCallsReport() {
  await requireRole(["admin", "sales_manager"]);
  const supabase = await createSupabaseServerClient();
  const [{ data: calls }, { data: profiles }] = await Promise.all([
    supabase.from("calls").select("agent_id,duration_seconds,outcome,status").limit(1000),
    supabase.from("profiles").select("id,full_name").limit(200),
  ]);

  const nameById = new Map<string, string>();
  for (const p of profiles ?? []) nameById.set(p.id, p.full_name ?? p.id);

  const agg = new Map<string, AgentAgg>();
  for (const c of calls ?? []) {
    if (!c.agent_id) continue;
    const row = agg.get(c.agent_id) ?? { agentId: c.agent_id, calls: 0, totalDuration: 0, connected: 0 };
    row.calls += 1;
    row.totalDuration += Number(c.duration_seconds ?? 0);
    if ((c.outcome ?? "").toString().includes("connected") || c.status === "completed") row.connected += 1;
    agg.set(c.agent_id, row);
  }

  const items = Array.from(agg.values()).sort((a, b) => b.calls - a.calls);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Agent call performance</h1>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">No call data.</p>
          ) : (
            items.map((a) => (
              <div key={a.agentId} className="rounded-md border p-3 text-sm">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{nameById.get(a.agentId) ?? a.agentId}</div>
                  <div className="text-muted-foreground">{a.calls} calls</div>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Connected: {a.connected} • Total duration: {a.totalDuration}s
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}


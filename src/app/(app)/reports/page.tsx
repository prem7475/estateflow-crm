import { requireRole } from "@/lib/auth/session";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const reports = [
  { href: "/reports/leads-by-source", title: "Leads by source" },
  { href: "/reports/leads-by-status", title: "Leads by status" },
  { href: "/reports/agent-calls", title: "Agent call performance" },
  { href: "/reports/followups", title: "Follow-ups completed" },
  { href: "/reports/property-shares", title: "Properties shared" },
  { href: "/reports/attendance", title: "Attendance summary" },
];

export default async function ReportsPage() {
  await requireRole(["admin", "sales_manager"]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Reports</h1>
        <p className="text-sm text-muted-foreground">Basic performance dashboards (MVP).</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {reports.map((r) => (
          <Link key={r.href} href={r.href}>
            <Card className="hover:bg-muted/40 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{r.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">Open report</CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}


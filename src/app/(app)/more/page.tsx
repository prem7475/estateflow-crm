import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { moreNav } from "@/components/app/nav";

export default function MorePage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">More</h1>
        <p className="text-sm text-muted-foreground">Attendance, social, team, settings, and reports.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {moreNav.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}>
              <Card className="hover:bg-muted/40 transition-colors">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-base">{item.label}</CardTitle>
                  <Icon className="h-5 w-5 text-muted-foreground" />
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">Open {item.label} module.</CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}


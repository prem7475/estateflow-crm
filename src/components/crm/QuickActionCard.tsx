import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function QuickActionCard({
  title,
  description,
  href,
  icon,
  className,
}: {
  title: string;
  description: string;
  href: string;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <Link href={href} className={cn("block", className)}>
      <Card className="rounded-2xl ef-elevation-1 hover:ef-elevation-2 transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            {icon ? (
              <div className="mt-0.5 rounded-xl border bg-muted/50 p-2 text-muted-foreground">{icon}</div>
            ) : null}
            <div className="min-w-0">
              <div className="font-medium">{title}</div>
              <div className="mt-1 text-sm text-muted-foreground">{description}</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}


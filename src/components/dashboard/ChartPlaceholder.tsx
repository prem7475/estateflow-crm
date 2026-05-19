import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ChartPlaceholder({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <Card className="rounded-2xl ef-elevation-1">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        {subtitle ? <div className="text-sm text-muted-foreground">{subtitle}</div> : null}
      </CardHeader>
      <CardContent>
        <div className="h-40 rounded-2xl border bg-muted/40 p-3">
          <div className="flex h-full items-end gap-2">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="w-full rounded-xl bg-muted"
                style={{ height: `${20 + ((i * 13) % 70)}%` }}
              />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}


import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function TimelineCard({
  type,
  title,
  time,
  body,
}: {
  type: string;
  title: string;
  time: string;
  body?: string;
}) {
  return (
    <Card className="rounded-2xl ef-elevation-1 hover:ef-elevation-2 transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="rounded-full text-[10px]">
                {type}
              </Badge>
              <div className="text-sm font-medium truncate">{title}</div>
            </div>
            {body ? <div className="mt-2 text-sm text-muted-foreground line-clamp-2">{body}</div> : null}
          </div>
          <div className="text-xs text-muted-foreground">{time}</div>
        </div>
      </CardContent>
    </Card>
  );
}


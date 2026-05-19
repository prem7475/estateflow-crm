import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { TemperatureBadge } from "@/components/crm/TemperatureBadge";
import { StatusBadge } from "@/components/crm/StatusBadge";

export function LeadCard({
  name,
  phone,
  location,
  status,
  temperature,
  href = "/leads",
}: {
  name: string;
  phone: string;
  location: string;
  status: string;
  temperature: "Cold" | "Warm" | "Hot" | string;
  href?: string;
}) {
  return (
    <Link href={href} className="block">
      <Card className="rounded-2xl ef-elevation-1 hover:ef-elevation-2 transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-medium truncate">{name}</div>
              <div className="mt-1 text-sm text-muted-foreground truncate">
                {phone} • {location}
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <StatusBadge status={status} />
              <TemperatureBadge temperature={temperature} />
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}


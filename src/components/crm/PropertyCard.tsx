import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function PropertyCard({
  title,
  location,
  priceLabel,
  type,
  availability,
  href = "/properties",
}: {
  title: string;
  location: string;
  priceLabel: string;
  type: string;
  availability: string;
  href?: string;
}) {
  return (
    <Link href={href} className="block">
      <Card className="rounded-2xl ef-elevation-1 hover:ef-elevation-2 transition-shadow">
        <CardContent className="p-4 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-medium truncate">{title}</div>
              <div className="mt-1 text-sm text-muted-foreground truncate">{location}</div>
            </div>
            <div className="text-sm font-semibold">{priceLabel}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="rounded-full text-[10px]">
              {type}
            </Badge>
            <Badge variant="secondary" className="rounded-full text-[10px]">
              {availability}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}


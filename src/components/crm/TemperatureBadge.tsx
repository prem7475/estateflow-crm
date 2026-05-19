import { Badge } from "@/components/ui/badge";

export function TemperatureBadge({ temperature }: { temperature: "Cold" | "Warm" | "Hot" | string }) {
  const t = temperature.toLowerCase();
  const classes =
    t === "hot"
      ? "bg-destructive/15 text-destructive hover:bg-destructive/20"
      : t === "warm"
        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
        : "bg-sky-500/15 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20";

  return (
    <Badge variant="secondary" className={`rounded-full px-2.5 py-0.5 text-[11px] ${classes}`}>
      {temperature}
    </Badge>
  );
}


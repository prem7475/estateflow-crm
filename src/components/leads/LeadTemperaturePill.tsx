import { cn } from "@/lib/utils";
import { leadTemperatureLabels, type LeadTemperature } from "@/lib/leads/constants";

export function LeadTemperaturePill({ temperature, glow = false }: { temperature: LeadTemperature; glow?: boolean }) {
  const base =
    temperature === "hot"
      ? "bg-destructive/12 text-destructive ring-destructive/25"
      : temperature === "warm"
        ? "bg-amber-500/12 text-amber-700 ring-amber-500/25 dark:text-amber-300"
        : "bg-sky-500/12 text-sky-700 ring-sky-500/25 dark:text-sky-300";

  const glowClass =
    temperature === "hot" && glow
      ? "shadow-[0_0_0_1px_rgba(239,68,68,0.25),0_0_18px_rgba(239,68,68,0.25)]"
      : "";

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset",
        base,
        glowClass,
      )}
    >
      {leadTemperatureLabels[temperature]}
    </div>
  );
}


import { cn } from "@/lib/utils";
import { leadStatusLabels, type LeadStatus } from "@/lib/leads/constants";

export function LeadStatusPill({ status }: { status: LeadStatus }) {
  const tone =
    status === "won"
      ? "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300"
      : status === "lost"
        ? "bg-zinc-500/12 text-zinc-700 ring-zinc-500/25 dark:text-zinc-300"
        : status === "negotiation"
          ? "bg-violet-500/12 text-violet-700 ring-violet-500/25 dark:text-violet-300"
          : status === "site_visit_scheduled"
            ? "bg-cyan-500/12 text-cyan-700 ring-cyan-500/25 dark:text-cyan-300"
            : "bg-muted text-foreground/80 ring-border";

  return (
    <div className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset", tone)}>
      {leadStatusLabels[status]}
    </div>
  );
}


"use client";

import { motion } from "framer-motion";
import { ArrowRight, CalendarClock, Flame, MessageSquare, TrendingUp, Users2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/leads/format";
import type { LeadInboxSignals } from "@/lib/leads/insights";

const cards = [
  { key: "hotCount", label: "Hot leads", icon: Flame, tone: "text-destructive" },
  { key: "overdueCount", label: "Overdue follow-ups", icon: CalendarClock, tone: "text-amber-500" },
  { key: "unreadCount", label: "Unread activity", icon: MessageSquare, tone: "text-cyan-500" },
  { key: "pipelineValue", label: "Pipeline value", icon: TrendingUp, tone: "text-emerald-500", currency: true },
] as const;

export function LeadInboxMetrics({
  signals,
  onOpenHot,
  onOpenOverdue,
}: {
  signals: LeadInboxSignals;
  onOpenHot: () => void;
  onOpenOverdue: () => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card, index) => {
        const Icon = card.icon;
        const value =
          card.key === "pipelineValue"
            ? formatINR(signals.pipelineValue)
            : card.key === "hotCount"
              ? signals.hotCount.toLocaleString("en-IN")
              : card.key === "overdueCount"
                ? signals.overdueCount.toLocaleString("en-IN")
                : signals.unreadCount.toLocaleString("en-IN");
        return (
          <motion.div
            key={card.key}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.03, duration: 0.18 }}
            className={cn(
              "rounded-3xl border bg-card p-4 shadow-[0_10px_40px_rgba(15,23,42,0.04)]",
              "backdrop-blur supports-[backdrop-filter]:bg-card/90",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Icon className={cn("h-4 w-4", card.tone)} />
                  {card.label}
                </div>
                <div className="mt-2 text-2xl font-semibold tracking-tight">{value}</div>
              </div>
              <Badge variant="secondary" className="rounded-full px-2.5 py-1 text-[11px]">
                Live
              </Badge>
            </div>

            {card.key === "hotCount" ? (
              <Button onClick={onOpenHot} variant="ghost" size="sm" className="mt-4 w-full justify-between rounded-2xl px-3">
                View hot queue <ArrowRight className="h-4 w-4" />
              </Button>
            ) : card.key === "overdueCount" ? (
              <Button onClick={onOpenOverdue} variant="ghost" size="sm" className="mt-4 w-full justify-between rounded-2xl px-3">
                Triage overdue <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <div className="mt-4 text-xs text-muted-foreground">
                {card.key === "unreadCount" ? `${signals.responseRateLabel} of leads have been contacted.` : "Realtime synced across devices."}
              </div>
            )}
          </motion.div>
        );
      })}

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.14, duration: 0.18 }}
        className="rounded-3xl border bg-card p-4 shadow-[0_10px_40px_rgba(15,23,42,0.04)] sm:col-span-2 xl:col-span-4"
      >
        {(() => {
          const maxStageCount = Math.max(...signals.statusBreakdown.map((entry) => entry.count), 1);

          return (
            <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Users2 className="h-4 w-4" />
              Lead mix
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge variant="outline" className="rounded-full px-3 py-1 text-[11px]">
                Hot {signals.hotCount}
              </Badge>
              <Badge variant="outline" className="rounded-full px-3 py-1 text-[11px]">
                Warm {signals.warmCount}
              </Badge>
              <Badge variant="outline" className="rounded-full px-3 py-1 text-[11px]">
                Cold {signals.coldCount}
              </Badge>
              <Badge variant="outline" className="rounded-full px-3 py-1 text-[11px]">
                Due today {signals.dueTodayCount}
              </Badge>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs font-medium text-muted-foreground">Response rate</div>
            <div className="mt-1 text-xl font-semibold">{signals.responseRateLabel}</div>
          </div>
        </div>

        <div className="mt-4 rounded-3xl border bg-muted/20 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Stage funnel</div>
              <div className="mt-1 text-sm font-semibold">Where the queue is concentrated</div>
            </div>
            <Badge variant="secondary" className="rounded-full px-2.5 py-1 text-[11px]">
              Live
            </Badge>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {signals.statusBreakdown.map((stage) => {
              const width = Math.max(8, Math.round((stage.count / maxStageCount) * 100));
              return (
                <div key={stage.status} className="rounded-2xl border bg-background/80 p-3">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium">{stage.label}</span>
                    <span className="font-semibold tabular-nums">{stage.count.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-[width] duration-300",
                        stage.status === "won"
                          ? "bg-emerald-500"
                          : stage.status === "lost" || stage.status === "not_responding"
                            ? "bg-zinc-500"
                            : stage.status === "interested" || stage.status === "negotiation"
                              ? "bg-violet-500"
                              : "bg-primary",
                      )}
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
            </>
          );
        })()}
      </motion.div>
    </div>
  );
}

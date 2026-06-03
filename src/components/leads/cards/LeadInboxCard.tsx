"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue } from "framer-motion";
import { CalendarClock, CheckCircle2, MessageCircle, Phone, Share2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { LeadInboxItem } from "@/lib/leads/models";
import { formatBudgetRange, formatRelative } from "@/lib/leads/format";
import { LeadTemperaturePill } from "@/components/leads/LeadTemperaturePill";
import { LeadStatusPill } from "@/components/leads/LeadStatusPill";

type SwipeAction = "call" | "whatsapp" | "followup" | "share" | "mark_contacted";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const a = parts[0]?.[0] ?? "?";
  const b = parts.length > 1 ? parts[parts.length - 1]?.[0] : "";
  return (a + b).toUpperCase();
}

export function LeadInboxCard({
  lead,
  selected,
  selectionMode,
  onToggleSelected,
  onQuickAction,
}: {
  lead: LeadInboxItem;
  selected: boolean;
  selectionMode: boolean;
  onToggleSelected: (leadId: string) => void;
  onQuickAction: (lead: LeadInboxItem, action: SwipeAction) => void;
}) {
  const x = useMotionValue(0);
  const [dragging, setDragging] = useState(false);
  const longPressTimer = useRef<number | null>(null);
  const now = Date.now();

  const budget = useMemo(() => formatBudgetRange(lead.budget_min ?? null, lead.budget_max ?? null), [lead.budget_min, lead.budget_max]);
  const lastContacted = useMemo(() => formatRelative(lead.last_contacted_at), [lead.last_contacted_at]);
  const nextFollowUp = useMemo(() => formatRelative(lead.next_follow_up_at), [lead.next_follow_up_at]);
  const isOverdue = Boolean(lead.next_follow_up_at && new Date(lead.next_follow_up_at).getTime() < now);
  const isStale = Boolean(lead.last_activity_at && now - new Date(lead.last_activity_at).getTime() > 1000 * 60 * 60 * 24 * 3);

  const clearLongPress = useCallback(() => {
    if (longPressTimer.current) window.clearTimeout(longPressTimer.current);
    longPressTimer.current = null;
  }, []);

  useEffect(() => clearLongPress, [clearLongPress]);

  const onPointerDown = useCallback(() => {
    clearLongPress();
    longPressTimer.current = window.setTimeout(() => {
      onToggleSelected(lead.id);
    }, 420);
  }, [clearLongPress, lead.id, onToggleSelected]);

  const onPointerUp = useCallback(() => {
    clearLongPress();
  }, [clearLongPress]);

  const swipeCommit = useCallback(
    (dx: number) => {
      if (dx > 96) onQuickAction(lead, "call");
      else if (dx < -96) onQuickAction(lead, "followup");
    },
    [lead, onQuickAction],
  );

  const cardContent = (
    <motion.div
      className={cn(
        "relative overflow-hidden rounded-3xl border bg-card",
        "ef-elevation-1",
        "transition-shadow",
        lead.temperature === "hot" ? "shadow-[0_0_0_1px_rgba(239,68,68,0.18),0_10px_40px_rgba(239,68,68,0.08)]" : "",
      )}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="absolute inset-0 flex items-stretch">
        <div className="flex flex-1 items-center justify-start gap-2 bg-emerald-500/12 px-4">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/25 dark:text-emerald-300">
            <Phone className="h-4 w-4" />
          </div>
          <div className="hidden text-sm font-medium text-emerald-700 dark:text-emerald-300 sm:block">Call</div>
        </div>
        <div className="flex flex-1 items-center justify-end gap-2 bg-violet-500/12 px-4">
          <div className="hidden text-sm font-medium text-violet-700 dark:text-violet-300 sm:block">Follow-up</div>
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-700 ring-1 ring-violet-500/25 dark:text-violet-300">
            <CalendarClock className="h-4 w-4" />
          </div>
        </div>
      </div>

      <motion.div
        drag={selectionMode ? false : "x"}
        dragConstraints={{ left: -140, right: 140 }}
        dragElastic={0.12}
        style={{ x }}
        onDragStart={() => setDragging(true)}
        onDragEnd={(_, info) => {
          setDragging(false);
          swipeCommit(info.offset.x);
          x.set(0);
        }}
        className={cn(
          "relative rounded-3xl bg-card p-4",
          dragging ? "cursor-grabbing" : "cursor-pointer",
          selected ? "ring-2 ring-primary/55" : "ring-1 ring-transparent",
        )}
      >
        <div className="flex items-start gap-3">
          <div className="relative shrink-0">
            <div
              className={cn(
                "grid h-11 w-11 place-items-center rounded-2xl text-sm font-semibold",
                selected
                  ? "bg-primary text-primary-foreground ring-1 ring-primary/25"
                  : lead.temperature === "hot"
                    ? "bg-destructive/12 text-destructive ring-1 ring-destructive/25"
                    : "bg-muted text-foreground/80 ring-1 ring-border",
              )}
            >
              {selectionMode && selected ? <CheckCircle2 className="h-5 w-5" /> : initials(lead.full_name)}
            </div>
            <AnimatePresence>
              {lead.unread ? (
                <motion.div
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-primary shadow"
                />
              ) : null}
            </AnimatePresence>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-[15px] font-semibold leading-5">{lead.full_name}</div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="truncate">{lead.phone}</span>
                  {lead.preferred_location ? <span className="truncate">• {lead.preferred_location}</span> : null}
                  {lead.interested_property_type ? <span className="truncate">• {lead.interested_property_type}</span> : null}
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <LeadTemperaturePill temperature={lead.temperature} glow />
                <LeadStatusPill status={lead.status} />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-2xl border bg-muted/30 px-3 py-2">
                <div className="text-[11px] text-muted-foreground">Budget</div>
                <div className="mt-0.5 truncate font-medium">{budget ?? "—"}</div>
              </div>
              <div className="rounded-2xl border bg-muted/30 px-3 py-2">
                <div className="text-[11px] text-muted-foreground">Source</div>
                <div className="mt-0.5 truncate font-medium">{lead.source.replaceAll("_", " ")}</div>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {lead.assigned_agent_name ? (
                <Badge variant="secondary" className="rounded-full px-2.5 py-1 text-[11px]">
                  Agent: {lead.assigned_agent_name}
                </Badge>
              ) : null}
              {lead.unread ? (
                <Badge variant="outline" className="rounded-full px-2.5 py-1 text-[11px]">
                  Unread
                </Badge>
              ) : null}
              {isStale ? (
                <Badge variant="outline" className="rounded-full px-2.5 py-1 text-[11px]">
                  Stale
                </Badge>
              ) : null}
              {isOverdue ? (
                <Badge variant="destructive" className="rounded-full px-2.5 py-1 text-[11px]">
                  Follow-up due
                </Badge>
              ) : null}
            </div>

            <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
              <MetricPill label="Score" value={lead.score} accent="emerald" />
              <MetricPill label="Engagement" value={lead.engagement_score} accent="cyan" />
              <MetricPill label="Conv." value={Math.round((lead.conversion_probability ?? 0) * 100)} accent="violet" suffix="%" />
            </div>

            <div className="mt-2 rounded-2xl border bg-muted/20 px-3 py-2">
              <div className="flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
                <span>Momentum</span>
                <span className="font-medium text-foreground">{Math.max(0, Math.min(100, lead.engagement_score))}%</span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-muted">
                <div
                  className={cn("h-2 rounded-full", lead.temperature === "hot" ? "bg-destructive" : "bg-primary")}
                  style={{ width: `${Math.max(8, Math.min(100, lead.engagement_score || lead.score || 8))}%` }}
                />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <div className="flex min-w-0 items-center gap-2">
                {lastContacted ? <span className="truncate">Last: {lastContacted}</span> : <span className="truncate">Last: —</span>}
                <span className="text-muted-foreground/40">•</span>
                {nextFollowUp ? (
                  <span className={cn("truncate", isOverdue ? "text-destructive" : "")}>Due: {nextFollowUp}</span>
                ) : (
                  <span className="truncate">Due: —</span>
                )}
              </div>

              {!selectionMode ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border bg-background hover:bg-muted/40 active:scale-[0.98]"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onQuickAction(lead, "whatsapp");
                    }}
                  >
                    <MessageCircle className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border bg-background hover:bg-muted/40 active:scale-[0.98]"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onQuickAction(lead, "share");
                    }}
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border bg-background hover:bg-muted/40 active:scale-[0.98]"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onQuickAction(lead, "mark_contacted");
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <span className={cn("shrink-0 rounded-full px-2 py-1 text-[11px] font-medium", selected ? "bg-primary/10 text-primary" : "bg-muted/50 text-muted-foreground")}>
                  {selected ? "Selected" : "Tap to select"}
                </span>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );

  if (selectionMode) {
    return (
      <button
        type="button"
        className="block w-full text-left"
        onClick={() => onToggleSelected(lead.id)}
        aria-pressed={selected}
      >
        {cardContent}
      </button>
    );
  }

  return (
    <Link href={`/leads/${lead.id}`} className="block">
      {cardContent}
    </Link>
  );
}

function MetricPill({
  label,
  value,
  accent,
  suffix = "",
}: {
  label: string;
  value: number;
  accent: "emerald" | "cyan" | "violet";
  suffix?: string;
}) {
  const tone =
    accent === "emerald"
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : accent === "cyan"
        ? "bg-cyan-500/10 text-cyan-700 dark:text-cyan-300"
        : "bg-violet-500/10 text-violet-700 dark:text-violet-300";

  return (
    <div className={cn("rounded-2xl border px-3 py-2", tone)}>
      <div className="text-[11px] opacity-80">{label}</div>
      <div className="mt-0.5 text-sm font-semibold tabular-nums">
        {Math.max(0, Math.min(100, Math.round(value)))}{suffix}
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, GripVertical, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { createLeadsRepo } from "@/lib/leads/repository";
import type { LeadInboxItem } from "@/lib/leads/models";
import { formatBudgetRange, formatINR } from "@/lib/leads/format";
import { pipelineStages, stageKeyForLeadStatus } from "@/lib/leads/pipeline";
import { LeadTemperaturePill } from "@/components/leads/LeadTemperaturePill";
import { LeadStatusPill } from "@/components/leads/LeadStatusPill";
import { Button } from "@/components/ui/button";
import type { LeadStatus } from "@/lib/leads/constants";

type DragState =
  | { active: false }
  | {
      active: true;
      lead: LeadInboxItem;
      fromStage: string;
      originX: number;
      originY: number;
    };

function sumBudgetMax(items: LeadInboxItem[]) {
  return items.reduce((acc, l) => acc + (l.budget_max ?? 0), 0);
}

export function LeadPipelineBoard() {
  const repo = useMemo(() => createLeadsRepo(), []);
  const sb = useMemo(() => createSupabaseBrowserClient(), []);
  const [items, setItems] = useState<LeadInboxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [drag, setDrag] = useState<DragState>({ active: false });

  const stageRefs = useRef<Record<LeadStatus, HTMLDivElement | null>>({} as Record<LeadStatus, HTMLDivElement | null>);

  async function load() {
    setLoading(true);
    try {
      const data = await repo.fetchPipeline();
      setItems(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const channel = sb
      .channel("leads-pipeline-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "leads" }, (payload) => {
        const row = (payload.new ?? payload.old) as unknown as { id?: string } | null;
        const id = row?.id;
        if (!id) return;
        if (payload.eventType === "DELETE") {
          setItems((prev) => prev.filter((l) => l.id !== id));
          return;
        }
        setItems((prev) => {
          const idx = prev.findIndex((l) => l.id === id);
          const nextRow = payload.new as unknown as Partial<LeadInboxItem> & { id?: string };
          if (idx === -1) {
            if (!nextRow.id || !nextRow.full_name || !nextRow.phone || !nextRow.source || !nextRow.status || !nextRow.temperature) {
              return prev;
            }
            const inserted: LeadInboxItem = {
              id: nextRow.id,
              full_name: nextRow.full_name,
              phone: nextRow.phone,
              source: nextRow.source,
              status: nextRow.status,
              temperature: nextRow.temperature,
              interested_property_type: nextRow.interested_property_type ?? null,
              budget_min: nextRow.budget_min ?? null,
              budget_max: nextRow.budget_max ?? null,
              preferred_location: nextRow.preferred_location ?? null,
              assigned_agent_id: nextRow.assigned_agent_id ?? null,
              last_contacted_at: nextRow.last_contacted_at ?? null,
              next_follow_up_at: nextRow.next_follow_up_at ?? null,
              last_activity_at: nextRow.last_activity_at ?? null,
              score: nextRow.score ?? 0,
              engagement_score: nextRow.engagement_score ?? 0,
              conversion_probability: nextRow.conversion_probability ?? 0,
            };
            return [inserted, ...prev];
          }
          const next = [...prev];
          next[idx] = { ...next[idx], ...(payload.new as unknown as Partial<LeadInboxItem>) };
          return next;
        });
      })
      .subscribe();
    return () => {
      void sb.removeChannel(channel);
    };
  }, [sb]);

  const byStage = useMemo(() => {
    const map: Record<LeadStatus, LeadInboxItem[]> = {} as Record<LeadStatus, LeadInboxItem[]>;
    pipelineStages.forEach((s) => {
      map[s.key] = [];
    });
    items.forEach((l) => {
      const key = stageKeyForLeadStatus(l.status);
      map[key] = map[key] ?? [];
      map[key].push(l);
    });
    return map;
  }, [items]);

  const totals = useMemo(() => {
    const hotCount = items.filter((l) => l.temperature === "hot").length;
    const pipelineValue = sumBudgetMax(items.filter((l) => !["won", "lost"].includes(l.status)));
    return { hotCount, pipelineValue };
  }, [items]);

  function findStageAtPoint(x: number, y: number): LeadStatus | null {
    const entries = Object.entries(stageRefs.current) as Array<[LeadStatus, HTMLDivElement | null]>;
    for (const [stageKey, el] of entries) {
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return stageKey;
    }
    return null;
  }

  async function commitDrop(lead: LeadInboxItem, toStage: LeadStatus | null) {
    if (!toStage) return;
    if (stageKeyForLeadStatus(lead.status) === toStage) return;

    setItems((prev) => prev.map((l) => (l.id === lead.id ? { ...l, status: toStage } : l)));
    try {
      await repo.setStatus({ leadId: lead.id, status: toStage });
    } catch {
      await load();
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-lg font-semibold leading-tight">Pipeline</div>
          <div className="text-sm text-muted-foreground">Drag, drop, and close deals.</div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={cn("h-4 w-4", loading ? "animate-spin" : "")} />
            Refresh
          </Button>
          <Link href="/leads" className="text-sm text-muted-foreground hover:text-foreground">
            Back to inbox
          </Link>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-3xl border bg-muted/20 p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">Hot leads</div>
            <div className="text-xs text-muted-foreground">Live</div>
          </div>
          <div className="mt-2 text-2xl font-semibold">{totals.hotCount}</div>
        </div>
        <div className="rounded-3xl border bg-muted/20 p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">Pipeline value</div>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="mt-2 text-2xl font-semibold">{formatINR(totals.pipelineValue)}</div>
        </div>
        <div className="rounded-3xl border bg-muted/20 p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">Stages</div>
            <div className="text-xs text-muted-foreground">{pipelineStages.length}</div>
          </div>
          <div className="mt-2 text-sm text-muted-foreground">Counts + value by stage in-board.</div>
        </div>
      </div>

      <div className={cn("flex gap-3 overflow-x-auto pb-3", "snap-x snap-mandatory")}>
        {pipelineStages.map((stage) => {
          const stageItems = byStage[stage.key] ?? [];
          const stageValue = sumBudgetMax(stageItems);
          return (
            <div
              key={stage.key}
              ref={(el) => {
                stageRefs.current[stage.key] = el;
              }}
              data-stage={stage.key}
              className={cn(
                "snap-start",
                "w-[min(86vw,360px)] shrink-0",
                "rounded-3xl border bg-muted/15",
                "flex flex-col",
              )}
            >
              <div className="sticky top-0 z-10 rounded-t-3xl border-b bg-background/70 px-4 py-3 backdrop-blur">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold">{stage.label}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {stageItems.length} • {formatINR(stageValue)}
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 rounded-full border bg-background px-2 py-1">
                      <GripVertical className="h-3.5 w-3.5" /> Drag
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto p-3">
                {stageItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">Drop leads here.</div>
                ) : null}
                {stageItems.map((lead) => (
                  <PipelineCard
                    key={lead.id}
                    lead={lead}
                    dragging={drag.active && drag.lead.id === lead.id}
                    onDragStart={(pt) => setDrag({ active: true, lead, fromStage: stage.key, originX: pt.x, originY: pt.y })}
                    onDragEnd={async (pt) => {
                      const to = findStageAtPoint(pt.x, pt.y);
                      setDrag({ active: false });
                      await commitDrop(lead, to);
                    }}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <AnimatePresence>
        {drag.active ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none fixed inset-0 z-[80] bg-black/5 backdrop-blur-[1px]"
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function PipelineCard({
  lead,
  dragging,
  onDragStart,
  onDragEnd,
}: {
  lead: LeadInboxItem;
  dragging: boolean;
  onDragStart: (pt: { x: number; y: number }) => void;
  onDragEnd: (pt: { x: number; y: number }) => void;
}) {
  const budget = formatBudgetRange(lead.budget_min ?? null, lead.budget_max ?? null) ?? "—";
  return (
    <motion.div
      layout
      drag
      dragMomentum={false}
      whileDrag={{ scale: 1.02, rotate: 0.2 }}
      onDragStart={(_, info) => onDragStart(info.point)}
      onDragEnd={(_, info) => onDragEnd(info.point)}
      className={cn(
        "rounded-3xl border bg-card p-3 ef-elevation-1",
        "touch-pan-x touch-pan-y",
        dragging ? "ring-2 ring-primary/50" : "",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{lead.full_name}</div>
          <div className="mt-1 truncate text-xs text-muted-foreground">
            {lead.preferred_location ?? "—"} • {lead.interested_property_type ?? "—"}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <LeadTemperaturePill temperature={lead.temperature} glow />
          <LeadStatusPill status={lead.status} />
        </div>
      </div>

      <div className="mt-2 rounded-2xl border bg-muted/20 px-3 py-2 text-xs">
        <div className="text-[11px] text-muted-foreground">Budget</div>
        <div className="mt-0.5 truncate font-medium">{budget}</div>
      </div>
    </motion.div>
  );
}

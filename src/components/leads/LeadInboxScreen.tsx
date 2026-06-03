"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarClock,
  CheckSquare2,
  Filter,
  Flame,
  Layers3,
  RefreshCw,
  Search,
  Sparkles,
  User,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/layout/PageContainer";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { LeadBulkActionBar } from "@/components/leads/actions/LeadBulkActionBar";
import { LeadInboxMetrics } from "@/components/leads/analytics/LeadInboxMetrics";
import { LeadFilterSheet } from "@/components/leads/filters/LeadFilterSheet";
import { LeadInboxCard } from "@/components/leads/cards/LeadInboxCard";
import { useLeadInboxStore } from "@/features/leads/state/lead-inbox-store";
import { useDebouncedValue } from "@/hooks/leads/useDebouncedValue";
import { useLeadInboxData } from "@/hooks/leads/useLeadInboxData";
import type { LeadInboxItem } from "@/lib/leads/models";
import type { LeadSource, LeadStatus, LeadTemperature } from "@/lib/leads/constants";
import { summarizeInbox } from "@/lib/leads/insights";
import { createLeadsRepo } from "@/lib/leads/repository";
import { cn } from "@/lib/utils";

type TabKey = "all" | "hot" | "mine" | "followups" | "new";

function sanitizeWhatsApp(phone: string) {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("91")) return digits;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function LeadInboxScreen({ userId }: { userId: string }) {
  const repo = useMemo(() => createLeadsRepo(), []);

  const q = useLeadInboxStore((s) => s.q);
  const setQuery = useLeadInboxStore((s) => s.setQuery);
  const filters = useLeadInboxStore((s) => s.filters);
  const setFilters = useLeadInboxStore((s) => s.setFilters);
  const selectionMode = useLeadInboxStore((s) => s.selectionMode);
  const selection = useLeadInboxStore((s) => s.selection);
  const selectAll = useLeadInboxStore((s) => s.selectAll);
  const toggleSelected = useLeadInboxStore((s) => s.toggleSelected);
  const clearSelection = useLeadInboxStore((s) => s.clearSelection);

  const [tab, setTab] = useState<TabKey>("all");
  const [followupDue, setFollowupDue] = useState<"overdue" | "today" | "week">("overdue");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [followUpFor, setFollowUpFor] = useState<string | null>(null);
  const [shareFor, setShareFor] = useState<string | null>(null);
  const debouncedQ = useDebouncedValue(q, 220);

  useEffect(() => {
    if (tab === "hot") setFilters({ temperature: ["hot"], status: [] });
    if (tab === "new") setFilters({ status: ["new"], temperature: [] });
    if (tab === "all") setFilters({ status: [], temperature: [], source: [] });
  }, [setFilters, tab]);

  const assignedAgentId = tab === "mine" ? userId : null;
  const { items, state, error, hasMore, refresh, loadMore } = useLeadInboxData({
    q: debouncedQ,
    filters,
    assignedAgentId,
    followupDue: tab === "followups" ? followupDue : undefined,
    userId,
  });

  const selectedCount = Object.keys(selection).length;
  const signals = useMemo(() => summarizeInbox(items), [items]);
  const hotQueue = useMemo(() => items.filter((lead) => lead.temperature === "hot").slice(0, 4), [items]);
  const overdueQueue = useMemo(
    () => items.filter((lead) => lead.next_follow_up_at && new Date(lead.next_follow_up_at).getTime() < Date.now()).slice(0, 4),
    [items],
  );

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) void loadMore();
      },
      { rootMargin: "900px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pull = useRef<{ startY: number; active: boolean }>({ startY: 0, active: false });
  const [pullPx, setPullPx] = useState(0);

  function onTouchStart(e: React.TouchEvent) {
    const scroller = scrollRef.current;
    if (!scroller || scroller.scrollTop > 0) return;
    pull.current = { startY: e.touches[0]?.clientY ?? 0, active: true };
  }

  function onTouchMove(e: React.TouchEvent) {
    if (!pull.current.active) return;
    const scroller = scrollRef.current;
    if (!scroller || scroller.scrollTop > 0) return;
    const dy = (e.touches[0]?.clientY ?? 0) - pull.current.startY;
    setPullPx(Math.max(0, Math.min(96, dy)));
  }

  async function onTouchEnd() {
    if (!pull.current.active) return;
    pull.current.active = false;
    const shouldRefresh = pullPx > 72;
    setPullPx(0);
    if (shouldRefresh) await refresh();
  }

  async function onQuickAction(lead: LeadInboxItem, action: "call" | "whatsapp" | "followup" | "share" | "mark_contacted") {
    if (action === "call") {
      window.location.href = `tel:${lead.phone}`;
      return;
    }
    if (action === "whatsapp") {
      const to = sanitizeWhatsApp(lead.phone);
      window.open(`https://wa.me/${to}`, "_blank", "noopener,noreferrer");
      return;
    }
    if (action === "followup") {
      setFollowUpFor(lead.id);
      return;
    }
    if (action === "share") {
      setShareFor(lead.id);
      return;
    }
    if (action === "mark_contacted") {
      await repo.markContacted({ leadId: lead.id });
    }
  }

  return (
    <PageContainer className="py-4">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              <Zap className="h-4 w-4 text-primary" />
              Sales cockpit
            </div>
            <div className="mt-1 text-lg font-semibold leading-tight sm:text-2xl">Lead Inbox</div>
            <div className="mt-1 text-sm text-muted-foreground">Fast, tactile, realtime lead handling for the field team.</div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <Link href="/leads/new">
              <Button variant="secondary" size="sm" className="rounded-full">
                <Sparkles className="h-4 w-4" />
                New lead
              </Button>
            </Link>
            <Link href="/leads/pipeline" className="hidden sm:block">
              <Button variant="outline" size="sm" className="rounded-full">
                <Layers3 className="h-4 w-4" />
                Pipeline
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={() => setFiltersOpen(true)} className="rounded-full">
              <Filter className="h-4 w-4" />
              Filters
            </Button>
            <Button variant="outline" size="sm" onClick={refresh} disabled={state === "loading" || state === "refreshing"} className="rounded-full">
              <RefreshCw className={cn("h-4 w-4", state === "refreshing" ? "animate-spin" : "")} />
              Refresh
            </Button>
            {selectionMode ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => selectAll(items.map((item) => item.id))}
                className="rounded-full"
                disabled={items.length === 0}
              >
                <CheckSquare2 className="h-4 w-4" />
                Select all visible
              </Button>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section className="space-y-4">
            <div className="sticky top-2 z-10 -mx-4 px-4">
              <div className="rounded-3xl border bg-background/80 p-3 backdrop-blur ef-elevation-1">
                <div className="flex items-center gap-2 rounded-2xl border bg-muted/30 px-3 py-2">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <input
                    value={q}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search name, phone, location…"
                    className="h-6 w-full bg-transparent text-sm outline-none"
                  />
                  {q.length ? (
                    <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => setQuery("")}>
                      Clear
                    </button>
                  ) : null}
                </div>

                <div className="mt-3 flex items-center gap-2 overflow-auto pb-1">
                  <TabPill icon={<Layers3 className="h-4 w-4" />} active={tab === "all"} onClick={() => setTab("all")}>
                    All
                  </TabPill>
                  <TabPill icon={<Flame className="h-4 w-4" />} active={tab === "hot"} onClick={() => setTab("hot")}>
                    Hot
                  </TabPill>
                  <TabPill icon={<User className="h-4 w-4" />} active={tab === "mine"} onClick={() => setTab("mine")}>
                    Mine
                  </TabPill>
                  <TabPill
                    icon={<CalendarClock className="h-4 w-4" />}
                    active={tab === "followups"}
                    onClick={() => setTab("followups")}
                  >
                    Follow-ups
                  </TabPill>
                  <TabPill icon={<CheckSquare2 className="h-4 w-4" />} active={tab === "new"} onClick={() => setTab("new")}>
                    New
                  </TabPill>
                </div>

                {tab === "followups" ? (
                  <div className="mt-3 flex items-center gap-2 overflow-auto pb-1">
                    <SubPill active={followupDue === "overdue"} onClick={() => setFollowupDue("overdue")}>
                      Overdue
                    </SubPill>
                    <SubPill active={followupDue === "today"} onClick={() => setFollowupDue("today")}>
                      Today
                    </SubPill>
                    <SubPill active={followupDue === "week"} onClick={() => setFollowupDue("week")}>
                      7 days
                    </SubPill>
                  </div>
                ) : null}

                <ActiveFilterChips
                  filters={filters}
                  onRemove={(key, value) => {
                    if (key === "status") setFilters({ status: filters.status.filter((s) => s !== value) });
                    if (key === "temperature") setFilters({ temperature: filters.temperature.filter((t) => t !== value) });
                    if (key === "source") setFilters({ source: filters.source.filter((s) => s !== value) });
                  }}
                  onClear={() => setFilters({ status: [], temperature: [], source: [] })}
                />
              </div>
            </div>

            <LeadInboxMetrics
              signals={signals}
              onOpenHot={() => setTab("hot")}
              onOpenOverdue={() => {
                setTab("followups");
                setFollowupDue("overdue");
              }}
            />

            <div
              ref={scrollRef}
              className={cn("space-y-3 pb-24", "overscroll-contain")}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
            >
              <AnimatePresence>
                {pullPx > 0 ? (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 22 }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center justify-center text-xs text-muted-foreground"
                  >
                    Pull to refresh
                  </motion.div>
                ) : null}
              </AnimatePresence>

              {error ? (
                <div className="rounded-3xl border border-dashed p-6 text-sm text-muted-foreground">
                  {error}
                  <div className="mt-3">
                    <Button variant="outline" onClick={refresh}>
                      Retry
                    </Button>
                  </div>
                </div>
              ) : null}

              {items.length === 0 && state !== "loading" ? (
                <div className="rounded-[2rem] border border-dashed bg-muted/10 p-8 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border bg-background shadow-sm">
                    <Sparkles className="h-6 w-6 text-primary" />
                  </div>
                  <div className="mt-4 text-base font-semibold">No leads match this view</div>
                  <div className="mt-1 text-sm text-muted-foreground">
                    Try a broader search, clear filters, or jump into the pipeline to see where the queue is moving.
                  </div>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                    <Button variant="secondary" className="rounded-full" onClick={() => setFilters({ status: [], temperature: [], source: [] })}>
                      Clear filters
                    </Button>
                    <Link href="/leads/pipeline">
                      <Button variant="outline" className="rounded-full">
                        <Layers3 className="h-4 w-4" />
                        Pipeline
                      </Button>
                    </Link>
                    <Link href="/leads/new">
                      <Button className="rounded-full">
                        <Sparkles className="h-4 w-4" />
                        New lead
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : null}

              <div className="space-y-3">
                {items.map((lead) => (
                  <LeadInboxCard
                    key={lead.id}
                    lead={lead}
                    selected={Boolean(selection[lead.id])}
                    selectionMode={selectionMode}
                    onToggleSelected={toggleSelected}
                    onQuickAction={onQuickAction}
                  />
                ))}
              </div>

              <div ref={sentinelRef} />

              {hasMore && state === "loading_more" ? (
                <div className="rounded-3xl border bg-muted/20 p-4 text-center text-sm text-muted-foreground">Loading more…</div>
              ) : null}
            </div>
          </section>

          <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
            <div className="rounded-3xl border bg-card p-4 shadow-[0_10px_40px_rgba(15,23,42,0.04)]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Live queue</div>
                  <div className="mt-1 text-base font-semibold">Lead attention map</div>
                </div>
                <Badge variant="secondary" className="rounded-full px-2.5 py-1 text-[11px]">
                  <Sparkles className="mr-1 h-3.5 w-3.5" />
                  Realtime
                </Badge>
              </div>

              <div className="mt-4 space-y-3">
                {hotQueue.map((lead) => (
                  <QuickLeadRow key={lead.id} lead={lead} label="Hot" />
                ))}
                {overdueQueue.map((lead) => (
                  <QuickLeadRow key={`overdue-${lead.id}`} lead={lead} label="Due" />
                ))}
                {hotQueue.length === 0 && overdueQueue.length === 0 ? (
                  <div className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                    Nothing urgent right now. Great cadence.
                  </div>
                ) : null}
              </div>
            </div>

            <div className="rounded-3xl border bg-card p-4">
              <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Quick views</div>
              <div className="mt-3 grid gap-2">
                <QuickViewButton label="Hot leads" value={signals.hotCount} onClick={() => setTab("hot")} />
                <QuickViewButton
                  label="Follow-ups"
                  value={signals.overdueCount}
                  onClick={() => {
                    setTab("followups");
                    setFollowupDue("overdue");
                  }}
                />
                <QuickViewButton label="Mine" value={items.filter((l) => l.assigned_agent_id === userId).length} onClick={() => setTab("mine")} />
              </div>
            </div>
          </aside>
        </div>
      </div>

      <LeadBulkActionBar
        visible={selectionMode}
        count={selectedCount}
        onClear={clearSelection}
        onMarkContacted={async () => {
          const ids = Object.keys(selection);
          await Promise.all(ids.map((id) => repo.markContacted({ leadId: id })));
          clearSelection();
        }}
      />

      <LeadFilterSheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        filters={filters}
        onChange={(next) => setFilters(next)}
        onReset={() => {
          setFilters({ status: [], temperature: [], source: [] });
          setFiltersOpen(false);
        }}
        onApplyView={(preset) => {
          setFilters(preset);
          if (preset.temperature.includes("hot")) setTab("hot");
          setFiltersOpen(false);
        }}
      />

      <LeadFollowUpSheet
        open={Boolean(followUpFor)}
        onOpenChange={(open) => {
          if (!open) setFollowUpFor(null);
        }}
        onPick={async (iso) => {
          if (!followUpFor) return;
          await repo.setNextFollowUp({ leadId: followUpFor, nextFollowUpAt: iso });
          setFollowUpFor(null);
        }}
      />

      <LeadShareSheet
        open={Boolean(shareFor)}
        onOpenChange={(open) => {
          if (!open) setShareFor(null);
        }}
      />
    </PageContainer>
  );
}

function TabPill({
  icon,
  active,
  onClick,
  children,
}: {
  icon: ReactNode;
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-sm font-medium",
        "border",
        active ? "bg-primary text-primary-foreground border-primary/50" : "bg-background hover:bg-muted/40",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

function SubPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-3 py-1.5 text-xs font-semibold",
        "border",
        active ? "bg-primary/10 text-primary border-primary/30" : "bg-background hover:bg-muted/40",
      )}
    >
      {children}
    </button>
  );
}

function ActiveFilterChips({
  filters,
  onRemove,
  onClear,
}: {
  filters: { status: LeadStatus[]; temperature: LeadTemperature[]; source: LeadSource[] };
  onRemove: (key: "status" | "temperature" | "source", value: LeadStatus | LeadTemperature | LeadSource) => void;
  onClear: () => void;
}) {
  const chips: Array<{
    key: "status" | "temperature" | "source";
    value: LeadStatus | LeadTemperature | LeadSource;
    label: string;
  }> = [];
  filters.status.forEach((s) => chips.push({ key: "status", value: s, label: s.replaceAll("_", " ") }));
  filters.temperature.forEach((t) => chips.push({ key: "temperature", value: t, label: t }));
  filters.source.forEach((s) => chips.push({ key: "source", value: s, label: s.replaceAll("_", " ") }));

  if (chips.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <Badge
          key={`${c.key}:${c.value}`}
          variant="secondary"
          className="cursor-pointer rounded-full px-3 py-1 text-xs"
          onClick={() => onRemove(c.key, c.value)}
        >
          {c.label}
        </Badge>
      ))}
      <button type="button" onClick={onClear} className="text-xs text-muted-foreground hover:text-foreground">
        Clear all
      </button>
    </div>
  );
}

function QuickLeadRow({ lead, label }: { lead: LeadInboxItem; label: string }) {
  return (
    <Link href={`/leads/${lead.id}`} className="block rounded-2xl border bg-muted/15 p-3 transition-colors hover:bg-muted/25">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{lead.full_name}</div>
          <div className="mt-1 truncate text-xs text-muted-foreground">
            {lead.preferred_location ?? "—"} • {lead.interested_property_type ?? "—"}
          </div>
        </div>
        <Badge variant="outline" className="rounded-full px-2.5 py-1 text-[11px]">
          {label}
        </Badge>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{lead.next_follow_up_at ? new Date(lead.next_follow_up_at).toLocaleDateString("en-IN") : "No follow-up"}</span>
        <span>{lead.temperature.toUpperCase()}</span>
      </div>
    </Link>
  );
}

function QuickViewButton({ label, value, onClick }: { label: string; value: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-between rounded-2xl border bg-muted/15 px-3 py-3 text-left transition-colors hover:bg-muted/25"
    >
      <span className="text-sm font-medium">{label}</span>
      <span className="text-sm font-semibold tabular-nums">{value.toLocaleString("en-IN")}</span>
    </button>
  );
}

function LeadFollowUpSheet({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (iso: string) => void;
}) {
  const presets = [
    { label: "Today evening", addHours: 6 },
    { label: "Tomorrow morning", addHours: 18 },
    { label: "Next week", addHours: 24 * 7 },
  ] as const;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-[2rem] p-0">
        <div className="border-b px-5 py-4">
          <SheetHeader>
            <SheetTitle>Schedule follow-up</SheetTitle>
          </SheetHeader>
        </div>

        <div className="max-h-[72dvh] overflow-y-auto px-5 py-4">
          <div className="grid gap-2 sm:grid-cols-3">
            {presets.map((preset) => (
              <Button
                key={preset.label}
                variant="secondary"
                className="justify-start rounded-2xl"
                onClick={() => onPick(new Date(Date.now() + preset.addHours * 3600 * 1000).toISOString())}
              >
                <CalendarClock className="h-4 w-4" />
                {preset.label}
              </Button>
            ))}
          </div>

          <div className="mt-4 rounded-3xl border bg-muted/20 p-4">
            <div className="text-sm font-semibold">Custom date</div>
            <input
              type="datetime-local"
              className="mt-3 h-11 w-full rounded-2xl border bg-background px-3 text-sm"
              onChange={(e) => {
                if (!e.target.value) return;
                onPick(new Date(e.target.value).toISOString());
              }}
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function LeadShareSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-[2rem] p-0">
        <div className="border-b px-5 py-4">
          <SheetHeader>
            <SheetTitle>Share property</SheetTitle>
          </SheetHeader>
        </div>

        <div className="max-h-[72dvh] overflow-y-auto px-5 py-4">
          <div className="rounded-3xl border border-dashed p-6 text-sm text-muted-foreground">
            Property sharing is ready for templates, preview cards, and one-tap delivery.
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { createLeadsRepo } from "@/lib/leads/repository";
import type { LeadInboxItem } from "@/lib/leads/models";
import type { LeadInboxFilters } from "@/features/leads/state/lead-inbox-store";

type LoadState = "idle" | "loading" | "loading_more" | "refreshing" | "error";

export function useLeadInboxData(input: {
  q: string;
  filters: LeadInboxFilters;
  assignedAgentId?: string | null;
  followupDue?: "overdue" | "today" | "week";
  userId: string;
}) {
  const repo = useMemo(() => createLeadsRepo(), []);
  const sb = useMemo(() => createSupabaseBrowserClient(), []);

  const [items, setItems] = useState<LeadInboxItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("idle");
  const [error, setError] = useState<string | null>(null);
  const readMapRef = useRef<Map<string, string>>(new Map());

  const qRef = useRef(input.q);
  const filtersRef = useRef(input.filters);
  qRef.current = input.q;
  filtersRef.current = input.filters;

  const load = useCallback(
    async (mode: "initial" | "more" | "refresh") => {
      try {
        setError(null);
        setState(mode === "more" ? "loading_more" : mode === "refresh" ? "refreshing" : "loading");

        const { items: pageItems, nextCursor } = await repo.fetchInboxPage({
          q: qRef.current,
          status: filtersRef.current.status.length ? filtersRef.current.status : undefined,
          temperature: filtersRef.current.temperature.length ? filtersRef.current.temperature : undefined,
          source: filtersRef.current.source.length ? filtersRef.current.source : undefined,
          assignedAgentId: input.assignedAgentId ? [input.assignedAgentId] : undefined,
          followupDue: input.followupDue,
          cursor: mode === "more" ? cursor ?? undefined : undefined,
          limit: 30,
        });

        // Unread: compare last_activity_at vs per-user read state (best-effort).
        let decorated = pageItems;
        if (input.userId) {
          const ids = pageItems.map((i) => i.id);
          const map = await repo.fetchReadStates({ userId: input.userId, leadIds: ids });
          readMapRef.current = map;
          decorated = pageItems.map((l) => {
            const last = l.last_activity_at ? new Date(l.last_activity_at).getTime() : 0;
            const readAt = map.get(l.id) ? new Date(map.get(l.id) as string).getTime() : 0;
            return { ...l, unread: last > readAt };
          });
        }

        setItems((prev) => (mode === "more" ? [...prev, ...decorated] : decorated));
        setCursor(nextCursor);
        setState("idle");
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to load leads";
        setError(msg);
        setState("error");
      }
    },
    [cursor, repo],
  );

  const refresh = useCallback(async () => load("refresh"), [load]);
  const loadMore = useCallback(async () => {
    if (!cursor) return;
    if (state === "loading_more" || state === "loading") return;
    await load("more");
  }, [cursor, load, state]);

  useEffect(() => {
    void load("initial");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    input.q,
    input.assignedAgentId ?? "",
    input.followupDue ?? "",
    input.filters.status.join(","),
    input.filters.temperature.join(","),
    input.filters.source.join(","),
  ]);

  useEffect(() => {
    const channel = sb
      .channel("leads-inbox-realtime")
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
          const partial = payload.new as unknown as Partial<LeadInboxItem> & { id?: string };
          if (idx === -1) {
            if (!partial.id || !partial.full_name || !partial.phone || !partial.source || !partial.status || !partial.temperature) {
              return prev;
            }
            const last = partial.last_activity_at ? new Date(partial.last_activity_at).getTime() : Date.now();
            const readAtRaw = readMapRef.current.get(partial.id);
            const readAt = readAtRaw ? new Date(readAtRaw).getTime() : 0;
            const inserted: LeadInboxItem = {
              id: partial.id,
              full_name: partial.full_name,
              phone: partial.phone,
              source: partial.source,
              status: partial.status,
              temperature: partial.temperature,
              interested_property_type: partial.interested_property_type ?? null,
              budget_min: partial.budget_min ?? null,
              budget_max: partial.budget_max ?? null,
              preferred_location: partial.preferred_location ?? null,
              assigned_agent_id: partial.assigned_agent_id ?? null,
              last_contacted_at: partial.last_contacted_at ?? null,
              next_follow_up_at: partial.next_follow_up_at ?? null,
              last_activity_at: partial.last_activity_at ?? null,
              score: partial.score ?? 0,
              engagement_score: partial.engagement_score ?? 0,
              conversion_probability: partial.conversion_probability ?? 0,
              unread: last > readAt,
            };
            return [inserted, ...prev];
          }

          const next = [...prev];
          const updated = { ...next[idx], ...(payload.new as unknown as Partial<LeadInboxItem>) } as LeadInboxItem;
          const last = updated.last_activity_at ? new Date(updated.last_activity_at).getTime() : 0;
          const readAt = readMapRef.current.get(updated.id) ? new Date(readMapRef.current.get(updated.id) as string).getTime() : 0;
          updated.unread = last > readAt;
          next[idx] = updated;
          if (idx > 0) {
            next.splice(idx, 1);
            next.unshift(updated);
          }
          return next;
        });
      })
      .subscribe();

    return () => {
      void sb.removeChannel(channel);
    };
  }, [sb]);

  return {
    items,
    state,
    error,
    hasMore: Boolean(cursor),
    refresh,
    loadMore,
  };
}

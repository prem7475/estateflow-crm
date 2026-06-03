"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarClock,
  Flame,
  Mail,
  MessageCircle,
  Phone,
  Send,
  Share2,
  StickyNote,
  User,
} from "lucide-react";
import { format, isToday, isYesterday } from "date-fns";
import { cn } from "@/lib/utils";
import type { LeadTimelineItem } from "@/lib/leads/models";

function dayLabel(d: Date) {
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  return format(d, "EEE, d MMM");
}

function iconFor(type: string) {
  if (type === "note") return StickyNote;
  if (type === "status_change") return Flame;
  if (type === "assignment_change") return User;
  if (type === "temperature_change") return Flame;
  if (type === "call") return Phone;
  if (type.startsWith("message_whatsapp")) return MessageCircle;
  if (type.startsWith("message_sms")) return Send;
  if (type.startsWith("message_email")) return Mail;
  if (type === "followup") return CalendarClock;
  if (type.startsWith("share_")) return Share2;
  return StickyNote;
}

function titleFor(item: LeadTimelineItem) {
  if (item.item_type === "note") return "Note";
  if (item.item_type === "status_change") return "Status changed";
  if (item.item_type === "assignment_change") return "Assignment";
  if (item.item_type === "temperature_change") return "Temperature";
  if (item.item_type === "call") return "Call";
  if (item.item_type.startsWith("message_whatsapp")) return "WhatsApp";
  if (item.item_type.startsWith("message_sms")) return "SMS";
  if (item.item_type.startsWith("message_email")) return "Email";
  if (item.item_type === "followup") return "Follow-up";
  if (item.item_type.startsWith("share_")) return "Property share";
  return item.item_type;
}

function summaryFor(item: LeadTimelineItem) {
  if (item.body && item.body.trim().length) return item.body;
  const meta: Record<string, unknown> = item.meta ?? {};
  if (item.item_type === "status_change") {
    const from = typeof meta.from === "string" ? meta.from : null;
    const to = typeof meta.to === "string" ? meta.to : null;
    if (from && to) return `${from.replaceAll("_", " ")} → ${to.replaceAll("_", " ")}`;
  }
  if (item.item_type === "assignment_change") {
    return "Lead reassigned";
  }
  if (item.item_type === "call") {
    const outcome = typeof meta.outcome === "string" ? meta.outcome : null;
    const duration = typeof meta.duration_seconds === "number" ? meta.duration_seconds : null;
    const dur = typeof duration === "number" ? `${Math.round(duration)}s` : null;
    return [outcome ? `Outcome: ${outcome}` : null, dur ? `Duration: ${dur}` : null].filter(Boolean).join(" • ") || "Call update";
  }
  if (item.item_type === "followup") {
    const status = typeof meta.status === "string" ? meta.status : null;
    const channel = typeof meta.channel === "string" ? meta.channel : null;
    return [channel ? String(channel) : null, status ? String(status) : null].filter(Boolean).join(" • ") || "Follow-up update";
  }
  return "Activity";
}

export function LeadTimeline({ items }: { items: LeadTimelineItem[] }) {
  const groups = useMemo(() => {
    const map = new Map<string, LeadTimelineItem[]>();
    items.forEach((it) => {
      const d = new Date(it.occurred_at);
      const key = Number.isNaN(d.getTime()) ? "unknown" : format(d, "yyyy-MM-dd");
      const arr = map.get(key) ?? [];
      arr.push(it);
      map.set(key, arr);
    });
    return Array.from(map.entries()).map(([key, groupItems]) => ({ key, items: groupItems }));
  }, [items]);

  const counters = useMemo(() => {
    const calls = items.filter((item) => item.item_type === "call").length;
    const messages = items.filter((item) => item.item_type.startsWith("message_")).length;
    const followups = items.filter((item) => item.item_type === "followup").length;
    return { calls, messages, followups };
  }, [items]);

  return (
    <div className="rounded-3xl border bg-card">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <div>
          <div className="text-sm font-semibold">Timeline</div>
          <div className="text-xs text-muted-foreground">{items.length} activities synced live</div>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <Pill>Calls {counters.calls}</Pill>
          <Pill>Messages {counters.messages}</Pill>
          <Pill>Follow-ups {counters.followups}</Pill>
        </div>
      </div>

      <div className="space-y-5 p-4">
        {groups.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
            No activity yet. Add a note, log a call, or schedule a follow-up.
          </div>
        ) : null}

        {groups.map((group) => {
          const label = group.key === "unknown" ? "Unknown" : dayLabel(new Date(`${group.key}T12:00:00.000Z`));
          return (
            <div key={group.key} className="space-y-3">
              <div className="sticky top-[72px] z-10 -mx-4 px-4">
                <div className="inline-flex items-center gap-2 rounded-full border bg-background/90 px-3 py-1 text-xs font-semibold backdrop-blur">
                  <span>{label}</span>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-muted-foreground">{group.items.length}</span>
                </div>
              </div>

              <div className="space-y-2">
                {group.items.map((item) => (
                  <TimelineItem key={item.id} item={item} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TimelineItem({ item }: { item: LeadTimelineItem }) {
  const Icon = iconFor(item.item_type);
  const time = useMemo(() => {
    const d = new Date(item.occurred_at);
    if (Number.isNaN(d.getTime())) return null;
    return format(d, "h:mm a");
  }, [item.occurred_at]);

  const [open, setOpen] = useState(false);
  const title = titleFor(item);
  const summary = summaryFor(item);
  const metaPairs = useMemo(() => metaToPairs(item.meta ?? {}), [item.meta]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="overflow-hidden rounded-3xl border bg-background"
    >
      <button type="button" className="w-full text-left" onClick={() => setOpen((v) => !v)}>
        <div className="flex items-start gap-3 p-3">
          <div
            className={cn(
              "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border bg-muted/20",
              item.item_type === "status_change" ? "text-amber-600 dark:text-amber-300" : "text-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="text-sm font-semibold">{title}</div>
              {time ? <div className="text-xs text-muted-foreground">{time}</div> : null}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">{summary}</div>
          </div>
        </div>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="border-t bg-muted/10 p-3">
              {metaPairs.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {metaPairs.map((pair) => (
                    <div key={pair.label} className="rounded-full border bg-background px-3 py-1 text-xs">
                      <span className="font-semibold">{pair.label}:</span> <span className="text-muted-foreground">{pair.value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed bg-background p-3 text-xs text-muted-foreground">
                  Details available in the activity log. Voice note and attachment support can plug in here.
                </div>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}

function metaToPairs(meta: Record<string, unknown>) {
  const pairs: Array<{ label: string; value: string }> = [];
  const push = (label: string, value: unknown) => {
    if (value == null) return;
    const text = String(value).trim();
    if (!text) return;
    pairs.push({ label, value: text });
  };

  push("Status", meta.status);
  push("Channel", meta.channel);
  push("Outcome", meta.outcome);
  push("From", meta.from);
  push("To", meta.to);
  push("Duration", typeof meta.duration_seconds === "number" ? `${Math.round(Number(meta.duration_seconds))}s` : null);
  push("Share", meta.share_link);
  push("Recording", meta.recording_url);
  push("Template", meta.template_key);
  push("Subject", meta.subject);
  return pairs;
}

function Pill({ children }: { children: ReactNode }) {
  return <span className="rounded-full border bg-muted/20 px-2.5 py-1 text-[11px] font-medium">{children}</span>;
}

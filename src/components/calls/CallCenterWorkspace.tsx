"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BellRing,
  CalendarClock,
  Hash,
  Headphones,
  Mic,
  MicOff,
  PauseCircle,
  PhoneCall,
  PhoneIncoming,
  Sparkles,
  Send,
  ShieldCheck,
  Timer,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { format, formatDistanceToNowStrict, isToday, isYesterday } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { createCallingRepo } from "@/lib/calling/repository";
import { callOutcomeLabels, agentPresenceLabels, type CallOutcomeKey, type AgentPresenceStatus } from "@/lib/calling/constants";
import type { CallConsoleSnapshot, CallLeadRef, CallRecord } from "@/lib/calling/models";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const keypadRows = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["*", "0", "#"],
] as const;

function timeLabel(value?: string | null) {
  if (!value) return "Now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Now";
  if (isToday(date)) return format(date, "h:mm a");
  if (isYesterday(date)) return `Yesterday ${format(date, "h:mm a")}`;
  return format(date, "d MMM, h:mm a");
}

function relativeLabel(value?: string | null) {
  if (!value) return "just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "just now";
  return formatDistanceToNowStrict(date, { addSuffix: true });
}

function durationLabel(seconds?: number | null) {
  if (seconds == null || Number.isNaN(Number(seconds))) return "00:00";
  const total = Math.max(0, Math.floor(Number(seconds)));
  const minutes = Math.floor(total / 60);
  const remaining = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? "?"}${parts.at(-1)?.[0] ?? ""}`.toUpperCase();
}

function phoneToCallUrl(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

const outcomeCards: Array<{ key: CallOutcomeKey; subtitle: string; tone: string }> = [
  { key: "interested", subtitle: "Move to warm follow-through", tone: "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  { key: "follow_up_needed", subtitle: "Queue another touchpoint", tone: "border-cyan-500/20 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300" },
  { key: "site_visit", subtitle: "Book the visit while warm", tone: "border-violet-500/20 bg-violet-500/10 text-violet-700 dark:text-violet-300" },
  { key: "callback_later", subtitle: "Nudge again later today", tone: "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  { key: "not_interested", subtitle: "Mark as closed-loss", tone: "border-zinc-500/20 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300" },
  { key: "wrong_number", subtitle: "Keep the list clean", tone: "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300" },
  { key: "no_answer", subtitle: "Retry from the queue", tone: "border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-300" },
];

export function CallCenterWorkspace({
  organizationId,
  userId,
  userLabel,
  leadId,
  startBridgeAction,
}: {
  organizationId: string;
  userId: string;
  userLabel: string;
  leadId?: string | null;
  startBridgeAction: (formData: FormData) => Promise<void>;
}) {
  const repo = useMemo(() => createCallingRepo(), []);
  const [snapshot, setSnapshot] = useState<CallConsoleSnapshot>({
    calls: [],
    conferences: [],
    queue: [],
    presence: [],
    events: [],
    recordings: [],
    outcomes: [],
  });
  const [lead, setLead] = useState<CallLeadRef | null>(null);
  const [loading, setLoading] = useState(true);
  const [manualNumber, setManualNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [dialBuffer, setDialBuffer] = useState("");
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [held, setHeld] = useState(false);
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null);
  const [presenceDraft, setPresenceDraft] = useState<AgentPresenceStatus>("available");
  const [selectedOutcome, setSelectedOutcome] = useState<CallOutcomeKey>("callback_later");
  const [queueSheetOpen, setQueueSheetOpen] = useState(false);

  async function refresh() {
    const next = await repo.fetchConsoleSnapshot(organizationId, leadId ?? null);
    setSnapshot(next);
    if (leadId) {
      const nextLead = await repo.fetchLead(leadId);
      if (nextLead) {
        setLead({
          id: nextLead.id,
          full_name: nextLead.full_name,
          phone: nextLead.phone,
          source: nextLead.source,
          temperature: nextLead.temperature,
          status: nextLead.status,
          preferred_location: nextLead.preferred_location,
          interested_property_type: nextLead.interested_property_type,
          budget_min: nextLead.budget_min,
          budget_max: nextLead.budget_max,
        });
        setManualNumber(nextLead.phone);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organizationId, leadId]);

  useEffect(() => {
    const sb = createSupabaseBrowserClient();
    const channel = sb
      .channel(`call-console-${organizationId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "calls", filter: `organization_id=eq.${organizationId}` }, () => {
        void refresh();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "call_queue", filter: `organization_id=eq.${organizationId}` }, () => {
        void refresh();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "agent_presence", filter: `organization_id=eq.${organizationId}` }, () => {
        void refresh();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "call_events", filter: `organization_id=eq.${organizationId}` }, () => {
        void refresh();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "call_conferences", filter: `organization_id=eq.${organizationId}` }, () => {
        void refresh();
      })
      .subscribe();

    const timer = window.setInterval(() => {
      void refresh();
    }, 15000);

    return () => {
      void sb.removeChannel(channel);
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organizationId, leadId]);

  const activeCalls = useMemo(
    () =>
      snapshot.calls.filter((call) =>
        ["queued", "ringing", "connecting", "bridged"].includes(String(call.live_state ?? call.status)),
      ),
    [snapshot.calls],
  );
  const selectedCall =
    snapshot.calls.find((call) => call.id === selectedCallId) ?? activeCalls[0] ?? snapshot.calls[0] ?? null;
  const dashboard = useMemo(() => buildDashboard(snapshot.calls), [snapshot.calls]);
  const activeConference = useMemo(
    () =>
      snapshot.conferences.find((conference) => conference.call_id === selectedCall?.id && !["completed", "ended"].includes(conference.status)) ??
      snapshot.conferences[0] ??
      null,
    [selectedCall?.id, snapshot.conferences],
  );

  useEffect(() => {
    if (!selectedCallId && selectedCall) setSelectedCallId(selectedCall.id);
  }, [selectedCall, selectedCallId]);

  async function togglePresence(status: AgentPresenceStatus) {
    setPresenceDraft(status);
    await repo.setPresence({
      organizationId,
      agentId: userId,
      status,
      activeCallCount: activeCalls.length,
      currentCallId: selectedCall?.id ?? null,
      note: status === "on_call" ? "Auto-updated by live call console" : null,
    });
    await refresh();
  }

  async function recordOutcome(outcome: CallOutcomeKey) {
    if (!selectedCall?.lead_id) return;
    const followUpAt =
      outcome === "follow_up_needed"
        ? new Date(Date.now() + 24 * 3600 * 1000).toISOString()
        : outcome === "site_visit"
          ? new Date(Date.now() + 72 * 3600 * 1000).toISOString()
          : outcome === "callback_later"
            ? new Date(Date.now() + 3 * 3600 * 1000).toISOString()
            : outcome === "no_answer"
              ? new Date(Date.now() + 2 * 3600 * 1000).toISOString()
              : null;

    await repo.recordOutcome({
      organizationId,
      callId: selectedCall.id,
      leadId: selectedCall.lead_id,
      outcome,
      notes: notes.trim() || null,
      followUpAt,
      actorId: userId,
    });
    setNotes("");
    await refresh();
  }

  function appendDigit(digit: string) {
    setManualNumber((value) => `${value}${digit}`);
    setDialBuffer((value) => `${value}${digit}`);
  }

  const liveTitle = selectedCall ? `${selectedCall.lead?.full_name ?? "Unknown lead"} is ${selectedCall.live_state}` : "No live call selected";

  return (
    <div className="space-y-4 pb-24">
      <div className="overflow-hidden rounded-[2rem] border bg-card shadow-[0_16px_60px_rgba(15,23,42,0.08)]">
        <div className="bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.18),_transparent_34%),linear-gradient(135deg,_rgba(15,23,42,0.98),_rgba(15,23,42,0.9))] px-5 py-5 text-white">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.24em] text-white/70">
                <PhoneCall className="h-4 w-4" />
                Calling system
              </div>
              <div className="mt-2 text-2xl font-semibold sm:text-3xl">Linear + Aircall for real estate sales teams</div>
              <div className="mt-2 max-w-xl text-sm text-white/70">
                Bridge agents and leads instantly, keep the queue visible, and make every call outcome become a next action.
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Badge className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] text-white">{dashboard.totalCalls} calls</Badge>
                <Badge className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] text-white">{dashboard.answerRate}% answer rate</Badge>
                <Badge className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] text-white">{activeCalls.length} live</Badge>
                <Badge className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] text-white">{dashboard.missedCount} missed</Badge>
              </div>
            </div>

            <div className="grid min-w-[280px] gap-2 rounded-[1.75rem] border border-white/10 bg-white/10 p-3 backdrop-blur">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.18em] text-white/55">Agent</div>
                  <div className="font-medium">{userLabel}</div>
                </div>
                <Badge className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] text-white">{agentPresenceLabels[presenceDraft]}</Badge>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Button type="submit" variant="secondary" className="rounded-2xl bg-white text-slate-900 hover:bg-white/90">
                  Set available
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-2xl border-white/20 bg-transparent text-white hover:bg-white/10"
                  onClick={() => void togglePresence("on_call")}
                >
                  Set on call
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 p-4 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-4">
            <Card className="rounded-[1.5rem] border-border/70 bg-background/80 shadow-none">
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Realtime dialer
                </CardTitle>
                <CardDescription>One-hand dialer with bridge-first calling and manual fallback.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 p-4">
                <div className="grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
                  <div className="space-y-3 rounded-[1.5rem] border bg-muted/20 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Bridge lead</div>
                        <div className="mt-1 text-lg font-semibold">{lead?.full_name ?? "Select a lead from the queue"}</div>
                      </div>
                      <Badge variant="secondary" className="rounded-full px-2.5 py-1 text-[11px]">
                        <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                        {lead ? lead.source.replaceAll("_", " ") : "Manual dial"}
                      </Badge>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <InfoPill label="Phone" value={lead?.phone ?? manualNumber || "Add number"} />
                      <InfoPill label="Stage" value={lead?.status?.replaceAll("_", " ") ?? "Unassigned"} />
                      <InfoPill label="Location" value={lead?.preferred_location ?? "Unknown"} />
                      <InfoPill label="Property" value={lead?.interested_property_type ?? "—"} />
                    </div>

                    <form action={startBridgeAction} className="space-y-3">
                      <input type="hidden" name="leadId" value={lead?.id ?? leadId ?? ""} />
                      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                        <Input
                          value={manualNumber}
                          onChange={(e) => setManualNumber(e.target.value)}
                          placeholder="Manual dial fallback"
                          className="h-12 rounded-2xl bg-background"
                        />
                        <Button type="submit" className="h-12 rounded-2xl">
                          <PhoneIncoming className="h-4 w-4" />
                          Start bridge
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="rounded-full px-3 py-1 text-[11px]">
                          Twilio dry-run ready
                        </Badge>
                        <Badge variant="outline" className="rounded-full px-3 py-1 text-[11px]">
                          Conference bridge
                        </Badge>
                        <Badge variant="outline" className="rounded-full px-3 py-1 text-[11px]">
                          DTMF confirmation
                        </Badge>
                      </div>
                    </form>
                  </div>

                  <div className="space-y-3 rounded-[1.5rem] border bg-muted/20 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Live call screen</div>
                        <div className="mt-1 text-sm font-semibold">{liveTitle}</div>
                      </div>
                      <Badge variant="secondary" className="rounded-full px-2.5 py-1 text-[11px]">
                        <Timer className="mr-1 h-3.5 w-3.5" />
                        {selectedCall ? durationLabel(selectedCall.duration_seconds) : "00:00"}
                      </Badge>
                    </div>

                    <div className="rounded-[1.5rem] border bg-background p-4">
                      <div className="flex items-center gap-3">
                        <div className="grid h-14 w-14 place-items-center rounded-[1.3rem] bg-primary/10 text-lg font-semibold text-primary">
                          {selectedCall?.lead?.full_name ? initials(selectedCall.lead.full_name) : "AI"}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-base font-semibold">{selectedCall?.lead?.full_name ?? lead?.full_name ?? "Waiting for lead"}</div>
                          <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                            <span>{selectedCall?.lead?.source?.replaceAll("_", " ") ?? lead?.source?.replaceAll("_", " ") ?? "manual dial"}</span>
                            <span>•</span>
                            <span>{selectedCall?.status ?? "queued"}</span>
                            <span>•</span>
                            <span>{selectedCall?.conference_sid ? "conference live" : "pre-call"}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-8 gap-2">
                        {Array.from({ length: 8 }).map((_, index) => (
                          <motion.div
                            key={index}
                            animate={{ scaleY: [0.4, 1, 0.5, 1.2, 0.6] }}
                            transition={{ duration: 1.4, repeat: Number.POSITIVE_INFINITY, delay: index * 0.08 }}
                            className="h-10 rounded-full bg-gradient-to-t from-primary/20 to-primary"
                          />
                        ))}
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <ControlButton active={muted} onClick={() => setMuted((value) => !value)} icon={muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />} label={muted ? "Muted" : "Mute"} />
                        <ControlButton active={speaker} onClick={() => setSpeaker((value) => !value)} icon={speaker ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />} label="Speaker" />
                        <ControlButton active={held} onClick={() => setHeld((value) => !value)} icon={<PauseCircle className="h-4 w-4" />} label={held ? "Held" : "Hold"} />
                        <ControlButton onClick={() => setQueueSheetOpen(true)} icon={<Hash className="h-4 w-4" />} label="Keypad" />
                      </div>

                      <div className="mt-3 grid gap-2 sm:grid-cols-3">
                        <Button
                          variant="secondary"
                          className="rounded-2xl"
                          onClick={() => {
                            window.location.href = phoneToCallUrl(manualNumber || lead?.phone || "");
                          }}
                        >
                          <PhoneCall className="h-4 w-4" />
                          Direct call
                        </Button>
                        <Button variant="outline" className="rounded-2xl" onClick={() => setQueueSheetOpen(true)}>
                          <Headphones className="h-4 w-4" />
                          Queue
                        </Button>
                        <Button variant="outline" className="rounded-2xl" onClick={() => setSelectedOutcome("callback_later")}>
                          <BellRing className="h-4 w-4" />
                          Outcome
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 lg:grid-cols-[0.95fr_1.05fr]">
                  <Card className="rounded-[1.5rem] border bg-muted/20 shadow-none">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Dial pad</CardTitle>
                      <CardDescription>Tap to build a number or use it as a live keypad placeholder.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="rounded-[1.4rem] border bg-background p-3">
                        <Input
                          value={dialBuffer}
                          onChange={(e) => setDialBuffer(e.target.value)}
                          placeholder="Type or tap keypad"
                          className="h-12 border-0 text-center text-lg tracking-[0.25em] shadow-none focus-visible:ring-0"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {keypadRows.flat().map((key) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => appendDigit(key)}
                            className="h-14 rounded-2xl border bg-background text-lg font-semibold hover:bg-muted/40 active:scale-[0.98]"
                          >
                            {key}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" className="flex-1 rounded-2xl" onClick={() => setDialBuffer((value) => value.slice(0, -1))}>
                          Backspace
                        </Button>
                        <Button
                          variant="secondary"
                          className="flex-1 rounded-2xl"
                          onClick={() => {
                            window.location.href = phoneToCallUrl(dialBuffer || manualNumber || lead?.phone || "");
                          }}
                        >
                          <Send className="h-4 w-4" />
                          Dial
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-[1.5rem] border bg-muted/20 shadow-none">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Outcome and notes</CardTitle>
                      <CardDescription>One tap closes the loop and creates the next step.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid gap-2 sm:grid-cols-2">
                        {outcomeCards.map((outcome) => (
                          <button
                            key={outcome.key}
                            type="button"
                            onClick={() => void setSelectedOutcome(outcome.key)}
                            className={cn(
                              "rounded-2xl border px-3 py-3 text-left transition-transform active:scale-[0.99]",
                              selectedOutcome === outcome.key ? "ring-2 ring-primary/50" : "",
                              outcome.tone,
                            )}
                          >
                            <div className="text-sm font-semibold">{callOutcomeLabels[outcome.key]}</div>
                            <div className="mt-1 text-xs opacity-80">{outcome.subtitle}</div>
                          </button>
                        ))}
                      </div>
                      <Textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Live notes, objections, next action, property interest..."
                        className="min-h-[120px] rounded-[1.2rem] bg-background"
                      />
                      <div className="flex gap-2">
                        <Button className="flex-1 rounded-2xl" onClick={() => void recordOutcome(selectedOutcome)}>
                          <ArrowRight className="h-4 w-4" />
                          Save outcome
                        </Button>
                        <Button variant="outline" className="rounded-2xl" onClick={() => setNotes("")}>
                          Clear
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-[1.5rem] border bg-background/80 shadow-none">
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  Call timeline
                </CardTitle>
                <CardDescription>Calls, events, recordings, retries, and outcomes in one stream.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 p-4">
                {snapshot.calls.length === 0 ? (
                  <EmptyState icon={<PhoneIncoming className="h-5 w-5" />} title="No calls yet" description="The first bridge, retry, or manual dial will appear here." />
                ) : (
                  snapshot.calls.map((call) => (
                    <button
                      key={call.id}
                      type="button"
                      onClick={() => setSelectedCallId(call.id)}
                      className={cn(
                        "w-full rounded-[1.4rem] border px-4 py-3 text-left transition-colors hover:bg-muted/30",
                        selectedCall?.id === call.id ? "border-primary/40 bg-primary/5" : "bg-background",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">{call.lead?.full_name ?? "Unknown lead"}</div>
                          <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                            <span>{call.lead?.source?.replaceAll("_", " ") ?? "manual"}</span>
                            <span>•</span>
                            <span>{call.live_state}</span>
                            <span>•</span>
                            <span>{timeLabel(call.started_at ?? call.created_at)}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-semibold tabular-nums">{durationLabel(call.duration_seconds)}</div>
                          <div className="text-xs text-muted-foreground">{call.outcome ?? "pending"}</div>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
            <Card className="rounded-[1.5rem] border bg-background/80 shadow-none">
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  Agent presence
                </CardTitle>
                <CardDescription>Realtime status and concurrency at a glance.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 p-4">
                {snapshot.presence.length === 0 ? (
                  <EmptyState icon={<Users className="h-5 w-5" />} title="No presence rows yet" description="Agents will appear here once they toggle availability." />
                ) : (
                  snapshot.presence.map((row) => (
                    <div key={row.id} className="flex items-center justify-between gap-3 rounded-2xl border bg-muted/20 px-3 py-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{row.agent?.full_name ?? row.agent_id}</div>
                        <div className="text-xs text-muted-foreground">{agentPresenceLabels[row.status as AgentPresenceStatus] ?? row.status}</div>
                      </div>
                      <Badge variant="secondary" className="rounded-full px-2.5 py-1 text-[11px]">
                        {row.active_call_count}/{row.concurrent_limit}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="rounded-[1.5rem] border bg-background/80 shadow-none">
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Call analytics
                </CardTitle>
                <CardDescription>Answer rate, miss rate, and conversion from calls.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-2 p-4">
                <MetricRow label="Answer rate" value={`${dashboard.answerRate}%`} />
                <MetricRow label="Missed calls" value={String(dashboard.missedCount)} />
                <MetricRow label="Avg duration" value={durationLabel(dashboard.avgDuration)} />
                <MetricRow label="Conversion" value={`${dashboard.conversionRate}%`} />
              </CardContent>
            </Card>

            <Card className="rounded-[1.5rem] border bg-background/80 shadow-none">
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2">
                  <PhoneCall className="h-4 w-4 text-primary" />
                  Conference room
                </CardTitle>
                <CardDescription>Bridge state and media stream placeholders.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 p-4">
                {activeConference ? (
                  <>
                    <div className="rounded-2xl border bg-muted/20 px-3 py-2">
                      <div className="text-sm font-semibold">{activeConference.conference_sid}</div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {activeConference.status.replaceAll("_", " ")} • {activeConference.participant_count} participants
                      </div>
                    </div>
                    <MetricRow label="Transcript" value={activeConference.transcript_status.replaceAll("_", " ")} />
                    <MetricRow label="Media stream" value={activeConference.media_stream_sid ? "Attached" : "Placeholder"} />
                  </>
                ) : (
                  <EmptyState icon={<PhoneIncoming className="h-5 w-5" />} title="No active conference" description="A bridge call will surface here once the agent confirms the connection." />
                )}
              </CardContent>
            </Card>

            <Card className="rounded-[1.5rem] border bg-background/80 shadow-none">
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-primary" />
                  Bridge queue
                </CardTitle>
                <CardDescription>Lead retry order and next callback slot.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 p-4">
                {snapshot.queue.length === 0 ? (
                  <EmptyState icon={<ClockIcon />} title="Queue is clear" description="New retries and missed calls will surface here automatically." />
                ) : (
                  snapshot.queue.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      className="w-full rounded-2xl border bg-muted/20 px-3 py-3 text-left hover:bg-muted/30"
                      onClick={() => {
                        setSelectedCallId(entry.call_id ?? selectedCallId);
                        if (entry.lead?.phone) setManualNumber(entry.lead.phone);
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">{entry.lead?.full_name ?? "Lead queue"}</div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            Retry {entry.retry_count} • {entry.queue_state.replaceAll("_", " ")}
                          </div>
                        </div>
                        <Badge variant="outline" className="rounded-full px-2.5 py-1 text-[11px]">
                          P{entry.priority}
                        </Badge>
                      </div>
                    </button>
                  ))
                )}
                <Button variant="secondary" className="w-full rounded-2xl" onClick={() => setQueueSheetOpen(true)}>
                  Open keypad and queue
                </Button>
              </CardContent>
            </Card>

            <Card className="rounded-[1.5rem] border bg-background/80 shadow-none">
              <CardHeader className="border-b">
                <CardTitle className="flex items-center gap-2">
                  <Headphones className="h-4 w-4 text-primary" />
                  Recent events
                </CardTitle>
                <CardDescription>Conference events, recordings, and retries.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 p-4">
                {snapshot.events.length === 0 ? (
                  <EmptyState icon={<Zap className="h-5 w-5" />} title="No event feed yet" description="Bridge actions and recording callbacks will populate this stream." />
                ) : (
                  snapshot.events.slice(0, 8).map((event) => (
                    <div key={event.id} className="rounded-2xl border bg-muted/20 px-3 py-2">
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-sm font-medium">{event.event_type.replaceAll("_", " ")}</div>
                        <div className="text-xs text-muted-foreground">{relativeLabel(event.created_at)}</div>
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {Object.keys(event.payload).length ? JSON.stringify(event.payload) : "No payload"}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>

      <Sheet open={queueSheetOpen} onOpenChange={setQueueSheetOpen}>
        <SheetContent side="bottom" className="rounded-t-[2rem] p-0">
          <div className="border-b px-5 py-4">
            <SheetHeader>
              <SheetTitle>Call tools</SheetTitle>
            </SheetHeader>
          </div>
          <div className="grid gap-4 px-5 py-4">
            <div className="grid grid-cols-3 gap-2">
              {keypadRows.flat().map((key) => (
                <button key={key} type="button" className="rounded-2xl border bg-background px-3 py-3 text-lg font-semibold" onClick={() => appendDigit(key)}>
                  {key}
                </button>
              ))}
            </div>
            <div className="rounded-3xl border bg-muted/20 p-4">
              <div className="text-sm font-semibold">Queue note</div>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-3 min-h-[110px] rounded-2xl bg-background" placeholder="Context for the next retry or agent handoff..." />
            </div>
            <Button className="rounded-2xl" onClick={() => setQueueSheetOpen(false)}>
              Done
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function buildDashboard(calls: CallRecord[]) {
  const totalCalls = calls.length;
  const answered = calls.filter((call) => ["bridged", "completed"].includes(String(call.live_state)) || call.status === "completed").length;
  const missedCount = calls.filter((call) => ["missed", "failed"].includes(String(call.status)) || call.disconnect_reason === "no-answer").length;
  const avgDuration = totalCalls === 0 ? 0 : Math.round(calls.reduce((acc, call) => acc + (call.duration_seconds ?? 0), 0) / totalCalls);
  const conversionCount = calls.filter((call) => ["interested", "site_visit"].includes(String(call.outcome))).length;
  return {
    totalCalls,
    missedCount,
    answerRate: Math.round((answered / Math.max(totalCalls, 1)) * 100),
    avgDuration,
    conversionRate: Math.round((conversionCount / Math.max(totalCalls, 1)) * 100),
  };
}

function ControlButton({
  icon,
  label,
  active,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-sm font-medium transition-colors active:scale-[0.99]",
        active ? "border-primary bg-primary/10 text-primary" : "bg-background hover:bg-muted/40",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border bg-muted/20 px-3 py-2">
      <div className="text-sm font-medium">{label}</div>
      <div className="text-sm font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function InfoPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border bg-background px-3 py-2">
      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
      <div className="mt-1 truncate text-sm font-medium">{value}</div>
    </div>
  );
}

function EmptyState({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed bg-muted/10 p-4 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl border bg-background">{icon}</div>
      <div className="mt-3 text-sm font-semibold">{title}</div>
      <div className="mt-1 text-xs text-muted-foreground">{description}</div>
    </div>
  );
}

function ClockIcon() {
  return <Timer className="h-5 w-5" />;
}

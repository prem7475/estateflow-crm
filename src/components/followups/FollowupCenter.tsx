"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format, formatDistanceToNowStrict, isToday, parseISO } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  CheckCircle2,
  CalendarClock,
  Clock3,
  Filter,
  Flame,
  MessageSquareText,
  Plus,
  RefreshCcw,
  Search,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { createFollowupAction, completeFollowupAction, snoozeFollowupAction } from "@/app/(app)/followups/actions";
import type { FollowupDashboardMetrics, FollowupQueueItem } from "@/lib/followups/models";
import { createFollowupSchema } from "@/lib/communications/validators";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type LeadOption = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  preferred_location: string | null;
  status: string;
  temperature: string;
  source: string;
};

type AgentOption = {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  is_active: boolean;
};

const tabs = ["today", "upcoming", "overdue", "completed", "automated"] as const;

const quickOptions = [
  { label: "In 1 hour", minutes: 60 },
  { label: "This evening", hours: 9 },
  { label: "Tomorrow", days: 1 },
  { label: "Next Monday", days: 5 },
  { label: "Next Week", days: 7 },
] as const;

export function FollowupCenter({
  currentUserId,
  queue,
  metrics,
  leads,
  agents,
}: {
  currentUserId: string;
  queue: FollowupQueueItem[];
  metrics: FollowupDashboardMetrics;
  leads: LeadOption[];
  agents: AgentOption[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof tabs)[number]>("today");
  const [query, setQuery] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draftDueAt, setDraftDueAt] = useState<string>(new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 16));
  const [pending, startTransition] = useTransition();

  const form = useForm({
    resolver: zodResolver(createFollowupSchema),
    defaultValues: {
      leadId: leads[0]?.id ?? "",
      assignedTo: currentUserId,
      title: "Quick follow-up",
      channel: "whatsapp",
      dueAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      priority: "medium",
      message: "",
      templateKey: "",
      reminderSettings: { push: true, inApp: true },
    },
  });

  const visibleQueue = useMemo(() => {
    const q = query.trim().toLowerCase();
    return queue.filter((item) => {
      const due = parseISO(item.due_at);
      const bucket =
        item.status === "completed"
          ? "completed"
          : item.template_key
            ? "automated"
            : item.status === "snoozed"
              ? "upcoming"
              : item.status === "canceled"
                ? "completed"
                : isToday(due)
                  ? "today"
                  : due < new Date()
                    ? "overdue"
                    : "upcoming";
      const matchesTab = bucket === tab || (tab === "today" && bucket === "today") || (tab === "upcoming" && bucket === "upcoming");
      const matchesQuery =
        !q ||
        [item.title, item.lead_name, item.lead_phone, item.message, item.assigned_agent_name, item.channel]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(q));
      return matchesTab && matchesQuery;
    });
  }, [queue, query, tab]);

  async function submitFollowup(values: Record<string, unknown>) {
    await createFollowupAction(values);
    toast.success("Follow-up scheduled");
    setSheetOpen(false);
    router.refresh();
  }

  async function handleComplete(item: FollowupQueueItem) {
    startTransition(() => {
      void (async () => {
        await completeFollowupAction({ followupId: item.id, leadId: item.lead_id, status: "completed" });
        toast.success("Follow-up completed");
        router.refresh();
      })();
    });
  }

  async function handleSnooze(item: FollowupQueueItem, hours = 24) {
    startTransition(() => {
      void (async () => {
        await snoozeFollowupAction({
          followupId: item.id,
          leadId: item.lead_id,
          status: "snoozed",
          completedAt: new Date(Date.now() + hours * 60 * 60 * 1000).toISOString(),
        });
        toast.success("Follow-up snoozed");
        router.refresh();
      })();
    });
  }

  function setQuickDue(hours: number, label: string) {
    const due = new Date(Date.now() + hours * 60 * 60 * 1000);
    setDraftDueAt(due.toISOString().slice(0, 16));
    form.setValue("dueAt", due.toISOString());
    form.setValue("title", label);
    setSheetOpen(true);
  }

  function setQuickDays(days: number, label: string) {
    const due = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    setDraftDueAt(due.toISOString().slice(0, 16));
    form.setValue("dueAt", due.toISOString());
    form.setValue("title", label);
    setSheetOpen(true);
  }

  return (
    <div className="space-y-5 pb-24">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Due today" value={metrics.dueToday} icon={<CalendarClock className="h-4 w-4" />} />
        <MetricCard label="Overdue" value={metrics.overdue} icon={<Clock3 className="h-4 w-4" />} tone="destructive" />
        <MetricCard label="Completion rate" value={`${Math.round(metrics.completionRate * 100)}%`} icon={<CheckCircle2 className="h-4 w-4" />} />
        <MetricCard label="Response rate" value={`${Math.round(metrics.responseRate * 100)}%`} icon={<MessageSquareText className="h-4 w-4" />} />
        <MetricCard label="Team score" value={`${metrics.teamScore}/100`} icon={<Trophy className="h-4 w-4" />} />
      </div>

      <Card className="rounded-[2rem] border bg-card/85 shadow-[0_16px_50px_rgba(15,23,42,0.08)]">
        <CardContent className="p-4">
          <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
            <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
                    <Sparkles className="h-4 w-4 text-primary" />
                    Follow-up center
                  </div>
                  <h1 className="mt-2 text-2xl font-semibold tracking-tight">No lead is ever forgotten.</h1>
                  <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                    Sequence-aware queue, one-tap reminders, overdue escalations, and a fast mobile workflow for busy sales teams.
                  </p>
                </div>
                <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                  <SheetTrigger render={<Button className="rounded-2xl" />}>
                    <Plus className="h-4 w-4" />
                    New follow-up
                  </SheetTrigger>
                  <SheetContent side="bottom" className="rounded-t-[2rem] p-0">
                    <div className="border-b px-5 py-4">
                      <SheetHeader>
                        <SheetTitle>Schedule follow-up</SheetTitle>
                      </SheetHeader>
                    </div>
                    <form
                      className="grid gap-4 px-5 py-4"
                      onSubmit={form.handleSubmit((values) => submitFollowup(values))}
                    >
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Lead">
                          <select
                            className={fieldClass}
                            {...form.register("leadId")}
                            defaultValue={leads[0]?.id ?? ""}
                          >
                            {leads.map((lead) => (
                              <option key={lead.id} value={lead.id}>
                                {lead.full_name} • {lead.phone}
                              </option>
                            ))}
                          </select>
                        </Field>
                        <Field label="Assigned to">
                          <select className={fieldClass} {...form.register("assignedTo")}>
                            <option value={currentUserId}>Me</option>
                            {agents.map((agent) => (
                              <option key={agent.id} value={agent.id}>
                                {agent.full_name ?? "Agent"}
                              </option>
                            ))}
                          </select>
                        </Field>
                        <Field label="Title">
                          <Input className={fieldClass} {...form.register("title")} />
                        </Field>
                        <Field label="Channel">
                          <select className={fieldClass} {...form.register("channel")}>
                            <option value="whatsapp">WhatsApp</option>
                            <option value="sms">SMS</option>
                            <option value="email">Email</option>
                            <option value="call">Call</option>
                          </select>
                        </Field>
                        <Field label="Due time">
                          <Input
                            type="datetime-local"
                            className={fieldClass}
                            value={draftDueAt}
                            onChange={(event) => {
                              setDraftDueAt(event.target.value);
                              form.setValue("dueAt", new Date(event.target.value).toISOString());
                            }}
                          />
                        </Field>
                        <Field label="Priority">
                          <select className={fieldClass} {...form.register("priority")}>
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="urgent">Urgent</option>
                          </select>
                        </Field>
                      </div>
                      <Field label="Notes">
                        <Textarea className={fieldClass} rows={4} {...form.register("message")} />
                      </Field>
                      <div className="flex flex-wrap gap-2">
                        {quickOptions.map((option) => (
                          <button
                            key={option.label}
                            type="button"
                            className={cn(buttonVariants({ variant: "outline", className: "rounded-2xl" }))}
                            onClick={() =>
                              "minutes" in option
                                ? setQuickDue(option.minutes / 60, option.label)
                                : "hours" in option
                                  ? setQuickDue(option.hours, option.label)
                                  : setQuickDays(option.days ?? 1, option.label)
                            }
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                      <Button disabled={pending} className="rounded-2xl">
                        {pending ? "Saving…" : "Schedule follow-up"}
                      </Button>
                    </form>
                  </SheetContent>
                </Sheet>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
                {tabs.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTab(item)}
                    className={cn(
                      "rounded-2xl border px-4 py-3 text-left text-sm transition-colors",
                      tab === item ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted/50",
                    )}
                  >
                    <div className="font-medium capitalize">{item}</div>
                    <div className="mt-1 text-xs opacity-80">
                      {item === "today"
                        ? "Due within 24 hours"
                        : item === "upcoming"
                          ? "Future reminders"
                          : item === "overdue"
                            ? "Needs attention"
                            : item === "completed"
                              ? "Closed follow-ups"
                              : "Automation-driven"}
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                <Chip label="In 1 hour" onClick={() => setQuickDue(1, "Quick follow-up")} />
                <Chip label="This evening" onClick={() => setQuickDue(9, "This evening follow-up")} />
                <Chip label="Tomorrow" onClick={() => setQuickDays(1, "Tomorrow follow-up")} />
                <Chip label="Next Monday" onClick={() => setQuickDays(5, "Next Monday follow-up")} />
                <Chip label="Next week" onClick={() => setQuickDays(7, "Next week follow-up")} />
              </div>

              <div className="flex items-center gap-2 rounded-2xl border bg-background px-3 py-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search follow-ups, lead names, notes..."
                  className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                />
                <Button variant="ghost" size="icon-sm" onClick={() => router.refresh()} aria-label="Refresh">
                  <RefreshCcw className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="rounded-[1.75rem] border bg-background p-4">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
                  <Users className="h-4 w-4" />
                  Team overview
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <MiniStat label="Today" value={metrics.dueToday} />
                  <MiniStat label="Overdue" value={metrics.overdue} tone="destructive" />
                  <MiniStat label="Completed" value={metrics.completed} />
                  <MiniStat label="Automated" value={metrics.automated} />
                </div>
              </div>
              <div className="rounded-[1.75rem] border bg-background p-4">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
                  <Filter className="h-4 w-4" />
                  Reminder rules
                </div>
                <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                  <p>Escalate overdue follow-ups after 24 hours.</p>
                  <p>Push in-app notifications, WhatsApp nudges, and manager alerts automatically.</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        <AnimatePresence mode="popLayout">
          {visibleQueue.length > 0 ? (
            visibleQueue.map((item, index) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, delay: index * 0.02 }}
              >
                <FollowupCard item={item} onComplete={handleComplete} onSnooze={handleSnooze} />
              </motion.div>
            ))
          ) : (
            <EmptyFollowupState tab={tab} />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function FollowupCard({
  item,
  onComplete,
  onSnooze,
}: {
  item: FollowupQueueItem;
  onComplete: (item: FollowupQueueItem) => void;
  onSnooze: (item: FollowupQueueItem, hours?: number) => void;
}) {
  const due = parseISO(item.due_at);
  const overdue = due < new Date() && item.status === "due";
  const isAutomated = Boolean(item.template_key);

  return (
    <Card className={cn("rounded-[1.75rem] border bg-card/85 shadow-[0_12px_40px_rgba(15,23,42,0.06)]", overdue && "ring-1 ring-destructive/30")}>
      <CardContent className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={overdue ? "destructive" : "secondary"} className="rounded-full">
                {item.priority}
              </Badge>
              <Badge variant="outline" className="rounded-full">
                {item.channel}
              </Badge>
              {isAutomated ? (
                <Badge className="rounded-full bg-primary/10 text-primary">Automated</Badge>
              ) : null}
              <Badge variant="outline" className="rounded-full">
                {item.status}
              </Badge>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold">{item.title}</h3>
              <span className="text-sm text-muted-foreground">•</span>
              <span className="text-sm text-muted-foreground">{item.lead_name}</span>
            </div>
            <div className="mt-2 text-sm text-muted-foreground">
              {item.lead_phone} • {item.lead_status} • {item.lead_temperature} lead
            </div>
            <div className="mt-3 rounded-2xl border bg-muted/20 p-3 text-sm text-muted-foreground">
              {item.message ?? "No note attached. Add a context-rich follow-up message for the next touch."}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Assigned to {item.assigned_agent_name ?? "Unassigned"}</span>
              <span>•</span>
              <span>{format(due, "PPP p")}</span>
              <span>•</span>
              <span>{formatDistanceToNowStrict(due, { addSuffix: true })}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 md:w-[240px] md:justify-end">
            <Button variant="outline" className="rounded-2xl" onClick={() => onSnooze(item, 24)}>
              Snooze 24h
            </Button>
            <Button className="rounded-2xl" onClick={() => onComplete(item)}>
              Complete
            </Button>
            <a href={`/leads/${item.lead_id}`} className={cn(buttonVariants({ variant: "ghost", className: "rounded-2xl" }))}>
              Open lead
            </a>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyFollowupState({ tab }: { tab: string }) {
  return (
    <Card className="rounded-[1.75rem] border border-dashed bg-background/80">
      <CardContent className="grid min-h-[280px] place-items-center p-8 text-center">
        <div className="max-w-sm space-y-3">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Flame className="h-6 w-6" />
          </div>
          <div className="text-lg font-semibold">Nothing pending in {tab}.</div>
          <p className="text-sm text-muted-foreground">
            This queue stays clean when follow-ups are scheduled instantly, completed fast, and escalated automatically.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function MetricCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  tone?: "destructive";
}) {
  return (
    <Card className={cn("rounded-[1.75rem] border bg-card/80", tone === "destructive" && "ring-1 ring-destructive/20")}>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
          {icon}
          {label}
        </div>
        <div className="mt-3 text-2xl font-semibold tracking-tight">{value}</div>
      </CardContent>
    </Card>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: string | number; tone?: "destructive" }) {
  return (
    <div className={cn("rounded-2xl border bg-muted/20 px-3 py-3", tone === "destructive" && "border-destructive/20 bg-destructive/5")}>
      <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</div>
      <div className="mt-1 text-base font-semibold">{value}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function Chip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 rounded-full border bg-background px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted/50"
    >
      {label}
    </button>
  );
}

const fieldClass =
  "w-full rounded-2xl border bg-background px-3 py-2 text-sm shadow-none focus-visible:ring-2 focus-visible:ring-primary/20";

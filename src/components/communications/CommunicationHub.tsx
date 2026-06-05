"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  BarChart3,
  CheckCheck,
  Mail,
  MessageSquareText,
  Send,
  Sparkles,
  Workflow,
  Plus,
  Search,
  Filter,
  RefreshCcw,
} from "lucide-react";
import { toast } from "sonner";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

import { activateSequenceAction, saveSequenceAction, saveTemplateAction, sendCommunicationAction } from "@/app/(app)/communications/actions";
import type {
  AutomationRunRecord,
  AutomationSequenceRecord,
  CommunicationTimelineItem,
  CommunicationThreadSummary,
  HubAnalytics,
  MessageTemplateRecord,
} from "@/lib/communications/models";
import { createSequenceSchema, createTemplateSchema, sendCommunicationSchema } from "@/lib/communications/validators";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type LeadOption = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  status: string;
  temperature: string;
  source: string;
  preferred_location: string | null;
};

type BuilderStep = {
  id: string;
  stepOrder: number;
  stepType: "wait" | "send_whatsapp" | "send_sms" | "send_email" | "create_task" | "notify_manager" | "assign_lead" | "update_stage";
  delayHours: number;
  channel: "whatsapp" | "sms" | "email" | null;
  title: string;
  body: string;
};

const stepOptions: BuilderStep["stepType"][] = [
  "wait",
  "send_whatsapp",
  "send_sms",
  "send_email",
  "create_task",
  "notify_manager",
  "assign_lead",
  "update_stage",
];

export function CommunicationHub({
  organizationId,
  leads,
  threads,
  timeline,
  templates,
  sequences,
  runs,
  analytics,
}: {
  organizationId: string;
  leads: LeadOption[];
  threads: CommunicationThreadSummary[];
  timeline: CommunicationTimelineItem[];
  templates: MessageTemplateRecord[];
  sequences: Array<AutomationSequenceRecord & { automation_steps?: Array<Record<string, unknown>> }>;
  runs: AutomationRunRecord[];
  analytics: HubAnalytics;
}) {
  const router = useRouter();
  const [activeThreadId, setActiveThreadId] = useState(threads[0]?.id ?? null);
  const [query, setQuery] = useState("");
  const [channel, setChannel] = useState<"all" | "whatsapp" | "sms" | "email" | "call">("all");
  const [pending, startTransition] = useTransition();
  const [templateSheetOpen, setTemplateSheetOpen] = useState(false);
  const [sequenceSheetOpen, setSequenceSheetOpen] = useState(false);
  const [builderSteps, setBuilderSteps] = useState<BuilderStep[]>([
    { id: "s1", stepOrder: 0, stepType: "send_whatsapp", delayHours: 0, channel: "whatsapp", title: "Day 0", body: "Send a warm WhatsApp introduction." },
    { id: "s2", stepOrder: 1, stepType: "wait", delayHours: 48, channel: null, title: "Day 2", body: "Wait 2 days before the next touch." },
    { id: "s3", stepOrder: 2, stepType: "send_email", delayHours: 48, channel: "email", title: "Day 4", body: "Share the property brochure and best matches." },
  ]);

  const thread = useMemo(() => threads.find((item) => item.id === activeThreadId) ?? threads[0] ?? null, [activeThreadId, threads]);
  const feed = useMemo(() => {
    const q = query.trim().toLowerCase();
    return timeline.filter((item) => {
      const channelValue = String(item.meta?.channel ?? item.item_type).toLowerCase();
      const matchesChannel = channel === "all" || channelValue.includes(channel);
      const matchesQuery =
        !q ||
        [item.body, item.item_type, item.meta?.status, item.meta?.subject]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(q));
      return matchesChannel && matchesQuery;
    });
  }, [timeline, query, channel]);

  const activeThreadLead = thread?.lead ?? null;

  const composer = useForm({
    resolver: zodResolver(sendCommunicationSchema),
    defaultValues: {
      leadId: leads[0]?.id ?? "",
      threadId: thread?.id ?? null,
      channel: "whatsapp",
      toNumber: leads[0]?.phone ?? "",
      toEmail: leads[0]?.email ?? "",
      subject: "",
      body: "Hi, just checking in regarding your property search.",
      templateId: undefined,
    },
  });

  const templateForm = useForm({
    resolver: zodResolver(createTemplateSchema),
    defaultValues: {
      name: "Friendly follow-up",
      category: "Follow-Up",
      channel: "whatsapp",
      subject: "",
      body: "Hi {{leadName}}, just checking if you had a chance to review the property details I shared.",
      variables: ["leadName", "agentName", "propertyTitle", "location", "price"],
    },
  });

  const sequenceForm = useForm({
    resolver: zodResolver(createSequenceSchema),
    defaultValues: {
      name: "Real estate nurture sequence",
      description: "A premium 10-day reactivation sequence",
      triggerType: "lead_created",
      status: "draft",
    },
  });

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channelRef = supabase
      .channel(`communication-hub-${organizationId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "communication_events" }, () => router.refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "message_logs" }, () => router.refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "automation_runs" }, () => router.refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "message_templates" }, () => router.refresh())
      .subscribe();

    return () => {
      supabase.removeChannel(channelRef);
    };
  }, [organizationId, router]);

  useEffect(() => {
    if (!thread) return;
    composer.setValue("threadId", thread.id);
    composer.setValue("leadId", thread.lead?.id ?? leads[0]?.id ?? "");
    composer.setValue("toNumber", thread.lead?.phone ?? thread.participant_phone ?? "");
    composer.setValue("toEmail", thread.lead?.email ?? "");
  }, [composer, leads, thread]);

  async function submitMessage(values: Record<string, unknown>) {
    await sendCommunicationAction(values);
    toast.success("Message sent");
    router.refresh();
  }

  async function submitTemplate(values: Record<string, unknown>) {
    await saveTemplateAction(values);
    toast.success("Template saved");
    setTemplateSheetOpen(false);
    router.refresh();
  }

  async function submitSequence() {
    const values = sequenceForm.getValues();
    await saveSequenceAction({
      ...values,
      steps: builderSteps,
    });
    toast.success("Sequence saved");
    setSequenceSheetOpen(false);
    router.refresh();
  }

  async function activateSequence(sequenceId: string) {
    startTransition(() => {
      void (async () => {
        await activateSequenceAction(sequenceId);
        toast.success("Sequence activated");
        router.refresh();
      })();
    });
  }

  return (
    <div className="space-y-5 pb-24">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
        <Metric label="Sent" value={analytics.sent} icon={<Send className="h-4 w-4" />} />
        <Metric label="Delivered" value={analytics.delivered} icon={<CheckCheck className="h-4 w-4" />} />
        <Metric label="Opened" value={analytics.opened} icon={<Mail className="h-4 w-4" />} />
        <Metric label="Clicked" value={analytics.clicked} icon={<Sparkles className="h-4 w-4" />} />
        <Metric label="Replied" value={analytics.replied} icon={<MessageSquareText className="h-4 w-4" />} />
        <Metric label="Response rate" value={`${Math.round(analytics.responseRate * 100)}%`} icon={<BarChart3 className="h-4 w-4" />} />
      </div>

      <Card className="rounded-[2rem] border bg-card/85 shadow-[0_16px_50px_rgba(15,23,42,0.08)]">
        <CardContent className="p-4">
          <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
                    <Sparkles className="h-4 w-4 text-primary" />
                    Communication hub
                  </div>
                  <h1 className="mt-2 text-2xl font-semibold tracking-tight">WhatsApp + CRM + sales dashboard in one place.</h1>
                  <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                    Unified timeline, message templates, sequence automation, and premium mobile-friendly outreach for real estate teams.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Sheet open={templateSheetOpen} onOpenChange={setTemplateSheetOpen}>
                    <SheetTrigger
                      render={<Button variant="outline" className="rounded-2xl" />}
                    >
                      <Plus className="h-4 w-4" />
                      Template
                    </SheetTrigger>
                    <SheetContent side="bottom" className="rounded-t-[2rem] p-0">
                      <div className="border-b px-5 py-4">
                        <SheetHeader>
                          <SheetTitle>New message template</SheetTitle>
                        </SheetHeader>
                      </div>
                      <form className="grid gap-4 px-5 py-4" onSubmit={templateForm.handleSubmit((values) => submitTemplate(values))}>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Field label="Name">
                            <Input className={fieldClass} {...templateForm.register("name")} />
                          </Field>
                          <Field label="Category">
                            <Input className={fieldClass} {...templateForm.register("category")} />
                          </Field>
                          <Field label="Channel">
                            <select className={fieldClass} {...templateForm.register("channel")}>
                              <option value="whatsapp">WhatsApp</option>
                              <option value="sms">SMS</option>
                              <option value="email">Email</option>
                            </select>
                          </Field>
                          <Field label="Subject">
                            <Input className={fieldClass} {...templateForm.register("subject")} />
                          </Field>
                        </div>
                        <Field label="Body">
                          <Textarea className={fieldClass} rows={6} {...templateForm.register("body")} />
                        </Field>
                        <Button className="rounded-2xl">Save template</Button>
                      </form>
                    </SheetContent>
                  </Sheet>

                  <Sheet open={sequenceSheetOpen} onOpenChange={setSequenceSheetOpen}>
                    <SheetTrigger render={<Button className="rounded-2xl" />}>
                      <Workflow className="h-4 w-4" />
                      Sequence
                    </SheetTrigger>
                    <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
                      <div className="space-y-4">
                        <SheetHeader>
                          <SheetTitle>Sequence builder</SheetTitle>
                        </SheetHeader>

                        <form className="grid gap-4" onSubmit={sequenceForm.handleSubmit(submitSequence)}>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <Field label="Sequence name">
                              <Input className={fieldClass} {...sequenceForm.register("name")} />
                            </Field>
                            <Field label="Trigger">
                              <select className={fieldClass} {...sequenceForm.register("triggerType")}>
                                <option value="manual">Manual</option>
                                <option value="lead_created">Lead created</option>
                                <option value="lead_status_changed">Lead status changed</option>
                                <option value="lead_reactivated">Lead reactivated</option>
                                <option value="followup_due">Follow-up due</option>
                              </select>
                            </Field>
                          </div>
                          <Field label="Description">
                            <Textarea className={fieldClass} rows={3} {...sequenceForm.register("description")} />
                          </Field>
                        </form>

                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="text-sm font-semibold">Steps</div>
                            <button
                              type="button"
                              onClick={() =>
                                setBuilderSteps((current) => [
                                  ...current,
                                  {
                                    id: crypto.randomUUID(),
                                    stepOrder: current.length,
                                    stepType: "wait",
                                    delayHours: 24,
                                    channel: null,
                                    title: "New step",
                                    body: "",
                                  },
                                ])
                              }
                              className={cn(buttonVariants({ variant: "outline", size: "sm", className: "rounded-2xl" }))}
                            >
                              Add step
                            </button>
                          </div>
                          <div className="space-y-3">
                            {builderSteps.map((step, index) => (
                              <div key={step.id} className="rounded-[1.5rem] border bg-background p-4 shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
                                <div className="grid gap-3 sm:grid-cols-[120px_1fr_1fr]">
                                  <Field label="Type">
                                    <select
                                      className={fieldClass}
                                      value={step.stepType}
                                      onChange={(event) =>
                                        setBuilderSteps((current) =>
                                          current.map((row) => (row.id === step.id ? { ...row, stepType: event.target.value as BuilderStep["stepType"] } : row)),
                                        )
                                      }
                                    >
                                      {stepOptions.map((option) => (
                                        <option key={option} value={option}>
                                          {option.replaceAll("_", " ")}
                                        </option>
                                      ))}
                                    </select>
                                  </Field>
                                  <Field label="Title">
                                    <Input
                                      className={fieldClass}
                                      value={step.title}
                                      onChange={(event) =>
                                        setBuilderSteps((current) =>
                                          current.map((row) => (row.id === step.id ? { ...row, title: event.target.value } : row)),
                                        )
                                      }
                                    />
                                  </Field>
                                  <Field label="Delay hrs">
                                    <Input
                                      type="number"
                                      className={fieldClass}
                                      value={step.delayHours}
                                      onChange={(event) =>
                                        setBuilderSteps((current) =>
                                          current.map((row) => (row.id === step.id ? { ...row, delayHours: Number(event.target.value) } : row)),
                                        )
                                      }
                                    />
                                  </Field>
                                </div>
                                <div className="mt-3 grid gap-3 sm:grid-cols-[120px_1fr]">
                                  <Field label="Channel">
                                    <select
                                      className={fieldClass}
                                      value={step.channel ?? ""}
                                      onChange={(event) =>
                                        setBuilderSteps((current) =>
                                          current.map((row) =>
                                            row.id === step.id ? { ...row, channel: (event.target.value || null) as BuilderStep["channel"] } : row,
                                          ),
                                        )
                                      }
                                    >
                                      <option value="">Auto</option>
                                      <option value="whatsapp">WhatsApp</option>
                                      <option value="sms">SMS</option>
                                      <option value="email">Email</option>
                                    </select>
                                  </Field>
                                  <Field label="Body">
                                    <Input
                                      className={fieldClass}
                                      value={step.body}
                                      onChange={(event) =>
                                        setBuilderSteps((current) =>
                                          current.map((row) => (row.id === step.id ? { ...row, body: event.target.value } : row)),
                                        )
                                      }
                                    />
                                  </Field>
                                </div>
                                <div className="mt-3 flex items-center justify-between">
                                  <div className="text-xs text-muted-foreground">Step {index + 1}</div>
                                  <button
                                    type="button"
                                    className="text-xs text-muted-foreground hover:text-foreground"
                                    onClick={() => setBuilderSteps((current) => current.filter((row) => row.id !== step.id))}
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                          <Button type="button" onClick={submitSequence} className="rounded-2xl">
                            Save sequence
                          </Button>
                        </div>
                      </div>
                    </SheetContent>
                  </Sheet>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-[1.5rem] border bg-background p-4">
                  <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Best template</div>
                  <div className="mt-2 text-sm font-semibold">{analytics.bestTemplate ?? "No template yet"}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{analytics.bestTimeLabel ?? "Optimize send times"}</div>
                </div>
                <div className="rounded-[1.5rem] border bg-background p-4">
                  <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Leads ready</div>
                  <div className="mt-2 text-sm font-semibold">{leads.length}</div>
                  <div className="mt-1 text-xs text-muted-foreground">Real estate leads available for outreach.</div>
                </div>
                <div className="rounded-[1.5rem] border bg-background p-4">
                  <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Automation runs</div>
                  <div className="mt-2 text-sm font-semibold">{runs.length}</div>
                  <div className="mt-1 text-xs text-muted-foreground">Sequences are ready to fire on triggers.</div>
                </div>
                <div className="rounded-[1.5rem] border bg-background p-4">
                  <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Response rate</div>
                  <div className="mt-2 text-sm font-semibold">{Math.round(analytics.responseRate * 100)}%</div>
                  <div className="mt-1 text-xs text-muted-foreground">Optimized for high-touch sales follow-up.</div>
                </div>
              </div>
            </div>

            <div className="rounded-[1.75rem] border bg-background p-4">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
                <Filter className="h-4 w-4" />
                Global timeline
              </div>
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {["all", "whatsapp", "sms", "email", "call"].map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={cn(
                      "shrink-0 rounded-full border px-3 py-2 text-xs font-semibold capitalize transition-colors",
                      channel === item ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted/50",
                    )}
                    onClick={() => setChannel(item as typeof channel)}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2 rounded-2xl border bg-muted/20 px-3 py-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search messages, notes, actions..."
                  className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                />
                <Button variant="ghost" size="icon-sm" onClick={() => router.refresh()} aria-label="Refresh">
                  <RefreshCcw className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-4 space-y-3">
                {groupTimelineByDay(feed).map((group) => (
                  <div key={group.label} className="space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{group.label}</div>
                    <div className="space-y-2">
                      {group.items.map((item) => (
                        <TimelineRow key={item.id} item={item} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="inbox" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4 rounded-2xl bg-muted/50 p-1">
          <TabsTrigger value="inbox">Inbox</TabsTrigger>
          <TabsTrigger value="sequences">Sequences</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="inbox" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
            <div className="space-y-3">
              {threads.map((item) => (
                <ThreadCard
                  key={item.id}
                  thread={item}
                  active={item.id === activeThreadId}
                  onClick={() => {
                    setActiveThreadId(item.id);
                    composer.setValue("leadId", item.lead?.id ?? leads[0]?.id ?? "");
                    composer.setValue("threadId", item.id);
                    composer.setValue("toNumber", item.lead?.phone ?? item.participant_phone ?? "");
                    composer.setValue("toEmail", "");
                  }}
                />
              ))}
            </div>

            <div className="space-y-4">
              <Card className="rounded-[1.75rem] border bg-card/85">
                <CardContent className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Active conversation</div>
                      <div className="mt-1 text-lg font-semibold">{activeThreadLead?.full_name ?? thread?.title ?? "No thread selected"}</div>
                      <div className="mt-1 text-sm text-muted-foreground">
                        {activeThreadLead?.phone ?? thread?.participant_phone ?? "—"} • {thread?.channel ?? "unknown"}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary" className="rounded-full">
                        {activeThreadLead?.status ?? "lead"}
                      </Badge>
                      <Badge variant="outline" className="rounded-full">
                        {activeThreadLead?.temperature ?? "warm"}
                      </Badge>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border bg-muted/20 p-3">
                      <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Lead summary</div>
                      <div className="mt-2 text-sm text-muted-foreground">
                        {activeThreadLead ? `${activeThreadLead.source} • ${activeThreadLead.preferred_location ?? "No preferred location"}` : "Select a conversation to see the lead summary."}
                      </div>
                    </div>
                    <div className="rounded-2xl border bg-muted/20 p-3">
                      <div className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Last activity</div>
                      <div className="mt-2 text-sm text-muted-foreground">
                        {thread?.last_event_at ? formatDistanceToNowStrict(parseISO(thread.last_event_at), { addSuffix: true }) : "Waiting for first interaction"}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-[1.75rem] border bg-card/85">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold">Composer</div>
                      <div className="text-xs text-muted-foreground">Send WhatsApp, SMS, or email from one place.</div>
                    </div>
                  </div>
                  <form className="mt-4 grid gap-4" onSubmit={composer.handleSubmit((values) => submitMessage(values))}>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Channel">
                        <select className={fieldClass} {...composer.register("channel")}>
                          <option value="whatsapp">WhatsApp</option>
                          <option value="sms">SMS</option>
                          <option value="email">Email</option>
                        </select>
                      </Field>
                      <Field label="Template">
                        <select
                          className={fieldClass}
                          onChange={(event) => {
                            const template = templates.find((item) => item.id === event.target.value);
                            if (template) {
                              composer.setValue("subject", template.subject ?? "");
                              composer.setValue("body", template.body);
                            }
                            composer.setValue("templateId", event.target.value || undefined);
                          }}
                        >
                          <option value="">Choose template</option>
                          {templates.map((template) => (
                            <option key={template.id} value={template.id}>
                              {template.name}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Lead">
                        <select className={fieldClass} {...composer.register("leadId")}>
                          {leads.map((lead) => (
                            <option key={lead.id} value={lead.id}>
                              {lead.full_name}
                            </option>
                          ))}
                        </select>
                      </Field>
                      <Field label="Recipient">
                        <div className="rounded-2xl border bg-background px-3 py-2 text-sm text-muted-foreground">
                          {composer.watch("channel") === "email"
                            ? composer.watch("toEmail") || activeThreadLead?.full_name || "Email will be resolved from the lead profile"
                            : composer.watch("toNumber") || activeThreadLead?.phone || "Phone will be resolved from the lead profile"}
                        </div>
                      </Field>
                      {composer.watch("channel") === "email" ? (
                        <Field label="Subject">
                          <Input className={fieldClass} {...composer.register("subject")} />
                        </Field>
                      ) : null}
                    </div>
                    <Field label="Message">
                      <Textarea className={fieldClass} rows={5} {...composer.register("body")} />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                      <Button className="rounded-2xl">
                        <Send className="h-4 w-4" />
                        Send
                      </Button>
                      <a href={`/leads/${activeThreadLead?.id ?? leads[0]?.id ?? ""}`} className={cn(buttonVariants({ variant: "outline", className: "rounded-2xl" }))}>
                        Open lead
                      </a>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="sequences" className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-2">
            {sequences.map((sequence) => (
              <Card key={sequence.id} className="rounded-[1.75rem] border bg-card/85">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-lg font-semibold">{sequence.name}</div>
                      <div className="mt-1 text-sm text-muted-foreground">{sequence.description ?? "Premium nurture sequence."}</div>
                    </div>
                    <Badge className="rounded-full">{sequence.status}</Badge>
                  </div>
                  <div className="mt-4 space-y-2">
                    {(sequence.automation_steps ?? []).map((step) => (
                      <div key={String(step.id)} className="flex items-center justify-between rounded-2xl border bg-muted/20 px-3 py-2 text-sm">
                        <div className="font-medium">{String(step.title ?? step.step_type).replaceAll("_", " ")}</div>
                        <div className="text-xs text-muted-foreground">{String(step.step_type).replaceAll("_", " ")}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button variant="outline" className="rounded-2xl" onClick={() => activateSequence(sequence.id)} disabled={pending}>
                      Activate
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {templates.map((template) => (
              <Card key={template.id} className="rounded-[1.75rem] border bg-card/85">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-base font-semibold">{template.name}</div>
                      <div className="mt-1 text-sm text-muted-foreground">{template.category}</div>
                    </div>
                    <Badge variant="outline" className="rounded-full">
                      {template.channel}
                    </Badge>
                  </div>
                  <div className="mt-3 line-clamp-4 rounded-2xl border bg-muted/20 p-3 text-sm text-muted-foreground">
                    {template.body}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {template.variables.slice(0, 4).map((variable) => (
                      <Badge key={variable} variant="secondary" className="rounded-full">
                        {`{{${variable}}}`}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-[1fr_0.8fr]">
            <Card className="rounded-[1.75rem] border bg-card/85">
              <CardContent className="p-4">
                <div className="text-sm font-semibold">Channel performance</div>
                <div className="mt-4 h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartDataFromAnalytics(analytics.byChannel)}>
                      <defs>
                        <linearGradient id="communicateGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tickLine={false} axisLine={false} />
                      <YAxis tickLine={false} axisLine={false} />
                      <Tooltip />
                      <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" fill="url(#communicateGradient)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <div className="space-y-4">
              <Card className="rounded-[1.75rem] border bg-card/85">
                <CardContent className="p-4">
                  <div className="text-sm font-semibold">Response pattern</div>
                  <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                    <p>Best send time: {analytics.bestTimeLabel ?? "6:00 PM – 8:00 PM"}</p>
                    <p>Top template: {analytics.bestTemplate ?? "No template yet"}</p>
                    <p>Automations ready: {sequences.length}</p>
                  </div>
                </CardContent>
              </Card>
              <Card className="rounded-[1.75rem] border bg-card/85">
                <CardContent className="p-4">
                  <div className="text-sm font-semibold">Recent runs</div>
                  <div className="mt-3 space-y-2">
                    {runs.slice(0, 5).map((run) => (
                      <div key={run.id} className="rounded-2xl border bg-muted/20 px-3 py-2 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium">{run.status}</span>
                          <span className="text-xs text-muted-foreground">{run.current_step_index + 1} step(s)</span>
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">{formatDistanceToNowStrict(parseISO(run.started_at), { addSuffix: true })}</div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ThreadCard({
  thread,
  active,
  onClick,
}: {
  thread: CommunicationThreadSummary;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full rounded-[1.5rem] border bg-card/85 p-4 text-left transition-shadow hover:shadow-[0_12px_36px_rgba(15,23,42,0.08)]",
        active && "border-primary/40 ring-1 ring-primary/20",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{thread.lead?.full_name ?? thread.title ?? thread.participant_name ?? "Unknown lead"}</div>
          <div className="mt-1 text-xs text-muted-foreground">{thread.participant_phone ?? thread.lead?.phone ?? "No contact"}</div>
        </div>
        <Badge variant="secondary" className="rounded-full">
          {thread.channel}
        </Badge>
      </div>
      <div className="mt-3 line-clamp-2 text-sm text-muted-foreground">{thread.last_message_preview ?? "No messages yet. Start the conversation."}</div>
      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{thread.lead?.status ?? "new"} • {thread.lead?.temperature ?? "warm"}</span>
        <span>{thread.last_event_at ? formatDistanceToNowStrict(parseISO(thread.last_event_at), { addSuffix: true }) : "Just now"}</span>
      </div>
    </button>
  );
}

function TimelineRow({ item }: { item: CommunicationTimelineItem }) {
  return (
    <div className="rounded-[1.5rem] border bg-card/85 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-medium capitalize">{item.item_type.replaceAll("_", " ")}</div>
          <div className="mt-1 text-sm text-muted-foreground">{item.body ?? "Activity recorded automatically."}</div>
        </div>
        <Badge variant="outline" className="rounded-full">
          {format(parseISO(item.occurred_at), "p")}
        </Badge>
      </div>
    </div>
  );
}

function Metric({ label, value, icon }: { label: string; value: string | number; icon: React.ReactNode }) {
  return (
    <Card className="rounded-[1.75rem] border bg-card/80">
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function chartDataFromAnalytics(byChannel: Record<string, number>) {
  return Object.entries(byChannel).map(([name, value]) => ({ name, value }));
}

function groupTimelineByDay(items: CommunicationTimelineItem[]) {
  const groups = new Map<string, CommunicationTimelineItem[]>();
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  for (const item of items) {
    const occurredAt = parseISO(item.occurred_at);
    let label = format(occurredAt, "PPP");
    if (occurredAt.toDateString() === today.toDateString()) label = "Today";
    else if (occurredAt.toDateString() === yesterday.toDateString()) label = "Yesterday";
    const bucket = groups.get(label) ?? [];
    bucket.push(item);
    groups.set(label, bucket);
  }

  return Array.from(groups.entries()).map(([label, groupedItems]) => ({ label, items: groupedItems.slice(0, 6) }));
}

const fieldClass =
  "w-full rounded-2xl border bg-background px-3 py-2 text-sm shadow-none focus-visible:ring-2 focus-visible:ring-primary/20";

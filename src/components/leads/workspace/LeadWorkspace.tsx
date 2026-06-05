"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  CalendarClock,
  Mail,
  MessageCircle,
  MoreVertical,
  Phone,
  Send,
  Share2,
  Sparkles,
  StickyNote,
  Tag,
  UserRoundCog,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { createLeadsRepo } from "@/lib/leads/repository";
import type { AssignableAgent, Lead, LeadTag, LeadTimelineItem } from "@/lib/leads/models";
import { formatBudgetRange, formatDayTime, formatRelative } from "@/lib/leads/format";
import { summarizeWorkspace } from "@/lib/leads/insights";
import { LeadTemperaturePill } from "@/components/leads/LeadTemperaturePill";
import { LeadStatusPill } from "@/components/leads/LeadStatusPill";
import { LeadTimeline } from "@/components/leads/workspace/LeadTimeline";
import { LeadReassignSheet } from "@/components/leads/actions/LeadReassignSheet";
import { PropertyCard } from "@/components/crm/PropertyCard";
import { cn } from "@/lib/utils";
import { rankPropertyMatches } from "@/lib/properties/matching";
import type { PropertyRecord } from "@/lib/properties/models";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const a = parts[0]?.[0] ?? "?";
  const b = parts.length > 1 ? parts[parts.length - 1]?.[0] : "";
  return (a + b).toUpperCase();
}

function sanitizeWhatsApp(phone: string) {
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("91")) return digits;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

const statusOptions: Array<{ value: Lead["status"]; label: string }> = [
  { value: "new", label: "New" },
  { value: "call_pending", label: "Call pending" },
  { value: "contacted", label: "Contacted" },
  { value: "interested", label: "Interested" },
  { value: "site_visit_scheduled", label: "Site visit" },
  { value: "negotiation", label: "Negotiation" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
  { value: "not_responding", label: "No response" },
];

const followUpPresets = [
  { label: "Today evening", hours: 6 },
  { label: "Tomorrow morning", hours: 18 },
  { label: "Next week", hours: 24 * 7 },
] as const;

export function LeadWorkspace({
  leadId,
  organizationId,
  userId,
}: {
  leadId: string;
  organizationId: string;
  userId: string;
}) {
  const repo = useMemo(() => createLeadsRepo(), []);
  const sb = useMemo(() => createSupabaseBrowserClient(), []);

  const [lead, setLead] = useState<Lead | null>(null);
  const [timeline, setTimeline] = useState<LeadTimelineItem[]>([]);
  const [tags, setTags] = useState<Array<Pick<LeadTag, "id" | "name" | "color">>>([]);
  const [agents, setAgents] = useState<AssignableAgent[]>([]);
  const [recommendedProperties, setRecommendedProperties] = useState<Array<{ id: string; title: string; location: string; priceLabel: string; type: string; availability: string; matchScore: number }>>([]);
  const [loading, setLoading] = useState(true);

  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [assignmentOpen, setAssignmentOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [l, t, leadTags, assignableAgents] = await Promise.all([
        repo.fetchLeadById(leadId),
        repo.fetchTimeline(leadId, 80),
        repo.fetchLeadTags(leadId),
        repo.fetchAssignableAgents(organizationId),
      ]);
      setLead(l);
      setTimeline(t);
      setTags(leadTags);
      setAgents(assignableAgents);
      if (l) {
        const { data: properties } = await sb
          .from("properties")
          .select(
            "id,organization_id,title,slug,share_slug,property_code,property_type,category,listing_type,city,locality,location,address,pincode,latitude,longitude,price,negotiable,maintenance,booking_amount,carpet_area,builtup_area,size_sqft,bedrooms,bathrooms,balconies,floor,total_floors,facing,furnishing,furnishing_status,availability_status,description,amenities,highlights,tags,notes,owner_name,developer_name,broker_name,views,shares,enquiries,site_visits,match_score,brochure_count,created_at,updated_at",
          )
          .eq("organization_id", organizationId)
          .limit(60);
        const ranked = rankPropertyMatches(l, (properties ?? []) as unknown as PropertyRecord[], 3);
        setRecommendedProperties(
          ranked.map((match) => ({
            id: match.property.id,
            title: match.property.title,
            location: match.property.locality ?? match.property.location ?? match.property.city ?? "Unknown",
            priceLabel: match.property.price ? `₹${Number(match.property.price).toLocaleString()}` : "Price on request",
            type: match.property.property_type,
            availability: match.property.availability_status.replaceAll("_", " "),
            matchScore: match.matchScore,
          })),
        );
      }
      await repo.markRead({ organizationId, leadId, userId });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId]);

  useEffect(() => {
    const refreshTimeline = async () => {
      const t = await repo.fetchTimeline(leadId, 80);
      setTimeline(t);
    };

    const channel = sb
      .channel(`lead-workspace-${leadId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "leads", filter: `id=eq.${leadId}` }, (payload) => {
        if (payload.eventType === "DELETE") return;
        const patch = payload.new as unknown as Partial<Lead>;
        setLead((prev) => (prev ? { ...prev, ...patch } : (payload.new as unknown as Lead)));
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "activities", filter: `lead_id=eq.${leadId}` }, refreshTimeline)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "followups", filter: `lead_id=eq.${leadId}` }, refreshTimeline)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "calls", filter: `lead_id=eq.${leadId}` }, refreshTimeline)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `lead_id=eq.${leadId}` }, refreshTimeline)
      .subscribe();

    return () => {
      void sb.removeChannel(channel);
    };
  }, [leadId, repo, sb]);

  const budget = formatBudgetRange(lead?.budget_min ?? null, lead?.budget_max ?? null);
  const lastInteraction = lead?.last_activity_at ? formatDayTime(lead.last_activity_at) : null;
  const nextFollowUp = lead?.next_follow_up_at ? formatDayTime(lead.next_follow_up_at) : null;
  const currentAgent = agents.find((agent) => agent.id === lead?.assigned_agent_id) ?? null;
  const signals = lead ? summarizeWorkspace(lead, timeline) : null;

  async function setFollowUpInHours(hours: number) {
    if (!lead) return;
    await repo.setNextFollowUp({ leadId, nextFollowUpAt: new Date(Date.now() + hours * 3600 * 1000).toISOString() });
  }

  if (!lead && loading) {
    return <div className="rounded-3xl border bg-muted/20 p-6 text-sm text-muted-foreground">Loading lead…</div>;
  }

  if (!lead) {
    return (
      <div className="rounded-3xl border border-dashed p-6 text-sm text-muted-foreground">
        Lead not found (or you don’t have access).
        <div className="mt-3">
          <Link href="/leads" className="text-sm underline">
            Back to inbox
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative pb-28">
      <div className="sticky top-0 z-20 -mx-4 border-b bg-background/85 px-4 py-3 backdrop-blur md:mx-0 md:rounded-3xl md:border md:top-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/leads" className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border bg-background hover:bg-muted/40">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-muted text-sm font-semibold ring-1 ring-border">
              {initials(lead.full_name)}
            </div>
            <div className="min-w-0">
              <div className="truncate text-[15px] font-semibold leading-5">{lead.full_name}</div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="truncate">{lead.phone}</span>
                <span className="text-muted-foreground/40">•</span>
                <span className="truncate">{lead.source.replaceAll("_", " ")}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <LeadTemperaturePill temperature={lead.temperature} glow />
            <LeadStatusPill status={lead.status} />
            <Button variant="outline" size="icon" className="rounded-2xl">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <ActionButton label="Call" icon={<Phone className="h-4 w-4" />} onClick={() => (window.location.href = `tel:${lead.phone}`)} />
        <ActionButton
          label="WhatsApp"
          icon={<MessageCircle className="h-4 w-4" />}
          onClick={() => window.open(`https://wa.me/${sanitizeWhatsApp(lead.phone)}`, "_blank", "noopener,noreferrer")}
        />
        <ActionButton label="SMS" icon={<Send className="h-4 w-4" />} onClick={() => (window.location.href = `sms:${lead.phone}`)} />
        <ActionButton label="Email" icon={<Mail className="h-4 w-4" />} onClick={() => lead.email && (window.location.href = `mailto:${lead.email}`)} />
        <ActionButton label="Follow-up" icon={<CalendarClock className="h-4 w-4" />} onClick={() => setFollowUpOpen(true)} />
        <ActionButton label="Visit" icon={<CalendarClock className="h-4 w-4" />} onClick={() => setFollowUpOpen(true)} />
        <ActionButton label="Share" icon={<Share2 className="h-4 w-4" />} onClick={() => setShareOpen(true)} />
        <ActionButton label="Note" icon={<StickyNote className="h-4 w-4" />} onClick={() => setNoteOpen(true)} />
        <ActionButton label="Reassign" icon={<UserRoundCog className="h-4 w-4" />} onClick={() => setAssignmentOpen(true)} />
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {followUpPresets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            className="shrink-0 rounded-full border bg-background px-3 py-2 text-xs font-semibold hover:bg-muted/40"
            onClick={async () => {
              await setFollowUpInHours(preset.hours);
            }}
          >
            {preset.label}
          </button>
        ))}
        <button
          type="button"
          className="shrink-0 rounded-full border bg-muted/20 px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted/30"
          onClick={() => setFollowUpOpen(true)}
        >
          Custom date
        </button>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {statusOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            className={cn(
              "shrink-0 rounded-full border px-3 py-2 text-xs font-semibold transition-colors",
              lead.status === option.value ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted/40",
            )}
            onClick={async () => {
              if (!lead) return;
              await repo.setStatus({ leadId, status: option.value });
            }}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <InfoRow label="Budget" value={budget ?? "—"} />
            <InfoRow label="Location" value={lead.preferred_location ?? "—"} />
            <InfoRow label="Property type" value={lead.interested_property_type ?? "—"} />
            <InfoRow label="Assigned agent" value={currentAgent?.full_name ?? "Unassigned"} actionLabel="Reassign" onAction={() => setAssignmentOpen(true)} />
            <InfoRow label="Created" value={formatRelative(lead.created_at) ?? "—"} />
            <InfoRow label="Next follow-up" value={nextFollowUp ?? "—"} />
          </div>

          <div className="rounded-3xl border bg-card p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Lead intelligence</div>
                <div className="mt-1 text-base font-semibold">What the agent should do next</div>
              </div>
              <Badge variant="secondary" className="rounded-full px-2.5 py-1 text-[11px]">
                <Sparkles className="mr-1 h-3.5 w-3.5" />
                Smart
              </Badge>
            </div>

            <div className="mt-4 grid gap-3">
              <InsightRow label="Last interaction" value={lastInteraction ?? "—"} />
              <InsightRow label="Response speed" value={signals?.responseSpeedLabel ?? "—"} />
              <InsightRow label="Stale check" value={signals?.stale ? "Needs attention" : "Active"} />

              <div className="rounded-2xl border bg-muted/20 p-4">
                <div className="text-sm font-semibold">Recommended next action</div>
                <div className="mt-1 text-sm text-muted-foreground">{signals?.recommendedNextAction ?? "Keep the conversation moving."}</div>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                <ScoreBar label="Engagement" value={lead.engagement_score ?? 0} />
                <ScoreBar label="Lead score" value={lead.score ?? 0} />
                <ScoreBar label="Conv." value={Math.round((lead.conversion_probability ?? 0) * 100)} suffix="%" />
              </div>
            </div>
          </div>

          {tags.length > 0 ? (
            <div className="rounded-3xl border bg-card p-4">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                <Tag className="h-4 w-4" />
                Tags
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <Badge key={tag.id} variant="secondary" className="rounded-full px-3 py-1 text-[11px]">
                    {tag.name}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <LeadTimeline items={timeline} />
          </div>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <div className="rounded-3xl border bg-card p-4">
            <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Timeline summary</div>
            <div className="mt-3 grid gap-2">
              <MiniStat label="Activities" value={signals?.activityCount ?? timeline.length} />
              <MiniStat label="Calls" value={signals?.callCount ?? 0} />
              <MiniStat label="Messages" value={signals?.messageCount ?? 0} />
              <MiniStat label="Follow-ups" value={signals?.followupCount ?? 0} />
              <MiniStat label="Shares" value={signals?.shareCount ?? 0} />
            </div>
          </div>

          <div className="rounded-3xl border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Recommended properties</div>
                <div className="mt-1 text-sm font-semibold">Best matches for this lead</div>
              </div>
              <Badge variant="secondary" className="rounded-full px-2.5 py-1 text-[11px]">
                <Sparkles className="mr-1 h-3.5 w-3.5" />
                Auto
              </Badge>
            </div>
            <div className="mt-3 space-y-2">
              {recommendedProperties.length === 0 ? (
                <div className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                  Property matches will appear here based on budget, location, and type.
                </div>
              ) : (
                recommendedProperties.map((property) => (
                  <div key={property.id} className="rounded-2xl border bg-muted/20 p-2">
                    <div className="mb-2 flex items-center justify-between gap-2 px-2">
                      <div className="text-xs font-medium text-muted-foreground">{property.matchScore}% match</div>
                      <Badge variant="secondary" className="rounded-full px-2 py-0.5 text-[10px]">
                        {property.availability}
                      </Badge>
                    </div>
                    <PropertyCard
                      title={property.title}
                      location={property.location}
                      priceLabel={property.priceLabel}
                      type={property.type}
                      availability={property.availability}
                      href={`/properties/${property.id}`}
                    />
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-3xl border bg-card p-4">
            <div className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Quick note</div>
            <Textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Key context, objections, next step…" className="mt-3 min-h-[120px] rounded-2xl" />
            <Button
              className="mt-3 w-full rounded-2xl"
              disabled={noteText.trim().length < 2}
              onClick={async () => {
                await repo.addNote({ organizationId, leadId, message: noteText.trim() });
                setNoteText("");
                setNoteOpen(false);
              }}
            >
              Save note
            </Button>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-[60]">
        <div className="mx-auto w-full max-w-6xl px-4 pb-4 md:px-6">
          <div className="grid grid-cols-4 gap-2 rounded-3xl border bg-popover/90 p-2 backdrop-blur ef-elevation-2">
            <BottomBarButton label="Call" icon={<Phone className="h-4 w-4" />} onClick={() => (window.location.href = `tel:${lead.phone}`)} />
            <BottomBarButton
              label="WhatsApp"
              icon={<MessageCircle className="h-4 w-4" />}
              onClick={() => window.open(`https://wa.me/${sanitizeWhatsApp(lead.phone)}`, "_blank", "noopener,noreferrer")}
            />
            <BottomBarButton label="Follow-up" icon={<CalendarClock className="h-4 w-4" />} onClick={() => setFollowUpOpen(true)} />
            <BottomBarButton label="Note" icon={<StickyNote className="h-4 w-4" />} onClick={() => setNoteOpen(true)} />
          </div>
        </div>
      </div>

      <Sheet open={noteOpen} onOpenChange={setNoteOpen}>
        <SheetContent side="bottom" className="rounded-t-[2rem] p-0">
          <div className="border-b px-5 py-4">
            <SheetHeader>
              <SheetTitle>Add note</SheetTitle>
            </SheetHeader>
          </div>
          <div className="px-5 py-4">
            <Textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Key context, objections, next steps…" className="min-h-[120px] rounded-2xl" />
            <Button
              className="mt-3 w-full rounded-2xl"
              disabled={noteText.trim().length < 2}
              onClick={async () => {
                await repo.addNote({ organizationId, leadId, message: noteText.trim() });
                setNoteText("");
                setNoteOpen(false);
              }}
            >
              Save note
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <FollowUpSheet
        open={followUpOpen}
        onOpenChange={setFollowUpOpen}
        onPick={async (iso) => {
          await repo.setNextFollowUp({ leadId, nextFollowUpAt: iso });
          setFollowUpOpen(false);
        }}
      />

      <LeadReassignSheet
        open={assignmentOpen}
        onOpenChange={setAssignmentOpen}
        agents={agents}
        currentAgentId={lead.assigned_agent_id}
        onPick={async (agentId) => {
          await repo.reassignLead({ leadId, assignedAgentId: agentId });
          setAssignmentOpen(false);
        }}
      />

      <Sheet open={shareOpen} onOpenChange={setShareOpen}>
        <SheetContent side="bottom" className="rounded-t-[2rem] p-0">
          <div className="border-b px-5 py-4">
            <SheetHeader>
              <SheetTitle>Share property</SheetTitle>
            </SheetHeader>
          </div>
          <div className="px-5 py-4">
            <div className="rounded-3xl border border-dashed p-6 text-sm text-muted-foreground">
              Share templates, property picks, and preview cards can be wired into this action.
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function ActionButton({ label, icon, onClick }: { label: string; icon: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-w-[88px] flex-col items-center justify-center gap-1 rounded-3xl border bg-muted/10 px-3 py-3 text-xs font-medium hover:bg-muted/20 active:scale-[0.99]"
    >
      <div className="inline-flex h-9 w-9 items-center justify-center rounded-2xl border bg-background">{icon}</div>
      <div className="truncate">{label}</div>
    </button>
  );
}

function BottomBarButton({ label, icon, onClick }: { label: string; icon: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-center gap-2 rounded-2xl border bg-background px-3 py-3 text-sm font-semibold hover:bg-muted/40 active:scale-[0.99]"
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function InfoRow({
  label,
  value,
  actionLabel,
  onAction,
}: {
  label: string;
  value: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-2xl border bg-background px-3 py-2">
      <div className="flex items-center justify-between gap-3">
        <div className="text-[11px] text-muted-foreground">{label}</div>
        {actionLabel && onAction ? (
          <button type="button" className="text-[11px] font-semibold text-primary hover:underline" onClick={onAction}>
            {actionLabel}
          </button>
        ) : null}
      </div>
      <div className="mt-0.5 truncate text-sm font-medium">{value}</div>
    </div>
  );
}

function InsightRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border bg-background px-3 py-2 text-sm">
      <div className="text-sm font-semibold">{label}</div>
      <div className="truncate text-sm text-muted-foreground">{value}</div>
    </div>
  );
}

function ScoreBar({ label, value, suffix = "" }: { label: string; value: number; suffix?: string }) {
  return (
    <div className="rounded-2xl border bg-background px-3 py-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <div className="text-sm font-semibold">{label}</div>
        <div className="text-sm text-muted-foreground">
          {Math.max(0, Math.min(100, Math.round(value)))}
          {suffix}
        </div>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border bg-muted/15 px-3 py-2">
      <div className="text-sm font-medium">{label}</div>
      <div className="text-sm font-semibold tabular-nums">{value.toLocaleString("en-IN")}</div>
    </div>
  );
}

function FollowUpSheet({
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

        <div className="px-5 py-4">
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

"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  AgentPresence,
  CallConsoleSnapshot,
  CallConference,
  CallEvent,
  CallOutcome,
  CallQueueEntry,
  CallRecord,
  RetryLog,
} from "@/lib/calling/models";
import type { AgentPresenceStatus, CallOutcomeKey, RetryStrategy } from "@/lib/calling/constants";

function normalizeCall(row: Record<string, unknown>): CallRecord {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    lead_id: String(row.lead_id),
    agent_id: row.agent_id ? String(row.agent_id) : null,
    call_sid: row.call_sid ? String(row.call_sid) : null,
    conference_sid: row.conference_sid ? String(row.conference_sid) : null,
    status: String(row.status ?? "queued"),
    duration_seconds: typeof row.duration_seconds === "number" ? row.duration_seconds : row.duration_seconds ? Number(row.duration_seconds) : null,
    recording_url: row.recording_url ? String(row.recording_url) : null,
    started_at: row.started_at ? String(row.started_at) : null,
    ended_at: row.ended_at ? String(row.ended_at) : null,
    outcome: row.outcome ? String(row.outcome) : null,
    retry_count: typeof row.retry_count === "number" ? row.retry_count : Number(row.retry_count ?? 0),
    bridge_latency_ms: typeof row.bridge_latency_ms === "number" ? row.bridge_latency_ms : row.bridge_latency_ms ? Number(row.bridge_latency_ms) : null,
    disconnect_reason: row.disconnect_reason ? String(row.disconnect_reason) : null,
    voicemail_detected: Boolean(row.voicemail_detected),
    live_state: String(row.live_state ?? "queued"),
    recording_status: String(row.recording_status ?? "pending"),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
    lead: row.lead ? normalizeLeadRef(row.lead as Record<string, unknown>) : null,
    agent: row.agent ? normalizeAgentRef(row.agent as Record<string, unknown>) : null,
  };
}

function normalizeLeadRef(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    full_name: String(row.full_name ?? "Unknown"),
    phone: String(row.phone ?? ""),
    source: String(row.source ?? "manual"),
    temperature: String(row.temperature ?? "cold"),
    status: String(row.status ?? "new"),
    preferred_location: row.preferred_location ? String(row.preferred_location) : null,
    interested_property_type: row.interested_property_type ? String(row.interested_property_type) : null,
    budget_min: row.budget_min == null ? null : Number(row.budget_min),
    budget_max: row.budget_max == null ? null : Number(row.budget_max),
  };
}

function normalizeAgentRef(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    full_name: row.full_name ? String(row.full_name) : null,
    phone: row.phone ? String(row.phone) : null,
    role: row.role ? String(row.role) : null,
  };
}

function normalizeQueue(row: Record<string, unknown>): CallQueueEntry {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    lead_id: String(row.lead_id),
    assigned_agent_id: row.assigned_agent_id ? String(row.assigned_agent_id) : null,
    call_id: row.call_id ? String(row.call_id) : null,
    queue_state: String(row.queue_state ?? "queued"),
    priority: typeof row.priority === "number" ? row.priority : Number(row.priority ?? 0),
    retry_count: typeof row.retry_count === "number" ? row.retry_count : Number(row.retry_count ?? 0),
    source_label: row.source_label ? String(row.source_label) : null,
    last_error: row.last_error ? String(row.last_error) : null,
    next_retry_at: row.next_retry_at ? String(row.next_retry_at) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
    lead: row.lead ? normalizeLeadRef(row.lead as Record<string, unknown>) : null,
    agent: row.agent ? normalizeAgentRef(row.agent as Record<string, unknown>) : null,
  };
}

function normalizePresence(row: Record<string, unknown>): AgentPresence {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    agent_id: String(row.agent_id),
    status: String(row.status ?? "offline"),
    active_call_count: typeof row.active_call_count === "number" ? row.active_call_count : Number(row.active_call_count ?? 0),
    concurrent_limit: typeof row.concurrent_limit === "number" ? row.concurrent_limit : Number(row.concurrent_limit ?? 1),
    current_call_id: row.current_call_id ? String(row.current_call_id) : null,
    note: row.note ? String(row.note) : null,
    last_seen_at: row.last_seen_at ? String(row.last_seen_at) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
    agent: row.agent ? normalizeAgentRef(row.agent as Record<string, unknown>) : null,
  };
}

function normalizeEvent(row: Record<string, unknown>): CallEvent {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    call_id: String(row.call_id),
    event_type: String(row.event_type ?? "unknown"),
    payload: (row.payload as Record<string, unknown>) ?? {},
    actor_id: row.actor_id ? String(row.actor_id) : null,
    created_at: String(row.created_at),
  };
}

function normalizeConference(row: Record<string, unknown>): CallConference {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    call_id: String(row.call_id),
    conference_sid: String(row.conference_sid),
    status: String(row.status ?? "queued"),
    participant_count: typeof row.participant_count === "number" ? row.participant_count : Number(row.participant_count ?? 0),
    started_at: row.started_at ? String(row.started_at) : null,
    ended_at: row.ended_at ? String(row.ended_at) : null,
    media_stream_sid: row.media_stream_sid ? String(row.media_stream_sid) : null,
    transcript_status: String(row.transcript_status ?? "pending"),
    metadata: (row.metadata as Record<string, unknown>) ?? {},
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
  };
}

function normalizeRecording(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    call_id: String(row.call_id),
    recording_sid: row.recording_sid ? String(row.recording_sid) : null,
    url: row.url ? String(row.url) : null,
    duration_seconds: row.duration_seconds == null ? null : Number(row.duration_seconds),
    transcription_status: String(row.transcription_status ?? "pending"),
    transcript: row.transcript ? String(row.transcript) : null,
    created_at: String(row.created_at),
  };
}

function normalizeOutcome(row: Record<string, unknown>): CallOutcome {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    call_id: String(row.call_id),
    lead_id: String(row.lead_id),
    outcome: String(row.outcome ?? "callback_later"),
    follow_up_at: row.follow_up_at ? String(row.follow_up_at) : null,
    notes: row.notes ? String(row.notes) : null,
    created_by: row.created_by ? String(row.created_by) : null,
    created_at: String(row.created_at),
  };
}

function normalizeRetry(row: Record<string, unknown>): RetryLog {
  return {
    id: String(row.id),
    organization_id: String(row.organization_id),
    call_id: String(row.call_id),
    attempt_number: typeof row.attempt_number === "number" ? row.attempt_number : Number(row.attempt_number ?? 1),
    strategy: String(row.strategy ?? "round_robin"),
    status: String(row.status ?? "queued"),
    next_agent_id: row.next_agent_id ? String(row.next_agent_id) : null,
    reason: row.reason ? String(row.reason) : null,
    created_at: String(row.created_at),
  };
}

function safeString(value: unknown) {
  return value == null ? null : String(value);
}

async function safeInsert(
  sb: SupabaseClient,
  table: string,
  payload: Record<string, unknown>,
): Promise<void> {
  try {
    const { error } = await sb.from(table).insert(payload);
    if (error) throw error;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("does not exist") || message.includes("relation") || message.includes("schema")) return;
    throw error;
  }
}

export function createCallingRepo(client?: SupabaseClient) {
  const sb = client ?? createSupabaseBrowserClient();

  return {
    async fetchConsoleSnapshot(organizationId: string, leadId?: string | null): Promise<CallConsoleSnapshot> {
      const [callsRes, conferencesRes, queueRes, presenceRes, eventsRes, recordingsRes, outcomesRes] = await Promise.all([
        sb
          .from("calls")
          .select(
            "id,organization_id,lead_id,agent_id,call_sid,conference_sid,status,duration_seconds,recording_url,started_at,ended_at,outcome,retry_count,bridge_latency_ms,disconnect_reason,voicemail_detected,live_state,recording_status,created_at,updated_at,lead:leads(id,full_name,phone,source,temperature,status,preferred_location,interested_property_type,budget_min,budget_max),agent:profiles(id,full_name,phone,role)",
          )
          .eq("organization_id", organizationId)
          .order("created_at", { ascending: false })
          .limit(20),
        sb
          .from("call_conferences")
          .select("id,organization_id,call_id,conference_sid,status,participant_count,started_at,ended_at,media_stream_sid,transcript_status,metadata,created_at,updated_at")
          .eq("organization_id", organizationId)
          .order("created_at", { ascending: false })
          .limit(20),
        sb
          .from("call_queue")
          .select("id,organization_id,lead_id,assigned_agent_id,call_id,queue_state,priority,retry_count,source_label,last_error,next_retry_at,created_at,updated_at,lead:leads(id,full_name,phone,source,temperature,status,preferred_location,interested_property_type,budget_min,budget_max),agent:profiles(id,full_name,phone,role)")
          .eq("organization_id", organizationId)
          .order("priority", { ascending: false })
          .order("created_at", { ascending: true })
          .limit(20),
        sb
          .from("agent_presence")
          .select("id,organization_id,agent_id,status,active_call_count,concurrent_limit,current_call_id,note,last_seen_at,created_at,updated_at,agent:profiles(id,full_name,phone,role)")
          .eq("organization_id", organizationId)
          .order("status", { ascending: true })
          .order("last_seen_at", { ascending: false, nullsFirst: false })
          .limit(20),
        sb
          .from("call_events")
          .select("id,organization_id,call_id,event_type,payload,actor_id,created_at")
          .eq("organization_id", organizationId)
          .order("created_at", { ascending: false })
          .limit(32),
        sb
          .from("call_recordings")
          .select("id,organization_id,call_id,recording_sid,url,duration_seconds,transcription_status,transcript,created_at")
          .eq("organization_id", organizationId)
          .order("created_at", { ascending: false })
          .limit(16),
        sb
          .from("call_outcomes")
          .select("id,organization_id,call_id,lead_id,outcome,follow_up_at,notes,created_by,created_at")
          .eq("organization_id", organizationId)
          .order("created_at", { ascending: false })
          .limit(20),
      ]);

      const snapshot: CallConsoleSnapshot = {
        calls: ((callsRes.data ?? []) as Record<string, unknown>[]).map(normalizeCall),
        conferences: ((conferencesRes.data ?? []) as Record<string, unknown>[]).map(normalizeConference),
        queue: ((queueRes.data ?? []) as Record<string, unknown>[]).map(normalizeQueue),
        presence: ((presenceRes.data ?? []) as Record<string, unknown>[]).map(normalizePresence),
        events: ((eventsRes.data ?? []) as Record<string, unknown>[]).map(normalizeEvent),
        recordings: ((recordingsRes.data ?? []) as Record<string, unknown>[]).map(normalizeRecording),
        outcomes: ((outcomesRes.data ?? []) as Record<string, unknown>[]).map(normalizeOutcome),
      };

      if (leadId) {
        const { data } = await sb
          .from("leads")
          .select("id,full_name,phone,source,temperature,status,preferred_location,interested_property_type,budget_min,budget_max,assigned_agent_id,assigned_agent:profiles(id,full_name,phone,role)")
          .eq("id", leadId)
          .maybeSingle();
        if (data) {
          snapshot.queue = snapshot.queue.filter((entry) => entry.lead_id !== leadId).concat(
            snapshot.queue.length === 0
              ? []
              : [],
          );
        }
      }

      return snapshot;
    },

    async fetchLead(leadId: string) {
      const { data, error } = await sb
        .from("leads")
        .select("id,full_name,phone,email,source,temperature,status,preferred_location,interested_property_type,budget_min,budget_max,assigned_agent_id,score,engagement_score,conversion_probability")
        .eq("id", leadId)
        .maybeSingle();
      if (error) throw error;
      return data as
        | {
            id: string;
            full_name: string;
            phone: string;
            email: string | null;
            source: string;
            temperature: string;
            status: string;
            preferred_location: string | null;
            interested_property_type: string | null;
            budget_min: number | null;
            budget_max: number | null;
            assigned_agent_id: string | null;
            score: number;
            engagement_score: number;
            conversion_probability: number;
          }
        | null;
    },

    async setPresence(input: {
      organizationId: string;
      agentId: string;
      status: AgentPresenceStatus;
      activeCallCount?: number;
      currentCallId?: string | null;
      note?: string | null;
    }) {
      const { error } = await sb.from("agent_presence").upsert({
        organization_id: input.organizationId,
        agent_id: input.agentId,
        status: input.status,
        active_call_count: input.activeCallCount ?? 0,
        current_call_id: input.currentCallId ?? null,
        note: input.note ?? null,
        last_seen_at: new Date().toISOString(),
      });
      if (error) throw error;
    },

    async updateCall(input: {
      callId: string;
      patch: Partial<Pick<CallRecord, "status" | "outcome" | "duration_seconds" | "recording_url" | "ended_at" | "live_state" | "retry_count" | "bridge_latency_ms" | "disconnect_reason" | "voicemail_detected" | "recording_status">>;
    }) {
      const { error } = await sb.from("calls").update(input.patch as Record<string, unknown>).eq("id", input.callId);
      if (error) throw error;
    },

    async logEvent(input: {
      organizationId: string;
      callId: string;
      eventType: string;
      payload?: Record<string, unknown>;
      actorId?: string | null;
    }) {
      await safeInsert(sb, "call_events", {
        organization_id: input.organizationId,
        call_id: input.callId,
        event_type: input.eventType,
        payload: input.payload ?? {},
        actor_id: input.actorId ?? null,
      });
    },

    async logRetry(input: {
      organizationId: string;
      callId: string;
      attemptNumber: number;
      strategy: RetryStrategy | string;
      status?: string;
      nextAgentId?: string | null;
      reason?: string | null;
    }) {
      await safeInsert(sb, "retry_logs", {
        organization_id: input.organizationId,
        call_id: input.callId,
        attempt_number: input.attemptNumber,
        strategy: input.strategy,
        status: input.status ?? "queued",
        next_agent_id: input.nextAgentId ?? null,
        reason: input.reason ?? null,
      });
    },

    async recordOutcome(input: {
      organizationId: string;
      callId: string;
      leadId: string;
      outcome: CallOutcomeKey;
      notes?: string | null;
      followUpAt?: string | null;
      actorId?: string | null;
    }) {
      await safeInsert(sb, "call_outcomes", {
        organization_id: input.organizationId,
        call_id: input.callId,
        lead_id: input.leadId,
        outcome: input.outcome,
        notes: input.notes ?? null,
        follow_up_at: input.followUpAt ?? null,
        created_by: input.actorId ?? null,
      });

      const statusPatch: Record<string, unknown> = {
        status:
          input.outcome === "interested"
            ? "interested"
            : input.outcome === "site_visit"
              ? "site_visit_scheduled"
              : input.outcome === "not_interested"
                ? "lost"
                : input.outcome === "wrong_number"
                  ? "not_responding"
                  : "contacted",
        last_contacted_at: new Date().toISOString(),
        last_outbound_at: new Date().toISOString(),
      };

      const { error: leadError } = await sb.from("leads").update(statusPatch).eq("id", input.leadId);
      if (leadError) throw leadError;

      if (input.followUpAt) {
        await safeInsert(sb, "followups", {
          organization_id: input.organizationId,
          lead_id: input.leadId,
          assigned_to: input.actorId ?? null,
          channel: "call",
          message: input.notes ?? null,
          due_at: input.followUpAt,
          status: "due",
        });
      }

      await safeInsert(sb, "activities", {
        organization_id: input.organizationId,
        lead_id: input.leadId,
        activity_type: "call_outcome",
        message: `Call marked ${input.outcome.replaceAll("_", " ")}`,
        metadata: { outcome: input.outcome, notes: input.notes ?? null, followUpAt: input.followUpAt ?? null },
        created_by: input.actorId ?? null,
      });

      await this.updateCall({
        callId: input.callId,
        patch: {
          outcome: input.outcome,
          status: "completed",
          live_state: "completed",
          ended_at: new Date().toISOString(),
        },
      });

      await this.logEvent({
        organizationId: input.organizationId,
        callId: input.callId,
        eventType: "call_outcome_selected",
        payload: { outcome: input.outcome, followUpAt: input.followUpAt ?? null },
        actorId: input.actorId ?? null,
      });
    },
  };
}

export type CallingRepo = ReturnType<typeof createCallingRepo>;

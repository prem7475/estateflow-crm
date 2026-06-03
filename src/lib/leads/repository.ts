"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { AssignableAgent, Lead, LeadInboxItem, LeadTimelineItem, LeadTag } from "@/lib/leads/models";
import type { LeadInboxQuery } from "@/lib/leads/validators";

type Cursor = { createdAt: string; id: string };

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return globalThis.btoa(binary);
}

function base64ToBytes(base64: string) {
  const binary = globalThis.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function base64UrlEncode(str: string) {
  const bytes = new TextEncoder().encode(str);
  return bytesToBase64(bytes).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function base64UrlDecode(str: string) {
  const padded = str.replaceAll("-", "+").replaceAll("_", "/") + "===".slice((str.length + 3) % 4);
  const bytes = base64ToBytes(padded);
  return new TextDecoder().decode(bytes);
}

function encodeCursor(cursor: Cursor) {
  return base64UrlEncode(JSON.stringify(cursor));
}

function decodeCursor(cursor: string): Cursor | null {
  try {
    const json = base64UrlDecode(cursor);
    const parsed = JSON.parse(json) as Cursor;
    if (!parsed?.createdAt || !parsed?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

function leadSelect() {
  return [
    "id",
    "organization_id",
    "full_name",
    "phone",
    "email",
    "source",
    "interested_property_type",
    "budget_min",
    "budget_max",
    "preferred_location",
    "status",
    "temperature",
    "assigned_agent_id",
    "notes",
    "next_follow_up_at",
    "last_contacted_at",
    "score",
    "engagement_score",
    "conversion_probability",
    "last_activity_at",
    "last_inbound_at",
    "last_outbound_at",
    "created_at",
    "updated_at",
  ].join(",");
}

export function createLeadsRepo(client?: SupabaseClient) {
  const sb = client ?? createSupabaseBrowserClient();

  return {
    async fetchInboxPage(input: LeadInboxQuery): Promise<{ items: LeadInboxItem[]; nextCursor: string | null }> {
      const limit = input.limit ?? 30;
      const cursor = input.cursor ? decodeCursor(input.cursor) : null;
      const nowIso = new Date().toISOString();

      let q = sb
        .from("leads")
        .select(leadSelect())
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(limit);

      if (cursor) {
        q = q.or(`created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`);
      }

      if (input.q && input.q.length > 0) {
        const term = input.q.replaceAll("%", "").replaceAll("_", "").trim();
        if (term.length > 0) {
          q = q.or(`full_name.ilike.%${term}%,phone.ilike.%${term}%`);
        }
      }

      if (input.status && input.status.length > 0) q = q.in("status", input.status);
      if (input.temperature && input.temperature.length > 0) q = q.in("temperature", input.temperature);
      if (input.source && input.source.length > 0) q = q.in("source", input.source);
      if (input.assignedAgentId && input.assignedAgentId.length > 0) q = q.in("assigned_agent_id", input.assignedAgentId);

      if (input.followupDue) {
        q = q.not("next_follow_up_at", "is", null);
        if (input.followupDue === "overdue") {
          q = q.lt("next_follow_up_at", nowIso);
        } else if (input.followupDue === "today") {
          const d = new Date();
          const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).toISOString();
          const end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).toISOString();
          q = q.gte("next_follow_up_at", start).lte("next_follow_up_at", end);
        } else if (input.followupDue === "week") {
          const d = new Date();
          const end = new Date(d.getTime() + 7 * 24 * 3600 * 1000).toISOString();
          q = q.lte("next_follow_up_at", end);
        }
      }

      const { data, error } = await q;
      if (error) throw error;

      const rows = (data ?? []) as unknown as Lead[];
      const items: LeadInboxItem[] = rows.map((l) => ({
        id: l.id,
        full_name: l.full_name,
        phone: l.phone,
        source: l.source,
        status: l.status,
        temperature: l.temperature,
        interested_property_type: l.interested_property_type,
        budget_min: l.budget_min,
        budget_max: l.budget_max,
        preferred_location: l.preferred_location,
        assigned_agent_id: l.assigned_agent_id,
        last_contacted_at: l.last_contacted_at,
        next_follow_up_at: l.next_follow_up_at,
        last_activity_at: l.last_activity_at,
        score: l.score ?? 0,
        engagement_score: l.engagement_score ?? 0,
        conversion_probability: l.conversion_probability ?? 0,
      }));

      const last = rows[rows.length - 1];
      const nextCursor = rows.length === limit && last ? encodeCursor({ createdAt: last.created_at, id: last.id }) : null;
      return { items, nextCursor };
    },

    async fetchLeadById(leadId: string): Promise<Lead | null> {
      const { data, error } = await sb.from("leads").select(leadSelect()).eq("id", leadId).maybeSingle();
      if (error) throw error;
      return (data as unknown as Lead) ?? null;
    },

    async fetchPipeline(limit = 400): Promise<LeadInboxItem[]> {
      const { data, error } = await sb
        .from("leads")
        .select(leadSelect())
        .order("status", { ascending: true })
        .order("last_activity_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      const rows = (data ?? []) as unknown as Lead[];
      return rows.map((l) => ({
        id: l.id,
        full_name: l.full_name,
        phone: l.phone,
        source: l.source,
        status: l.status,
        temperature: l.temperature,
        interested_property_type: l.interested_property_type,
        budget_min: l.budget_min,
        budget_max: l.budget_max,
        preferred_location: l.preferred_location,
        assigned_agent_id: l.assigned_agent_id,
        last_contacted_at: l.last_contacted_at,
        next_follow_up_at: l.next_follow_up_at,
        last_activity_at: l.last_activity_at,
        score: l.score ?? 0,
        engagement_score: l.engagement_score ?? 0,
        conversion_probability: l.conversion_probability ?? 0,
      }));
    },

    async fetchLeadTags(leadId: string): Promise<Array<Pick<LeadTag, "id" | "name" | "color">>> {
      const { data, error } = await sb.from("lead_tag_links").select("tag:lead_tags(id,name,color)").eq("lead_id", leadId);
      if (error) throw error;
      const tags = (data ?? [])
        .map((row) => (row as unknown as { tag: LeadTag | null }).tag)
        .filter((t): t is LeadTag => Boolean(t))
        .map((t) => ({ id: t.id, name: t.name, color: t.color }));
      return tags;
    },

    async fetchTimeline(leadId: string, limit = 60): Promise<LeadTimelineItem[]> {
      const { data, error } = await sb
        .from("lead_timeline_items")
        .select("id,lead_id,item_type,body,meta,actor_id,occurred_at")
        .eq("lead_id", leadId)
        .order("occurred_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as unknown as LeadTimelineItem[];
    },

    async addNote(input: { organizationId: string; leadId: string; message: string }) {
      const { error } = await sb.from("activities").insert({
        organization_id: input.organizationId,
        lead_id: input.leadId,
        activity_type: "note",
        message: input.message,
        metadata: { source: "ui" },
      });
      if (error) throw error;
    },

    async setStatus(input: { leadId: string; status: string }) {
      const { error } = await sb.from("leads").update({ status: input.status }).eq("id", input.leadId);
      if (error) throw error;
    },

    async setTemperature(input: { leadId: string; temperature: string }) {
      const { error } = await sb.from("leads").update({ temperature: input.temperature }).eq("id", input.leadId);
      if (error) throw error;
    },

    async setNextFollowUp(input: { leadId: string; nextFollowUpAt: string | null }) {
      const { error } = await sb.from("leads").update({ next_follow_up_at: input.nextFollowUpAt }).eq("id", input.leadId);
      if (error) throw error;
    },

    async markContacted(input: { leadId: string }) {
      const now = new Date().toISOString();
      const { error } = await sb
        .from("leads")
        .update({ status: "contacted", last_contacted_at: now, last_outbound_at: now })
        .eq("id", input.leadId);
      if (error) throw error;
    },

    async markRead(input: { organizationId: string; leadId: string; userId: string }) {
      const { error } = await sb.from("lead_read_states").upsert({
        organization_id: input.organizationId,
        lead_id: input.leadId,
        user_id: input.userId,
        last_read_at: new Date().toISOString(),
      });
      if (error) throw error;
    },

    async fetchReadStates(input: { userId: string; leadIds: string[] }) {
      if (input.leadIds.length === 0) return new Map<string, string>();
      const { data, error } = await sb
        .from("lead_read_states")
        .select("lead_id,last_read_at")
        .eq("user_id", input.userId)
        .in("lead_id", input.leadIds);
      if (error) throw error;
      const map = new Map<string, string>();
      (data ?? []).forEach((r: { lead_id: string; last_read_at: string }) => {
        if (r.lead_id && r.last_read_at) map.set(r.lead_id, r.last_read_at);
      });
      return map;
    },

    async fetchAssignableAgents(organizationId: string): Promise<AssignableAgent[]> {
      const { data, error } = await sb
        .from("profiles")
        .select("id,full_name,phone,role,is_active")
        .eq("organization_id", organizationId)
        .eq("role", "sales_agent")
        .eq("is_active", true)
        .order("full_name", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as AssignableAgent[];
    },

    async reassignLead(input: { leadId: string; assignedAgentId: string | null }) {
      const { error } = await sb.from("leads").update({ assigned_agent_id: input.assignedAgentId }).eq("id", input.leadId);
      if (error) throw error;
    },
  };
}

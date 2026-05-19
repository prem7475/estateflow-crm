import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type LeadAssignmentMode = "round_robin" | "manual" | "least_busy";

export type AssignedAgent = { id: string; full_name: string | null; phone: string | null };

export async function pickAgentForNewLead(options: {
  organizationId: string;
  mode?: LeadAssignmentMode;
}): Promise<AssignedAgent | null> {
  const admin = createSupabaseAdminClient();

  // Only round robin implemented in MVP; other modes can be added without changing callers.
  const mode = options.mode ?? "round_robin";
  if (mode !== "round_robin") {
    // Fallback to round robin for now.
  }

  const { data: agents, error: agentsErr } = await admin
    .from("profiles")
    .select("id,full_name,phone,created_at")
    .eq("organization_id", options.organizationId)
    .eq("role", "sales_agent")
    .eq("is_active", true)
    .order("created_at", { ascending: true });
  if (agentsErr) throw agentsErr;
  if (!agents || agents.length === 0) return null;

  const agentIds = agents.map((a) => a.id);
  const { data: last, error: lastErr } = await admin
    .from("leads")
    .select("assigned_agent_id,created_at")
    .eq("organization_id", options.organizationId)
    .in("assigned_agent_id", agentIds)
    .not("assigned_agent_id", "is", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (lastErr) throw lastErr;

  const lastId = last?.assigned_agent_id ?? null;
  const startIndex = lastId ? agents.findIndex((a) => a.id === lastId) : -1;
  const nextIndex = (startIndex + 1) % agents.length;
  const next = agents[nextIndex];
  return { id: next.id, full_name: next.full_name, phone: next.phone };
}

export async function pickNextAgentAfter(options: {
  organizationId: string;
  afterAgentId: string;
}): Promise<AssignedAgent | null> {
  const admin = createSupabaseAdminClient();
  const { data: agents, error: agentsErr } = await admin
    .from("profiles")
    .select("id,full_name,phone,created_at")
    .eq("organization_id", options.organizationId)
    .eq("role", "sales_agent")
    .eq("is_active", true)
    .order("created_at", { ascending: true });
  if (agentsErr) throw agentsErr;
  if (!agents || agents.length === 0) return null;

  const idx = agents.findIndex((a) => a.id === options.afterAgentId);
  const next = agents[(idx + 1) % agents.length] ?? agents[0];
  if (!next) return null;
  if (next.id === options.afterAgentId) return null; // only one agent
  return { id: next.id, full_name: next.full_name, phone: next.phone };
}

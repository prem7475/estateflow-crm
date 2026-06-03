-- Lead management upgrade: tags, scoring, read states, assignment logs, and timeline view.

create extension if not exists "pg_trgm";

-- Lead tags
create table if not exists public.lead_tags (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, name)
);

drop trigger if exists lead_tags_set_updated_at on public.lead_tags;
create trigger lead_tags_set_updated_at
before update on public.lead_tags
for each row execute procedure public.set_updated_at();

alter table public.lead_tags enable row level security;
drop policy if exists lead_tags_org on public.lead_tags;
create policy lead_tags_org on public.lead_tags for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

-- Lead <-> tag links
create table if not exists public.lead_tag_links (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  tag_id uuid not null references public.lead_tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (lead_id, tag_id)
);

create index if not exists lead_tag_links_lead_idx on public.lead_tag_links (lead_id);
create index if not exists lead_tag_links_tag_idx on public.lead_tag_links (tag_id);

alter table public.lead_tag_links enable row level security;
drop policy if exists lead_tag_links_org on public.lead_tag_links;
create policy lead_tag_links_org on public.lead_tag_links for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

-- Per-user read state to support "unread" indicators.
create table if not exists public.lead_read_states (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lead_id, user_id)
);

create index if not exists lead_read_states_user_idx on public.lead_read_states (user_id, last_read_at desc);
create index if not exists lead_read_states_lead_idx on public.lead_read_states (lead_id);

drop trigger if exists lead_read_states_set_updated_at on public.lead_read_states;
create trigger lead_read_states_set_updated_at
before update on public.lead_read_states
for each row execute procedure public.set_updated_at();

alter table public.lead_read_states enable row level security;
drop policy if exists lead_read_states_org on public.lead_read_states;
create policy lead_read_states_org on public.lead_read_states for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

-- Assignment logs (for auditability + timeline)
create table if not exists public.lead_assignment_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  from_agent_id uuid references public.profiles(id) on delete set null,
  to_agent_id uuid references public.profiles(id) on delete set null,
  reason text,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists lead_assignment_logs_lead_idx on public.lead_assignment_logs (lead_id, created_at desc);
create index if not exists lead_assignment_logs_to_idx on public.lead_assignment_logs (to_agent_id, created_at desc);

drop trigger if exists lead_assignment_logs_set_updated_at on public.lead_assignment_logs;
create trigger lead_assignment_logs_set_updated_at
before update on public.lead_assignment_logs
for each row execute procedure public.set_updated_at();

alter table public.lead_assignment_logs enable row level security;
drop policy if exists lead_assignment_logs_org on public.lead_assignment_logs;
create policy lead_assignment_logs_org on public.lead_assignment_logs for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

-- Enrich leads for inbox/pipeline performance (denormalized counters + scoring)
alter table public.leads
add column if not exists score int not null default 0 check (score >= 0 and score <= 100),
add column if not exists engagement_score int not null default 0 check (engagement_score >= 0 and engagement_score <= 100),
add column if not exists conversion_probability numeric not null default 0 check (conversion_probability >= 0 and conversion_probability <= 1),
add column if not exists last_activity_at timestamptz,
add column if not exists last_inbound_at timestamptz,
add column if not exists last_outbound_at timestamptz;

create index if not exists leads_org_last_activity_idx on public.leads (organization_id, last_activity_at desc nulls last);
create index if not exists leads_search_name_trgm_idx on public.leads using gin (full_name gin_trgm_ops);
create index if not exists leads_search_phone_trgm_idx on public.leads using gin (phone gin_trgm_ops);

-- Trigger helpers for timeline + inbox.
create or replace function public.leads_touch_last_activity(_lead_id uuid, _at timestamptz)
returns void
language plpgsql
security definer
as $$
begin
  update public.leads
    set last_activity_at = greatest(coalesce(last_activity_at, _at), _at)
  where id = _lead_id;
end;
$$;

create or replace function public.leads_on_activity_insert()
returns trigger
language plpgsql
security definer
as $$
begin
  perform public.leads_touch_last_activity(new.lead_id, new.created_at);
  return new;
end;
$$;

drop trigger if exists activities_touch_leads on public.activities;
create trigger activities_touch_leads
after insert on public.activities
for each row execute procedure public.leads_on_activity_insert();

-- Lead lifecycle activities (status/assignment/temperature changes).
create or replace function public.leads_on_change_log_activity()
returns trigger
language plpgsql
security definer
as $$
declare
  actor uuid := auth.uid();
begin
  if (tg_op <> 'UPDATE') then
    return new;
  end if;

  if (new.status is distinct from old.status) then
    insert into public.activities (organization_id, lead_id, activity_type, message, metadata, created_by)
    values (
      new.organization_id,
      new.id,
      'status_change',
      null,
      jsonb_build_object('from', old.status, 'to', new.status),
      actor
    );
  end if;

  if (new.assigned_agent_id is distinct from old.assigned_agent_id) then
    insert into public.lead_assignment_logs (organization_id, lead_id, from_agent_id, to_agent_id, reason, assigned_by)
    values (new.organization_id, new.id, old.assigned_agent_id, new.assigned_agent_id, 'lead_assignment', actor);

    insert into public.activities (organization_id, lead_id, activity_type, message, metadata, created_by)
    values (
      new.organization_id,
      new.id,
      'assignment_change',
      null,
      jsonb_build_object('from', old.assigned_agent_id, 'to', new.assigned_agent_id),
      actor
    );
  end if;

  if (new.temperature is distinct from old.temperature) then
    insert into public.activities (organization_id, lead_id, activity_type, message, metadata, created_by)
    values (
      new.organization_id,
      new.id,
      'temperature_change',
      null,
      jsonb_build_object('from', old.temperature, 'to', new.temperature),
      actor
    );
  end if;

  return new;
end;
$$;

drop trigger if exists leads_change_log_activity on public.leads;
create trigger leads_change_log_activity
after update on public.leads
for each row execute procedure public.leads_on_change_log_activity();

-- Unified timeline view (read-only).
create or replace view public.lead_timeline_items as
select
  a.id::text as id,
  a.organization_id,
  a.lead_id,
  a.activity_type as item_type,
  a.message as body,
  a.metadata as meta,
  a.created_by as actor_id,
  a.created_at as occurred_at
from public.activities a
union all
select
  c.id::text as id,
  c.organization_id,
  c.lead_id,
  'call' as item_type,
  null::text as body,
  jsonb_build_object(
    'status', c.status,
    'duration_seconds', c.duration_seconds,
    'outcome', c.outcome,
    'recording_url', c.recording_url
  ) as meta,
  c.agent_id as actor_id,
  coalesce(c.started_at, c.created_at) as occurred_at
from public.calls c
union all
select
  m.id::text as id,
  m.organization_id,
  m.lead_id,
  concat('message_', m.channel::text) as item_type,
  m.body as body,
  jsonb_build_object('status', m.status, 'subject', m.subject, 'to_number', m.to_number, 'to_email', m.to_email) as meta,
  m.agent_id as actor_id,
  coalesce(m.sent_at, m.created_at) as occurred_at
from public.messages m
union all
select
  f.id::text as id,
  f.organization_id,
  f.lead_id,
  'followup' as item_type,
  f.message as body,
  jsonb_build_object('status', f.status, 'channel', f.channel, 'due_at', f.due_at, 'template_key', f.template_key) as meta,
  f.assigned_to as actor_id,
  f.created_at as occurred_at
from public.followups f
union all
select
  s.id::text as id,
  s.organization_id,
  s.lead_id,
  concat('share_', s.channel::text) as item_type,
  s.message_text as body,
  jsonb_build_object('share_link', s.share_link, 'property_id', s.property_id) as meta,
  s.sent_by as actor_id,
  s.created_at as occurred_at
from public.lead_property_shares s;

-- Best-effort: opt in key tables for realtime (local Supabase supports this publication).
do $$
begin
  execute 'alter publication supabase_realtime add table public.leads';
exception when undefined_object then
  -- publication missing; ignore
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.activities';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.followups';
exception when undefined_object then
end;
$$;


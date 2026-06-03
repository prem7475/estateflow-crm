-- Calling system upgrade: presence, queueing, retries, outcomes, and event logs.

alter table public.calls
add column if not exists retry_count int not null default 0 check (retry_count >= 0),
add column if not exists bridge_latency_ms int check (bridge_latency_ms >= 0),
add column if not exists disconnect_reason text,
add column if not exists voicemail_detected boolean not null default false,
add column if not exists live_state text not null default 'queued',
add column if not exists recording_status text not null default 'pending';

create index if not exists calls_org_status_created_idx on public.calls (organization_id, status, created_at desc);
create index if not exists calls_org_live_state_idx on public.calls (organization_id, live_state, created_at desc);

alter table public.calls enable row level security;
drop policy if exists calls_org on public.calls;
create policy calls_org on public.calls for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

create table if not exists public.agent_presence (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  agent_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'offline',
  active_call_count int not null default 0 check (active_call_count >= 0),
  concurrent_limit int not null default 1 check (concurrent_limit >= 1),
  current_call_id uuid references public.calls(id) on delete set null,
  note text,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (agent_id)
);

create index if not exists agent_presence_org_status_idx on public.agent_presence (organization_id, status, last_seen_at desc);
create index if not exists agent_presence_agent_idx on public.agent_presence (agent_id, status);

drop trigger if exists agent_presence_set_updated_at on public.agent_presence;
create trigger agent_presence_set_updated_at
before update on public.agent_presence
for each row execute procedure public.set_updated_at();

alter table public.agent_presence enable row level security;
drop policy if exists agent_presence_org on public.agent_presence;
create policy agent_presence_org on public.agent_presence for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

create table if not exists public.call_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  call_id uuid not null references public.calls(id) on delete cascade,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists call_events_call_idx on public.call_events (call_id, created_at desc);
create index if not exists call_events_org_idx on public.call_events (organization_id, created_at desc);

drop trigger if exists call_events_set_updated_at on public.call_events;
create trigger call_events_set_updated_at
before update on public.call_events
for each row execute procedure public.set_updated_at();

alter table public.call_events enable row level security;
drop policy if exists call_events_org on public.call_events;
create policy call_events_org on public.call_events for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

create table if not exists public.call_recordings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  call_id uuid not null references public.calls(id) on delete cascade,
  recording_sid text,
  url text,
  duration_seconds int check (duration_seconds >= 0),
  transcription_status text not null default 'pending',
  transcript text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (call_id)
);

create index if not exists call_recordings_org_idx on public.call_recordings (organization_id, created_at desc);
create index if not exists call_recordings_call_idx on public.call_recordings (call_id);

drop trigger if exists call_recordings_set_updated_at on public.call_recordings;
create trigger call_recordings_set_updated_at
before update on public.call_recordings
for each row execute procedure public.set_updated_at();

alter table public.call_recordings enable row level security;
drop policy if exists call_recordings_org on public.call_recordings;
create policy call_recordings_org on public.call_recordings for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

create table if not exists public.call_outcomes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  call_id uuid not null references public.calls(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  outcome text not null,
  follow_up_at timestamptz,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (call_id)
);

create index if not exists call_outcomes_org_idx on public.call_outcomes (organization_id, created_at desc);
create index if not exists call_outcomes_lead_idx on public.call_outcomes (lead_id, created_at desc);

drop trigger if exists call_outcomes_set_updated_at on public.call_outcomes;
create trigger call_outcomes_set_updated_at
before update on public.call_outcomes
for each row execute procedure public.set_updated_at();

alter table public.call_outcomes enable row level security;
drop policy if exists call_outcomes_org on public.call_outcomes;
create policy call_outcomes_org on public.call_outcomes for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

create table if not exists public.retry_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  call_id uuid not null references public.calls(id) on delete cascade,
  attempt_number int not null default 1 check (attempt_number >= 1),
  strategy text not null default 'round_robin',
  status text not null default 'queued',
  next_agent_id uuid references public.profiles(id) on delete set null,
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists retry_logs_call_idx on public.retry_logs (call_id, created_at desc);
create index if not exists retry_logs_org_idx on public.retry_logs (organization_id, created_at desc);

alter table public.retry_logs enable row level security;
drop policy if exists retry_logs_org on public.retry_logs;
create policy retry_logs_org on public.retry_logs for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

create table if not exists public.call_queue (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  assigned_agent_id uuid references public.profiles(id) on delete set null,
  call_id uuid references public.calls(id) on delete set null,
  queue_state text not null default 'queued',
  priority int not null default 0,
  retry_count int not null default 0 check (retry_count >= 0),
  source_label text,
  last_error text,
  next_retry_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists call_queue_org_idx on public.call_queue (organization_id, queue_state, priority desc, created_at desc);
create index if not exists call_queue_lead_idx on public.call_queue (lead_id, created_at desc);

drop trigger if exists call_queue_set_updated_at on public.call_queue;
create trigger call_queue_set_updated_at
before update on public.call_queue
for each row execute procedure public.set_updated_at();

alter table public.call_queue enable row level security;
drop policy if exists call_queue_org on public.call_queue;
create policy call_queue_org on public.call_queue for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

do $$
begin
  execute 'alter publication supabase_realtime add table public.calls';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.agent_presence';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.call_events';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.call_recordings';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.call_outcomes';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.retry_logs';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.call_queue';
exception when undefined_object then
end;
$$;

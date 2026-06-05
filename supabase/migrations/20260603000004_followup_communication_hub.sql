-- EstateFlow CRM follow-up engine + communication hub

do $$ begin
  create type public.followup_priority as enum ('low', 'medium', 'high', 'urgent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.automation_trigger_type as enum (
    'manual',
    'lead_created',
    'lead_status_changed',
    'lead_reactivated',
    'followup_due'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.automation_step_type as enum (
    'wait',
    'send_whatsapp',
    'send_sms',
    'send_email',
    'create_task',
    'notify_manager',
    'assign_lead',
    'update_stage'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.automation_run_status as enum ('running', 'paused', 'completed', 'failed', 'canceled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.communication_channel as enum ('whatsapp', 'sms', 'email', 'call', 'note');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.message_log_event_type as enum ('sent', 'delivered', 'opened', 'clicked', 'replied');
exception when duplicate_object then null; end $$;

-- Follow-ups: enrich with priority + reminder controls.
alter table public.followups
  add column if not exists title text not null default 'Follow-up',
  add column if not exists priority public.followup_priority not null default 'medium',
  add column if not exists reminder_settings jsonb not null default '{}'::jsonb,
  add column if not exists sequence_run_id uuid,
  add column if not exists completed_by uuid references public.profiles(id) on delete set null;

do $$ begin
  alter table public.followups
    add constraint followups_title_not_empty check (length(trim(title)) > 0);
exception when duplicate_object then null; end $$;

create index if not exists followups_org_priority_idx on public.followups (organization_id, status, priority, due_at);

-- Message templates
create table if not exists public.message_templates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  category text not null,
  channel public.message_channel not null,
  subject text,
  body text not null,
  variables text[] not null default '{}'::text[],
  is_active boolean not null default true,
  archived_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, name)
);

drop trigger if exists message_templates_set_updated_at on public.message_templates;
create trigger message_templates_set_updated_at
before update on public.message_templates
for each row execute procedure public.set_updated_at();

create index if not exists message_templates_org_category_idx on public.message_templates (organization_id, category, channel);

-- Communication threads
create table if not exists public.communication_threads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete cascade,
  channel public.communication_channel not null,
  thread_key text not null,
  title text,
  participant_name text,
  participant_phone text,
  assigned_agent_id uuid references public.profiles(id) on delete set null,
  unread_count int not null default 0,
  last_message_preview text,
  last_event_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, thread_key)
);

drop trigger if exists communication_threads_set_updated_at on public.communication_threads;
create trigger communication_threads_set_updated_at
before update on public.communication_threads
for each row execute procedure public.set_updated_at();

create index if not exists communication_threads_org_last_event_idx on public.communication_threads (organization_id, last_event_at desc nulls last);
create index if not exists communication_threads_lead_idx on public.communication_threads (lead_id, channel);

-- Communication events
create table if not exists public.communication_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  thread_id uuid references public.communication_threads(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete cascade,
  channel public.communication_channel not null,
  event_type text not null,
  direction text not null default 'outbound' check (direction in ('inbound', 'outbound', 'system')),
  status text,
  body text,
  subject text,
  attachments jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  actor_id uuid references public.profiles(id) on delete set null,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists communication_events_set_updated_at on public.communication_events;
create trigger communication_events_set_updated_at
before update on public.communication_events
for each row execute procedure public.set_updated_at();

create index if not exists communication_events_org_idx on public.communication_events (organization_id, occurred_at desc);
create index if not exists communication_events_thread_idx on public.communication_events (thread_id, occurred_at desc);
create index if not exists communication_events_lead_idx on public.communication_events (lead_id, occurred_at desc);

-- Message logs for analytics
create table if not exists public.message_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  message_id uuid references public.messages(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete cascade,
  thread_id uuid references public.communication_threads(id) on delete cascade,
  event_type public.message_log_event_type not null,
  provider_event_id text,
  status text,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists message_logs_set_updated_at on public.message_logs;
create trigger message_logs_set_updated_at
before update on public.message_logs
for each row execute procedure public.set_updated_at();

create index if not exists message_logs_org_idx on public.message_logs (organization_id, occurred_at desc);
create index if not exists message_logs_message_idx on public.message_logs (message_id, occurred_at desc);

alter table public.messages
  add column if not exists thread_id uuid references public.communication_threads(id) on delete set null;

-- Automation sequences
create table if not exists public.automation_sequences (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  description text,
  trigger_type public.automation_trigger_type not null default 'manual',
  status text not null default 'draft' check (status in ('draft', 'active', 'paused', 'archived')),
  is_default boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists automation_sequences_set_updated_at on public.automation_sequences;
create trigger automation_sequences_set_updated_at
before update on public.automation_sequences
for each row execute procedure public.set_updated_at();

create index if not exists automation_sequences_org_status_idx on public.automation_sequences (organization_id, status, trigger_type);

create table if not exists public.automation_steps (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  sequence_id uuid not null references public.automation_sequences(id) on delete cascade,
  step_order int not null,
  step_type public.automation_step_type not null,
  delay_hours int not null default 0,
  channel public.message_channel,
  template_id uuid references public.message_templates(id) on delete set null,
  title text,
  body text,
  condition jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (sequence_id, step_order)
);

drop trigger if exists automation_steps_set_updated_at on public.automation_steps;
create trigger automation_steps_set_updated_at
before update on public.automation_steps
for each row execute procedure public.set_updated_at();

create index if not exists automation_steps_sequence_idx on public.automation_steps (sequence_id, step_order);

create table if not exists public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  sequence_id uuid not null references public.automation_sequences(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete cascade,
  status public.automation_run_status not null default 'running',
  current_step_index int not null default 0,
  context jsonb not null default '{}'::jsonb,
  last_ran_at timestamptz,
  next_run_at timestamptz,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists automation_runs_set_updated_at on public.automation_runs;
create trigger automation_runs_set_updated_at
before update on public.automation_runs
for each row execute procedure public.set_updated_at();

create index if not exists automation_runs_org_status_idx on public.automation_runs (organization_id, status, next_run_at);
create index if not exists automation_runs_lead_idx on public.automation_runs (lead_id, created_at desc);

-- Migrate followup links after new tables are available.
do $$ begin
  alter table public.followups
    add constraint followups_sequence_run_fk foreign key (sequence_run_id) references public.automation_runs(id) on delete set null;
exception when duplicate_object then null; end $$;

-- Realtime publication.
do $$ begin
  execute 'alter publication supabase_realtime add table public.followups';
exception when undefined_object then end $$;
do $$ begin
  execute 'alter publication supabase_realtime add table public.message_templates';
exception when undefined_object then end $$;
do $$ begin
  execute 'alter publication supabase_realtime add table public.communication_threads';
exception when undefined_object then end $$;
do $$ begin
  execute 'alter publication supabase_realtime add table public.communication_events';
exception when undefined_object then end $$;
do $$ begin
  execute 'alter publication supabase_realtime add table public.message_logs';
exception when undefined_object then end $$;
do $$ begin
  execute 'alter publication supabase_realtime add table public.automation_sequences';
exception when undefined_object then end $$;
do $$ begin
  execute 'alter publication supabase_realtime add table public.automation_steps';
exception when undefined_object then end $$;
do $$ begin
  execute 'alter publication supabase_realtime add table public.automation_runs';
exception when undefined_object then end $$;

-- RLS
alter table public.message_templates enable row level security;
alter table public.communication_threads enable row level security;
alter table public.communication_events enable row level security;
alter table public.message_logs enable row level security;
alter table public.automation_sequences enable row level security;
alter table public.automation_steps enable row level security;
alter table public.automation_runs enable row level security;

drop policy if exists message_templates_org on public.message_templates;
create policy message_templates_org on public.message_templates for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists communication_threads_org on public.communication_threads;
create policy communication_threads_org on public.communication_threads for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists communication_events_org on public.communication_events;
create policy communication_events_org on public.communication_events for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists message_logs_org on public.message_logs;
create policy message_logs_org on public.message_logs for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists automation_sequences_org on public.automation_sequences;
create policy automation_sequences_org on public.automation_sequences for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists automation_steps_org on public.automation_steps;
create policy automation_steps_org on public.automation_steps for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists automation_runs_org on public.automation_runs;
create policy automation_runs_org on public.automation_runs for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists followups_org on public.followups;
create policy followups_org on public.followups for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

-- Unified communication timeline view.
create or replace view public.communication_timeline_items as
select
  e.id::text as id,
  e.organization_id,
  e.lead_id,
  e.thread_id,
  e.event_type as item_type,
  coalesce(e.body, e.subject) as body,
  jsonb_build_object(
    'channel', e.channel,
    'direction', e.direction,
    'status', e.status,
    'attachments', e.attachments,
    'metadata', e.metadata
  ) as meta,
  e.actor_id,
  e.occurred_at
from public.communication_events e
union all
select
  m.id::text as id,
  m.organization_id,
  m.lead_id,
  m.thread_id,
  concat('message_', m.channel::text) as item_type,
  m.body,
  jsonb_build_object('status', m.status, 'subject', m.subject, 'to_number', m.to_number, 'to_email', m.to_email) as meta,
  m.agent_id as actor_id,
  coalesce(m.sent_at, m.created_at) as occurred_at
from public.messages m
union all
select
  f.id::text as id,
  f.organization_id,
  f.lead_id,
  null::uuid as thread_id,
  'followup' as item_type,
  coalesce(f.title, f.message) as body,
  jsonb_build_object(
    'status', f.status,
    'channel', f.channel,
    'due_at', f.due_at,
    'priority', f.priority,
    'template_key', f.template_key,
    'reminder_settings', f.reminder_settings
  ) as meta,
  f.assigned_to as actor_id,
  f.created_at as occurred_at
from public.followups f
union all
select
  a.id::text as id,
  a.organization_id,
  a.lead_id,
  null::uuid as thread_id,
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
  null::uuid as thread_id,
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
from public.calls c;

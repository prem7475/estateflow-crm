-- Conference layer for bridged calls, live call state, and media stream placeholders.

create table if not exists public.call_conferences (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  call_id uuid not null references public.calls(id) on delete cascade,
  conference_sid text not null,
  status text not null default 'queued',
  participant_count int not null default 0 check (participant_count >= 0),
  started_at timestamptz,
  ended_at timestamptz,
  media_stream_sid text,
  transcript_status text not null default 'pending',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (call_id),
  unique (conference_sid)
);

create index if not exists call_conferences_org_idx on public.call_conferences (organization_id, created_at desc);
create index if not exists call_conferences_status_idx on public.call_conferences (organization_id, status, created_at desc);
create index if not exists call_conferences_call_idx on public.call_conferences (call_id);

drop trigger if exists call_conferences_set_updated_at on public.call_conferences;
create trigger call_conferences_set_updated_at
before update on public.call_conferences
for each row execute procedure public.set_updated_at();

alter table public.call_conferences enable row level security;
drop policy if exists call_conferences_org on public.call_conferences;
create policy call_conferences_org on public.call_conferences for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

do $$
begin
  execute 'alter publication supabase_realtime add table public.call_conferences';
exception when undefined_object then
end;
$$;

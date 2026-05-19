-- EstateFlow CRM initial schema (Supabase Postgres)

create extension if not exists "pgcrypto";

-- enums
do $$ begin
  create type public.app_role as enum (
    'admin',
    'sales_manager',
    'sales_agent',
    'field_executive',
    'social_media_manager'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lead_source as enum (
    '36_acre',
    'magicbricks',
    'housing',
    'facebook',
    'instagram',
    'website',
    'referral',
    'manual',
    'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.property_type as enum (
    'apartment',
    'villa',
    'plot',
    'commercial',
    'rental'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lead_status as enum (
    'new',
    'call_pending',
    'contacted',
    'interested',
    'site_visit_scheduled',
    'negotiation',
    'won',
    'lost',
    'not_responding'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lead_temperature as enum ('cold', 'warm', 'hot');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.property_availability as enum ('available', 'hold', 'sold', 'rented');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.followup_channel as enum ('whatsapp', 'sms', 'email', 'call');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.followup_status as enum ('due', 'completed', 'snoozed', 'canceled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.message_channel as enum ('whatsapp', 'sms', 'email');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.message_status as enum ('queued', 'sent', 'delivered', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.attendance_status as enum ('present', 'late', 'absent');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.social_post_type as enum (
    'instagram_reel',
    'instagram_post',
    'facebook_post',
    'linkedin_post',
    'story'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.social_post_status as enum ('idea', 'draft', 'scheduled', 'published');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.task_status as enum ('open', 'in_progress', 'done', 'canceled');
exception when duplicate_object then null; end $$;

-- util: updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- organizations
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists organizations_set_updated_at on public.organizations;
create trigger organizations_set_updated_at
before update on public.organizations
for each row execute procedure public.set_updated_at();

-- profiles (maps to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete restrict,
  role public.app_role not null default 'sales_agent',
  full_name text,
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute procedure public.set_updated_at();

-- helper to fetch org id for current user (RLS)
create or replace function public.current_org_id()
returns uuid
language sql
stable
as $$
  select organization_id from public.profiles where id = auth.uid()
$$;

create or replace function public.is_org_member(org_id uuid)
returns boolean
language sql
stable
as $$
  select public.current_org_id() = org_id
$$;

create or replace function public.current_role()
returns public.app_role
language sql
stable
as $$
  select role from public.profiles where id = auth.uid()
$$;

-- team members (simple invite tracking; actual auth invite handled by Supabase Auth)
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  role public.app_role not null,
  invited_by uuid references public.profiles(id) on delete set null,
  status text not null default 'invited' check (status in ('invited', 'accepted', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, email)
);

drop trigger if exists team_members_set_updated_at on public.team_members;
create trigger team_members_set_updated_at
before update on public.team_members
for each row execute procedure public.set_updated_at();

-- lead sources (configurable list per org; also keep enum on leads for easy filtering)
create table if not exists public.lead_sources (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, name)
);

drop trigger if exists lead_sources_set_updated_at on public.lead_sources;
create trigger lead_sources_set_updated_at
before update on public.lead_sources
for each row execute procedure public.set_updated_at();

-- leads
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  full_name text not null,
  phone text not null,
  email text,
  source public.lead_source not null default 'manual',
  interested_property_type public.property_type,
  budget_min numeric,
  budget_max numeric,
  preferred_location text,
  status public.lead_status not null default 'new',
  temperature public.lead_temperature not null default 'cold',
  assigned_agent_id uuid references public.profiles(id) on delete set null,
  notes text,
  next_follow_up_at timestamptz,
  last_contacted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists leads_org_created_at_idx on public.leads (organization_id, created_at desc);
create index if not exists leads_org_status_idx on public.leads (organization_id, status);
create index if not exists leads_org_agent_idx on public.leads (organization_id, assigned_agent_id);

drop trigger if exists leads_set_updated_at on public.leads;
create trigger leads_set_updated_at
before update on public.leads
for each row execute procedure public.set_updated_at();

-- properties
create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  location text,
  address text,
  property_type public.property_type not null,
  price numeric,
  size_sqft numeric,
  bedrooms int,
  bathrooms int,
  floor int,
  furnishing_status text,
  availability_status public.property_availability not null default 'available',
  description text,
  amenities text[],
  units_available int not null default 1,
  owner_name text,
  internal_tags text[],
  share_slug text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists properties_org_type_idx on public.properties (organization_id, property_type);
create index if not exists properties_org_status_idx on public.properties (organization_id, availability_status);
create index if not exists properties_org_price_idx on public.properties (organization_id, price);

drop trigger if exists properties_set_updated_at on public.properties;
create trigger properties_set_updated_at
before update on public.properties
for each row execute procedure public.set_updated_at();

create table if not exists public.property_images (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  bucket text not null default 'property-images',
  path text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists property_images_set_updated_at on public.property_images;
create trigger property_images_set_updated_at
before update on public.property_images
for each row execute procedure public.set_updated_at();

create table if not exists public.property_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  bucket text not null default 'property-documents',
  path text not null,
  label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists property_documents_set_updated_at on public.property_documents;
create trigger property_documents_set_updated_at
before update on public.property_documents
for each row execute procedure public.set_updated_at();

-- lead property shares
create table if not exists public.lead_property_shares (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  channel public.message_channel not null default 'whatsapp',
  share_link text not null,
  message_text text,
  sent_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists lead_property_shares_set_updated_at on public.lead_property_shares;
create trigger lead_property_shares_set_updated_at
before update on public.lead_property_shares
for each row execute procedure public.set_updated_at();

-- activities (timeline)
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete cascade,
  activity_type text not null,
  message text,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists activities_lead_idx on public.activities (lead_id, created_at desc);

drop trigger if exists activities_set_updated_at on public.activities;
create trigger activities_set_updated_at
before update on public.activities
for each row execute procedure public.set_updated_at();

-- calls
create table if not exists public.calls (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  agent_id uuid references public.profiles(id) on delete set null,
  call_sid text,
  conference_sid text,
  status text not null default 'queued',
  duration_seconds int,
  recording_url text,
  started_at timestamptz,
  ended_at timestamptz,
  outcome text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists calls_lead_idx on public.calls (lead_id, started_at desc);

drop trigger if exists calls_set_updated_at on public.calls;
create trigger calls_set_updated_at
before update on public.calls
for each row execute procedure public.set_updated_at();

-- messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete cascade,
  agent_id uuid references public.profiles(id) on delete set null,
  channel public.message_channel not null,
  provider_message_id text,
  status public.message_status not null default 'queued',
  to_number text,
  to_email text,
  subject text,
  body text,
  error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists messages_lead_idx on public.messages (lead_id, created_at desc);

drop trigger if exists messages_set_updated_at on public.messages;
create trigger messages_set_updated_at
before update on public.messages
for each row execute procedure public.set_updated_at();

-- followups
create table if not exists public.followups (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  assigned_to uuid references public.profiles(id) on delete set null,
  channel public.followup_channel not null default 'call',
  template_key text,
  message text,
  due_at timestamptz not null,
  status public.followup_status not null default 'due',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists followups_due_idx on public.followups (organization_id, status, due_at);
create index if not exists followups_lead_idx on public.followups (lead_id, due_at desc);

drop trigger if exists followups_set_updated_at on public.followups;
create trigger followups_set_updated_at
before update on public.followups
for each row execute procedure public.set_updated_at();

-- attendance
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  check_in_time timestamptz,
  check_out_time timestamptz,
  check_in_latitude numeric,
  check_in_longitude numeric,
  check_out_latitude numeric,
  check_out_longitude numeric,
  status public.attendance_status not null default 'present',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists attendance_user_day_idx on public.attendance (user_id, created_at desc);

drop trigger if exists attendance_set_updated_at on public.attendance;
create trigger attendance_set_updated_at
before update on public.attendance
for each row execute procedure public.set_updated_at();

-- social posts
create table if not exists public.social_posts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  assigned_to uuid references public.profiles(id) on delete set null,
  post_type public.social_post_type not null,
  caption text,
  media_bucket text default 'social-media',
  media_path text,
  status public.social_post_status not null default 'idea',
  scheduled_at timestamptz,
  published_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists social_posts_schedule_idx on public.social_posts (organization_id, status, scheduled_at);

drop trigger if exists social_posts_set_updated_at on public.social_posts;
create trigger social_posts_set_updated_at
before update on public.social_posts
for each row execute procedure public.set_updated_at();

-- tasks (general tasks like missed call followups)
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete cascade,
  assigned_to uuid references public.profiles(id) on delete set null,
  title text not null,
  description text,
  due_at timestamptz,
  status public.task_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tasks_due_idx on public.tasks (organization_id, status, due_at);

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
before update on public.tasks
for each row execute procedure public.set_updated_at();

-- integration settings (encrypted-at-rest via Supabase secrets; DB stores references + non-secrets)
create table if not exists public.integration_settings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  twilio_phone_number text,
  whatsapp_sender_number text,
  lead_webhook_secret_hash text,
  lead_assignment_mode text not null default 'round_robin' check (lead_assignment_mode in ('round_robin', 'manual', 'least_busy')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id)
);

drop trigger if exists integration_settings_set_updated_at on public.integration_settings;
create trigger integration_settings_set_updated_at
before update on public.integration_settings
for each row execute procedure public.set_updated_at();

-- notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notifications_user_unread_idx on public.notifications (user_id) where read_at is null;

drop trigger if exists notifications_set_updated_at on public.notifications;
create trigger notifications_set_updated_at
before update on public.notifications
for each row execute procedure public.set_updated_at();

-- RLS
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.team_members enable row level security;
alter table public.lead_sources enable row level security;
alter table public.leads enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;
alter table public.property_documents enable row level security;
alter table public.lead_property_shares enable row level security;
alter table public.activities enable row level security;
alter table public.calls enable row level security;
alter table public.messages enable row level security;
alter table public.followups enable row level security;
alter table public.attendance enable row level security;
alter table public.social_posts enable row level security;
alter table public.tasks enable row level security;
alter table public.integration_settings enable row level security;
alter table public.notifications enable row level security;

-- orgs: users can see only their org row
drop policy if exists org_select on public.organizations;
create policy org_select on public.organizations
for select using (public.is_org_member(id));

drop policy if exists org_update_admin on public.organizations;
create policy org_update_admin on public.organizations
for update using (public.current_role() = 'admin' and public.is_org_member(id));

-- profiles
drop policy if exists profiles_self_select on public.profiles;
create policy profiles_self_select on public.profiles
for select using (public.is_org_member(organization_id));

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles
for update using (id = auth.uid())
with check (id = auth.uid());

-- team_members: admin/manager
drop policy if exists team_members_admin_select on public.team_members;
create policy team_members_admin_select on public.team_members
for select using (
  public.is_org_member(organization_id)
  and public.current_role() in ('admin', 'sales_manager')
);

drop policy if exists team_members_admin_write on public.team_members;
create policy team_members_admin_write on public.team_members
for all using (
  public.is_org_member(organization_id)
  and public.current_role() in ('admin', 'sales_manager')
)
with check (
  public.is_org_member(organization_id)
  and public.current_role() in ('admin', 'sales_manager')
);

-- generic org-scoped policies helper pattern
create or replace function public.org_policy(org_id uuid)
returns boolean
language sql
stable
as $$
  select public.is_org_member(org_id)
$$;

-- leads: org access; agents see assigned + managers/admin see all
drop policy if exists leads_select on public.leads;
create policy leads_select on public.leads
for select using (
  public.org_policy(organization_id)
  and (
    public.current_role() in ('admin', 'sales_manager')
    or assigned_agent_id = auth.uid()
    or public.current_role() in ('field_executive', 'social_media_manager')
  )
);

drop policy if exists leads_insert on public.leads;
create policy leads_insert on public.leads
for insert with check (public.org_policy(organization_id));

drop policy if exists leads_update on public.leads;
create policy leads_update on public.leads
for update using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

-- properties: org members can read/write; restrict delete to admin/manager
drop policy if exists properties_select on public.properties;
create policy properties_select on public.properties
for select using (public.org_policy(organization_id));

drop policy if exists properties_write on public.properties;
create policy properties_write on public.properties
for insert with check (public.org_policy(organization_id));

drop policy if exists properties_update on public.properties;
create policy properties_update on public.properties
for update using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists properties_delete on public.properties;
create policy properties_delete on public.properties
for delete using (
  public.org_policy(organization_id)
  and public.current_role() in ('admin', 'sales_manager')
);

-- org-scoped tables: select/insert/update for org members
create or replace function public.create_org_policies(table_name text)
returns void
language plpgsql
as $$
begin
  -- no-op helper placeholder; policies are defined explicitly below for clarity.
end;
$$;

-- property_images/documents
drop policy if exists property_images_select on public.property_images;
create policy property_images_select on public.property_images for select using (public.org_policy(organization_id));
drop policy if exists property_images_write on public.property_images;
create policy property_images_write on public.property_images for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists property_documents_select on public.property_documents;
create policy property_documents_select on public.property_documents for select using (public.org_policy(organization_id));
drop policy if exists property_documents_write on public.property_documents;
create policy property_documents_write on public.property_documents for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

-- activities/calls/messages/followups/shares/tasks/notifications/social_posts/attendance/lead_sources/integration_settings
-- Explicit policies (simple org scope; fine-grained rules enforced at API layer for MVP)
do $$ begin
  perform 1;
end $$;

drop policy if exists lead_sources_org on public.lead_sources;
create policy lead_sources_org on public.lead_sources for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists activities_org on public.activities;
create policy activities_org on public.activities for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists calls_org on public.calls;
create policy calls_org on public.calls for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists messages_org on public.messages;
create policy messages_org on public.messages for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists followups_org on public.followups;
create policy followups_org on public.followups for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists shares_org on public.lead_property_shares;
create policy shares_org on public.lead_property_shares for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists attendance_org on public.attendance;
create policy attendance_org on public.attendance for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists social_posts_org on public.social_posts;
create policy social_posts_org on public.social_posts for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists tasks_org on public.tasks;
create policy tasks_org on public.tasks for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists integration_settings_org on public.integration_settings;
create policy integration_settings_org on public.integration_settings for all
using (public.org_policy(organization_id) and public.current_role() = 'admin')
with check (public.org_policy(organization_id) and public.current_role() = 'admin');

drop policy if exists notifications_org on public.notifications;
create policy notifications_org on public.notifications for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

-- Realtime: add publications from Supabase dashboard for notifications if desired.


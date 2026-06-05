-- Property inventory upgrade: richer schema, matching, views, shares, visits, owners, and media.

alter table public.properties
add column if not exists slug text,
add column if not exists property_code text,
add column if not exists category text,
add column if not exists listing_type text,
add column if not exists city text,
add column if not exists locality text,
add column if not exists pincode text,
add column if not exists latitude numeric,
add column if not exists longitude numeric,
add column if not exists negotiable boolean not null default false,
add column if not exists maintenance numeric,
add column if not exists booking_amount numeric,
add column if not exists carpet_area numeric,
add column if not exists builtup_area numeric,
add column if not exists balconies int,
add column if not exists total_floors int,
add column if not exists facing text,
add column if not exists furnishing text,
add column if not exists developer_name text,
add column if not exists broker_name text,
add column if not exists highlights text[] not null default '{}'::text[],
add column if not exists tags text[] not null default '{}'::text[],
add column if not exists notes text,
add column if not exists views int not null default 0 check (views >= 0),
add column if not exists shares int not null default 0 check (shares >= 0),
add column if not exists enquiries int not null default 0 check (enquiries >= 0),
add column if not exists site_visits int not null default 0 check (site_visits >= 0),
add column if not exists match_score numeric not null default 0,
add column if not exists brochure_count int not null default 0 check (brochure_count >= 0);

create unique index if not exists properties_slug_unique_idx on public.properties (slug) where slug is not null;
create unique index if not exists properties_code_unique_idx on public.properties (property_code) where property_code is not null;
create index if not exists properties_city_idx on public.properties (organization_id, city, locality);
create index if not exists properties_listing_idx on public.properties (organization_id, listing_type, category);
create index if not exists properties_match_idx on public.properties (organization_id, match_score desc, created_at desc);

create table if not exists public.property_owners (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  owner_kind text not null default 'owner',
  name text not null,
  phone text,
  email text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists property_owners_property_idx on public.property_owners (property_id, created_at desc);
create index if not exists property_owners_org_idx on public.property_owners (organization_id, owner_kind);

drop trigger if exists property_owners_set_updated_at on public.property_owners;
create trigger property_owners_set_updated_at
before update on public.property_owners
for each row execute procedure public.set_updated_at();

create table if not exists public.property_videos (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  bucket text not null default 'property-images',
  path text not null,
  thumbnail_path text,
  title text,
  sort_order int not null default 0,
  duration_seconds int check (duration_seconds >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists property_videos_property_idx on public.property_videos (property_id, sort_order, created_at desc);
create index if not exists property_videos_org_idx on public.property_videos (organization_id, created_at desc);

drop trigger if exists property_videos_set_updated_at on public.property_videos;
create trigger property_videos_set_updated_at
before update on public.property_videos
for each row execute procedure public.set_updated_at();

alter table public.property_images
add column if not exists alt_text text,
add column if not exists caption text,
add column if not exists file_name text,
add column if not exists mime_type text,
add column if not exists file_size bigint,
add column if not exists title text;

alter table public.property_documents
add column if not exists document_type text,
add column if not exists file_name text,
add column if not exists mime_type text,
add column if not exists file_size bigint;

create table if not exists public.property_views (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  user_id uuid references public.profiles(id) on delete set null,
  session_id text,
  source text,
  referrer text,
  viewed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists property_views_property_idx on public.property_views (property_id, viewed_at desc);
create index if not exists property_views_org_idx on public.property_views (organization_id, viewed_at desc);

drop trigger if exists property_views_set_updated_at on public.property_views;
create trigger property_views_set_updated_at
before update on public.property_views
for each row execute procedure public.set_updated_at();

create table if not exists public.property_shares (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  channel public.message_channel not null default 'whatsapp',
  recipient text,
  share_link text not null,
  message_text text,
  sent_by uuid references public.profiles(id) on delete set null,
  opens int not null default 0 check (opens >= 0),
  last_opened_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists property_shares_property_idx on public.property_shares (property_id, created_at desc);
create index if not exists property_shares_org_idx on public.property_shares (organization_id, created_at desc);

drop trigger if exists property_shares_set_updated_at on public.property_shares;
create trigger property_shares_set_updated_at
before update on public.property_shares
for each row execute procedure public.set_updated_at();

create table if not exists public.property_matches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  match_score numeric not null default 0,
  match_reasons jsonb not null default '[]'::jsonb,
  explanation text,
  status text not null default 'recommended',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lead_id, property_id)
);

create index if not exists property_matches_lead_idx on public.property_matches (lead_id, match_score desc, created_at desc);
create index if not exists property_matches_property_idx on public.property_matches (property_id, created_at desc);

drop trigger if exists property_matches_set_updated_at on public.property_matches;
create trigger property_matches_set_updated_at
before update on public.property_matches
for each row execute procedure public.set_updated_at();

create table if not exists public.property_visits (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  assigned_to uuid references public.profiles(id) on delete set null,
  scheduled_at timestamptz not null,
  status text not null default 'scheduled',
  notes text,
  outcome text,
  visit_latitude numeric,
  visit_longitude numeric,
  checked_in_at timestamptz,
  checked_out_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists property_visits_schedule_idx on public.property_visits (organization_id, scheduled_at desc, status);
create index if not exists property_visits_property_idx on public.property_visits (property_id, scheduled_at desc);

drop trigger if exists property_visits_set_updated_at on public.property_visits;
create trigger property_visits_set_updated_at
before update on public.property_visits
for each row execute procedure public.set_updated_at();

alter table public.properties enable row level security;
alter table public.property_images enable row level security;
alter table public.property_documents enable row level security;
alter table public.property_videos enable row level security;
alter table public.property_views enable row level security;
alter table public.property_shares enable row level security;
alter table public.property_matches enable row level security;
alter table public.property_visits enable row level security;
alter table public.property_owners enable row level security;

drop policy if exists properties_org on public.properties;
create policy properties_org on public.properties for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists property_images_org on public.property_images;
create policy property_images_org on public.property_images for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists property_documents_org on public.property_documents;
create policy property_documents_org on public.property_documents for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists property_videos_org on public.property_videos;
create policy property_videos_org on public.property_videos for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists property_views_org on public.property_views;
create policy property_views_org on public.property_views for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists property_shares_org on public.property_shares;
create policy property_shares_org on public.property_shares for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists property_matches_org on public.property_matches;
create policy property_matches_org on public.property_matches for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists property_visits_org on public.property_visits;
create policy property_visits_org on public.property_visits for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

drop policy if exists property_owners_org on public.property_owners;
create policy property_owners_org on public.property_owners for all
using (public.org_policy(organization_id))
with check (public.org_policy(organization_id));

do $$
begin
  execute 'alter publication supabase_realtime add table public.properties';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.property_images';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.property_documents';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.property_videos';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.property_views';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.property_shares';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.property_matches';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.property_visits';
exception when undefined_object then
end;
$$;

do $$
begin
  execute 'alter publication supabase_realtime add table public.property_owners';
exception when undefined_object then
end;
$$;

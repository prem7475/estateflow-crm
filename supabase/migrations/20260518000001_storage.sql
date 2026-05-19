-- Storage buckets + basic policies (property images, docs, social media, attendance selfies)

-- Buckets
insert into storage.buckets (id, name, public)
values
  ('property-images', 'property-images', false),
  ('property-documents', 'property-documents', false),
  ('social-media', 'social-media', false),
  ('attendance-selfies', 'attendance-selfies', false)
on conflict (id) do nothing;

-- Path convention: org/{orgId}/...
create or replace function public.storage_org_id(object_name text)
returns uuid
language sql
stable
as $$
  select nullif(split_part(object_name, '/', 2), '')::uuid
$$;

-- RLS for storage.objects
alter table storage.objects enable row level security;

drop policy if exists "org read objects" on storage.objects;
create policy "org read objects"
on storage.objects for select
using (
  bucket_id in ('property-images', 'property-documents', 'social-media', 'attendance-selfies')
  and public.is_org_member(public.storage_org_id(name))
);

drop policy if exists "org write objects" on storage.objects;
create policy "org write objects"
on storage.objects for insert
with check (
  bucket_id in ('property-images', 'property-documents', 'social-media', 'attendance-selfies')
  and public.is_org_member(public.storage_org_id(name))
);

drop policy if exists "org update objects" on storage.objects;
create policy "org update objects"
on storage.objects for update
using (
  bucket_id in ('property-images', 'property-documents', 'social-media', 'attendance-selfies')
  and public.is_org_member(public.storage_org_id(name))
)
with check (
  bucket_id in ('property-images', 'property-documents', 'social-media', 'attendance-selfies')
  and public.is_org_member(public.storage_org_id(name))
);

drop policy if exists "org delete objects" on storage.objects;
create policy "org delete objects"
on storage.objects for delete
using (
  bucket_id in ('property-images', 'property-documents', 'social-media', 'attendance-selfies')
  and public.is_org_member(public.storage_org_id(name))
);


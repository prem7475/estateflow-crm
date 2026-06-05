-- Add dedicated video storage bucket and allow org-scoped access.

insert into storage.buckets (id, name, public)
values ('property-videos', 'property-videos', false)
on conflict (id) do nothing;

drop policy if exists "org read objects" on storage.objects;
create policy "org read objects"
on storage.objects for select
using (
  bucket_id in ('property-images', 'property-documents', 'property-videos', 'social-media', 'attendance-selfies')
  and public.is_org_member(public.storage_org_id(name))
);

drop policy if exists "org write objects" on storage.objects;
create policy "org write objects"
on storage.objects for insert
with check (
  bucket_id in ('property-images', 'property-documents', 'property-videos', 'social-media', 'attendance-selfies')
  and public.is_org_member(public.storage_org_id(name))
);

drop policy if exists "org update objects" on storage.objects;
create policy "org update objects"
on storage.objects for update
using (
  bucket_id in ('property-images', 'property-documents', 'property-videos', 'social-media', 'attendance-selfies')
  and public.is_org_member(public.storage_org_id(name))
)
with check (
  bucket_id in ('property-images', 'property-documents', 'property-videos', 'social-media', 'attendance-selfies')
  and public.is_org_member(public.storage_org_id(name))
);

drop policy if exists "org delete objects" on storage.objects;
create policy "org delete objects"
on storage.objects for delete
using (
  bucket_id in ('property-images', 'property-documents', 'property-videos', 'social-media', 'attendance-selfies')
  and public.is_org_member(public.storage_org_id(name))
);


-- Engineers Report photos: private storage bucket + access rules.
-- Run ONCE in Supabase -> SQL Editor -> New query -> Run.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ereport-photos', 'ereport-photos', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "ereport photos read"   on storage.objects;
drop policy if exists "ereport photos upload" on storage.objects;
drop policy if exists "ereport photos delete" on storage.objects;

create policy "ereport photos read"   on storage.objects for select to authenticated using (bucket_id = 'ereport-photos');
create policy "ereport photos upload" on storage.objects for insert to authenticated with check (bucket_id = 'ereport-photos');
create policy "ereport photos delete" on storage.objects for delete to authenticated using (bucket_id = 'ereport-photos');

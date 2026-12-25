-- Business photos: a public storage bucket with one folder per business; owners manage their own folder.
alter table public.businesses add column if not exists photo_path text;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('business-photos', 'business-photos', true, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];
create policy "business photos owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'business-photos' and ((storage.foldername(name))[1] = (select public.my_business_id())::text or (select public.is_admin())));
create policy "business photos owner update" on storage.objects for update to authenticated
  using (bucket_id = 'business-photos' and ((storage.foldername(name))[1] = (select public.my_business_id())::text or (select public.is_admin())));
create policy "business photos owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'business-photos' and ((storage.foldername(name))[1] = (select public.my_business_id())::text or (select public.is_admin())));

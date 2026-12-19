begin;

set local lock_timeout = '5s';
set local statement_timeout = '60s';

alter table public.team_projects
  add column if not exists thumbnail_path text check (thumbnail_path is null or char_length(thumbnail_path) <= 200),
  add column if not exists thumbnail_at timestamptz;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-thumbnails', 'project-thumbnails', false, 262144, array['image/jpeg'])
on conflict (id) do nothing;

drop policy if exists "project thumbnails read org" on storage.objects;
create policy "project thumbnails read org" on storage.objects for select to authenticated
  using (bucket_id = 'project-thumbnails' and (storage.foldername(name))[1] in (select o::text from public.auth_org_ids() o));

drop policy if exists "project thumbnails insert org" on storage.objects;
create policy "project thumbnails insert org" on storage.objects for insert to authenticated
  with check (bucket_id = 'project-thumbnails' and (storage.foldername(name))[1] in (select o::text from public.auth_org_ids() o));

drop policy if exists "project thumbnails update org" on storage.objects;
create policy "project thumbnails update org" on storage.objects for update to authenticated
  using (bucket_id = 'project-thumbnails' and (storage.foldername(name))[1] in (select o::text from public.auth_org_ids() o))
  with check (bucket_id = 'project-thumbnails' and (storage.foldername(name))[1] in (select o::text from public.auth_org_ids() o));

commit;

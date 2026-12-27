-- Run once in the Supabase SQL Editor. Safe to run again.
insert into storage.buckets (id, name, public, file_size_limit)
values ('workspaces', 'workspaces', false, 5242880)
on conflict (id) do update set public = false, file_size_limit = 5242880;

-- Each user can reach only the files inside the folder named after their user id.
drop policy if exists "workspaces select own" on storage.objects;
drop policy if exists "workspaces insert own" on storage.objects;
drop policy if exists "workspaces update own" on storage.objects;
drop policy if exists "workspaces delete own" on storage.objects;

create policy "workspaces select own" on storage.objects for select to authenticated
using (bucket_id = 'workspaces' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "workspaces insert own" on storage.objects for insert to authenticated
with check (bucket_id = 'workspaces' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "workspaces update own" on storage.objects for update to authenticated
using (bucket_id = 'workspaces' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'workspaces' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "workspaces delete own" on storage.objects for delete to authenticated
using (bucket_id = 'workspaces' and (storage.foldername(name))[1] = (select auth.uid())::text);

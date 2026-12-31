-- Book covers (T-043): a private Storage bucket, read only through the app's covers route. Each user reaches only
-- the files in their own folder (`<user_id>/<book_id>/<file>`): the app uploads and reads with the user's
-- session, so Storage checks ownership too, besides the app's own checks. JPEG, PNG or WebP, up to 2 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('reading-covers', 'reading-covers', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
--> statement-breakpoint
create policy "reading_covers_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'reading-covers' and (storage.foldername(name))[1] = (select auth.uid())::text);
--> statement-breakpoint
create policy "reading_covers_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'reading-covers' and (storage.foldername(name))[1] = (select auth.uid())::text);
--> statement-breakpoint
create policy "reading_covers_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'reading-covers' and (storage.foldername(name))[1] = (select auth.uid())::text);

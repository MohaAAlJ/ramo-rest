-- Public bucket for dish photos uploaded from the dashboard. Only owner/admin may write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists roma_images_read on storage.objects;
drop policy if exists roma_images_insert on storage.objects;
drop policy if exists roma_images_update on storage.objects;
drop policy if exists roma_images_delete on storage.objects;
create policy roma_images_read on storage.objects for select to authenticated using (bucket_id = 'product-images' and (select private.is_staff()));
create policy roma_images_insert on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and (select private.is_editor()));
create policy roma_images_update on storage.objects for update to authenticated using (bucket_id = 'product-images' and (select private.is_editor())) with check (bucket_id = 'product-images' and (select private.is_editor()));
create policy roma_images_delete on storage.objects for delete to authenticated using (bucket_id = 'product-images' and (select private.is_editor()));

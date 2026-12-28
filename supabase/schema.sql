-- ROMA: run once in Supabase SQL Editor. Public reads; staff writes enforced by RLS.
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 role text not null default 'client' check(role in ('owner','admin','server','client')),
 created_at timestamptz not null default now()
);
create table if not exists public.products (
 id text primary key, name_ar text not null, description_ar text not null default '',
 price numeric(10,2) check(price >= 0),
 category_id text not null check(category_id in ('pizza','western','desserts','drinks')),
 image_url text not null default '', available boolean not null default true,
 sort_order integer not null default 0,
 created_at timestamptz not null default now()
);
create table if not exists public.site_settings (
 id integer primary key check(id=1), about_ar text not null default '',
 address_ar text not null default '',maps_url text not null default '',phone text not null default ''
);
insert into public.site_settings(id,about_ar,address_ar) values
 (1,'مطعم روما — بيتزا ومشاوي غربية بطابع مميز. سيتم تحديث قصة المطعم ومعلومات المالك قريبًا.','سيتم إضافة عنوان المطعم قريبًا')
on conflict (id) do nothing;
create or replace function public.new_user_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin insert into public.profiles(id,role) values(new.id,'client') on conflict(id) do nothing;return new;end;$$;
drop trigger if exists auth_user_profile_created on auth.users;
create trigger auth_user_profile_created after insert on auth.users for each row execute function public.new_user_profile();
create or replace function public.is_staff_editor() returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.profiles where id=(select auth.uid()) and role in ('owner','admin'));
$$;
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.profiles where id=(select auth.uid()) and role in ('owner','admin','server'));
$$;
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.site_settings enable row level security;
drop policy if exists profile_self_read on public.profiles;
create policy profile_self_read on public.profiles for select to authenticated using(id=(select auth.uid()));
-- No user-facing INSERT/UPDATE/DELETE policies for profiles. Roles assigned by trusted SQL only.
drop policy if exists products_read_available on public.products;
create policy products_read_available on public.products for select to anon,authenticated using(available or public.is_staff());
drop policy if exists products_insert_staff on public.products;
create policy products_insert_staff on public.products for insert to authenticated with check(public.is_staff_editor());
drop policy if exists products_update_staff on public.products;
create policy products_update_staff on public.products for update to authenticated using(public.is_staff_editor()) with check(public.is_staff_editor());
drop policy if exists products_delete_staff on public.products;
create policy products_delete_staff on public.products for delete to authenticated using(public.is_staff_editor());
drop policy if exists settings_read_public on public.site_settings;
create policy settings_read_public on public.site_settings for select to anon,authenticated using(true);
drop policy if exists settings_edit_staff on public.site_settings;
create policy settings_edit_staff on public.site_settings for update to authenticated using(public.is_staff_editor()) with check(public.is_staff_editor());
drop policy if exists settings_insert_staff on public.site_settings;
create policy settings_insert_staff on public.site_settings for insert to authenticated with check(public.is_staff_editor());
-- After registering your account, promote ONLY that user using trusted SQL Editor:
-- UPDATE public.profiles SET role = 'owner' WHERE id = 'YOUR-AUTH-USER-UUID';
-- Never expose the service_role key in Vite or push secrets to Git.

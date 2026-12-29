-- ROMA Restaurant: normalized schema (3NF).
-- Nothing from the prototype is deleted: its tables move to the private "legacy" schema, which the API does not expose,
-- and usable products, settings and staff roles are copied from there. Once everything is confirmed, run:
--   drop schema legacy cascade;
create schema if not exists legacy;
revoke all on schema legacy from public;

do $$
declare r record;
begin
  -- Old sign-up triggers would write to tables that are about to move. Dropping the function also drops its trigger,
  -- and unlike dropping the trigger directly it does not require owning auth.users.
  for r in select distinct f.oid::regprocedure as signature from pg_trigger t join pg_proc f on f.oid = t.tgfoid
    where t.tgrelid = 'auth.users'::regclass and not t.tgisinternal
      and f.pronamespace = 'public'::regnamespace and f.prosrc ilike '%profiles%'
  loop execute format('drop function %s cascade', r.signature); end loop;
  for r in select c.relname, c.relkind from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v') and c.relname in (
      'profiles', 'customers', 'categories', 'products', 'product_images', 'tags', 'product_tags', 'restaurant_tables',
      'reservations', 'orders', 'order_items', 'contact_messages', 'site_settings', 'opening_hours',
      'menu_products', 'staff_reservations', 'staff_orders')
  loop execute format('alter %s public.%I set schema legacy', case when r.relkind = 'v' then 'view' else 'table' end, r.relname); end loop;

  for r in select typname from pg_type where typnamespace = 'public'::regnamespace and typtype = 'e'
    and typname in ('app_role', 'reservation_status', 'order_status', 'order_type')
  loop execute format('alter type public.%I set schema legacy', r.typname); end loop;
end $$;

drop function if exists public.new_user_profile();
drop function if exists public.is_staff_editor() cascade;
drop function if exists public.is_staff() cascade;
create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;

-- Helpers live outside the API-exposed schema.
create schema if not exists private;

create type public.app_role as enum ('owner', 'admin', 'server', 'client');
create type public.reservation_status as enum ('pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no_show');
create type public.order_status as enum ('new', 'preparing', 'ready', 'completed', 'cancelled');
create type public.order_type as enum ('pickup', 'dine_in');

-- ---------------------------------------------------------------- people
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username = lower(username) and length(username) between 2 and 60),
  display_name text not null default '',
  role public.app_role not null default 'client',
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(full_name) between 2 and 80),
  phone text not null check (phone ~ '^\+?[0-9]{7,15}$'),
  created_at timestamptz not null default now(),
  unique (phone, full_name)
);

-- --------------------------------------------------------------- catalog
create table public.categories (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name_ar text not null check (length(trim(name_ar)) > 0),
  emoji text not null default '🍽️',
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table public.products (
  id text primary key default gen_random_uuid()::text,
  category_id text not null references public.categories (id) on update cascade on delete restrict,
  name_ar text not null check (length(trim(name_ar)) between 1 and 120),
  description_ar text not null default '' check (length(description_ar) <= 1000),
  price numeric(10, 2) check (price >= 0), -- null = price not announced yet
  available boolean not null default true,
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category_id, sort_order);

create table public.product_images (
  id bigint generated always as identity primary key,
  product_id text not null references public.products (id) on delete cascade,
  url text not null check (url ~ '^(/images/|https?://)'),
  sort_order integer not null default 0,
  unique (product_id, url)
);

create table public.tags (
  id bigint generated always as identity primary key,
  name_ar text not null unique check (length(trim(name_ar)) between 1 and 40)
);

create table public.product_tags (
  product_id text not null references public.products (id) on delete cascade,
  tag_id bigint not null references public.tags (id) on delete cascade,
  primary key (product_id, tag_id)
);
create index product_tags_tag_idx on public.product_tags (tag_id);

-- ---------------------------------------------------------- reservations
create table public.restaurant_tables (
  id bigint generated always as identity primary key,
  label text not null unique,
  seats integer not null check (seats between 1 and 30),
  is_active boolean not null default true
);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  customer_id uuid not null references public.customers (id) on delete restrict,
  table_id bigint not null references public.restaurant_tables (id) on delete restrict,
  party_size integer not null check (party_size between 1 and 30),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.reservation_status not null default 'pending',
  notes text not null default '' check (length(notes) <= 500),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- The database itself makes double-booking a table impossible.
  constraint reservations_no_overlap exclude using gist (
    table_id extensions.gist_int8_ops with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status in ('pending', 'confirmed', 'seated'))
);
create index reservations_starts_idx on public.reservations (starts_at);
create index reservations_customer_idx on public.reservations (customer_id);

-- ---------------------------------------------------------------- orders
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  customer_id uuid not null references public.customers (id) on delete restrict,
  type public.order_type not null default 'pickup',
  status public.order_status not null default 'new',
  notes text not null default '' check (length(notes) <= 500),
  created_at timestamptz not null default now()
);
create index orders_created_idx on public.orders (created_at desc);
create index orders_customer_idx on public.orders (customer_id);

create table public.order_items (
  order_id uuid not null references public.orders (id) on delete cascade,
  line_no integer not null,
  product_id text references public.products (id) on delete set null,
  -- Deliberate snapshots: later menu edits must not rewrite past orders.
  product_name text not null,
  unit_price numeric(10, 2) check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 50),
  primary key (order_id, line_no)
);
create index order_items_product_idx on public.order_items (product_id);

-- --------------------------------------------------------------- content
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 80),
  email text not null check (length(email) <= 160 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  message text not null check (length(message) between 5 and 2000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.site_settings (
  id integer primary key default 1 check (id = 1),
  about_ar text not null default '',
  vision_ar text not null default '',
  mission_ar text not null default '',
  address_ar text not null default '',
  maps_url text not null default '',
  phone text not null default '',
  email text not null default '',
  instagram_url text not null default '' check (instagram_url = '' or instagram_url ~ '^https://'),
  facebook_url text not null default '' check (facebook_url = '' or facebook_url ~ '^https://'),
  timezone text not null default 'Asia/Hebron',
  updated_at timestamptz not null default now()
);

create table public.opening_hours (
  weekday integer primary key check (weekday between 0 and 6), -- 0 = Sunday
  opens_at time not null,
  closes_at time not null,
  is_closed boolean not null default false
);

-- ------------------------------------------------------------- functions
create function private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('owner', 'admin', 'server'));
$$;
create function private.is_editor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role in ('owner', 'admin'));
$$;
create function private.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'owner');
$$;

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;
create trigger products_touch before update on public.products for each row execute function private.touch_updated_at();
create trigger settings_touch before update on public.site_settings for each row execute function private.touch_updated_at();

-- Every new account starts as a powerless client. The role is never read from user-supplied metadata.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_name text := lower(split_part(coalesce(new.email, new.id::text), '@', 1));
begin
  if length(v_name) < 2 or length(v_name) > 50 or exists (select 1 from public.profiles where username = v_name) then
    v_name := left(v_name, 40) || '-' || left(new.id::text, 8);
  end if;
  insert into public.profiles (id, username, display_name) values (new.id, v_name, v_name) on conflict (id) do nothing;
  return new;
end; $$;
create trigger auth_user_profile_created after insert on auth.users for each row execute function private.handle_new_user();

insert into public.profiles (id, username, display_name)
select u.id,
  case when length(x.n) between 2 and 50 and row_number() over (partition by x.n order by u.created_at) = 1
    then x.n else left(x.n, 40) || '-' || left(u.id::text, 8) end,
  x.n
from auth.users u cross join lateral (select lower(split_part(coalesce(u.email, u.id::text), '@', 1)) as n) x;

create function private.upsert_customer(p_name text, p_phone text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_phone text := regexp_replace(coalesce(p_phone, ''), '[\s().-]', '', 'g');
begin
  if length(trim(coalesce(p_name, ''))) not between 2 and 80 then raise exception 'INVALID_NAME'; end if;
  if v_phone !~ '^\+?[0-9]{7,15}$' then raise exception 'INVALID_PHONE'; end if;
  insert into public.customers (full_name, phone) values (trim(p_name), v_phone)
  on conflict (phone, full_name) do update set phone = excluded.phone returning id into v_id;
  return v_id;
end; $$;

create function public.available_slots(p_date date, p_party integer)
returns table (slot timestamptz, free_tables integer)
language sql stable security definer set search_path = '' as $$
  with cfg as (
    select s.timezone as tz, (p_date + h.opens_at) as opens,
      (p_date + h.closes_at) + case when h.closes_at <= h.opens_at then interval '1 day' else interval '0' end as closes
    from public.site_settings s cross join public.opening_hours h
    where s.id = 1 and h.weekday = extract(dow from p_date)::integer and not h.is_closed
  ), slots as (
    select g at time zone cfg.tz as t
    from cfg cross join lateral generate_series(cfg.opens, cfg.closes - interval '90 minutes', interval '30 minutes') g
  ), counted as (
    select slots.t, (
      select count(*)::integer from public.restaurant_tables rt
      where rt.is_active and rt.seats >= p_party and not exists (
        select 1 from public.reservations r
        where r.table_id = rt.id and r.status in ('pending', 'confirmed', 'seated')
          and tstzrange(r.starts_at, r.ends_at) && tstzrange(slots.t, slots.t + interval '90 minutes'))
    ) as free
    from slots
    where slots.t > now() + interval '30 minutes' and slots.t < now() + interval '60 days'
  )
  select t, free from counted where p_party between 1 and 30 and free > 0 order by t;
$$;

create function public.create_reservation(p_name text, p_phone text, p_party integer, p_starts_at timestamptz, p_notes text default '')
returns text
language plpgsql security definer set search_path = '' as $$
declare v_customer uuid; v_ref text; v_table bigint; v_tz text;
begin
  select timezone into v_tz from public.site_settings where id = 1;
  -- A slot after midnight belongs to the previous day's opening hours.
  if not exists (
    select 1 from public.available_slots((p_starts_at at time zone v_tz)::date, p_party) where slot = p_starts_at
    union all
    select 1 from public.available_slots((p_starts_at at time zone v_tz)::date - 1, p_party) where slot = p_starts_at
  ) then raise exception 'SLOT_UNAVAILABLE'; end if;
  v_customer := private.upsert_customer(p_name, p_phone);
  if (select count(*) from public.reservations r join public.customers c on c.id = r.customer_id
      where c.phone = (select phone from public.customers where id = v_customer)
        and r.status in ('pending', 'confirmed') and r.starts_at > now()) >= 3 then
    raise exception 'TOO_MANY_REQUESTS';
  end if;
  -- Smallest table that fits; if someone wins the race for it, try the next one.
  for v_table in select id from public.restaurant_tables where is_active and seats >= p_party order by seats, id loop
    begin
      insert into public.reservations (customer_id, table_id, party_size, starts_at, ends_at, notes)
      values (v_customer, v_table, p_party, p_starts_at, p_starts_at + interval '90 minutes', left(coalesce(p_notes, ''), 500))
      returning reference into v_ref;
      return v_ref;
    exception when exclusion_violation then null;
    end;
  end loop;
  raise exception 'SLOT_UNAVAILABLE';
end; $$;

-- Items: [{"product_id": "...", "quantity": 2}]. Names and prices always come from the database, never the browser.
create function public.place_order(p_name text, p_phone text, p_type public.order_type, p_items jsonb, p_notes text default '')
returns text
language plpgsql security definer set search_path = '' as $$
declare v_customer uuid; v_order uuid; v_ref text; v_expected integer; v_count integer;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 40 then
    raise exception 'EMPTY_ORDER';
  end if;
  v_customer := private.upsert_customer(p_name, p_phone);
  if (select count(*) from public.orders o join public.customers c on c.id = o.customer_id
      where c.phone = (select phone from public.customers where id = v_customer)
        and o.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'TOO_MANY_REQUESTS';
  end if;
  insert into public.orders (customer_id, type, notes) values (v_customer, p_type, left(coalesce(p_notes, ''), 500))
  returning id, reference into v_order, v_ref;
  with wanted as (
    select i.product_id, sum(i.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as i(product_id text, quantity integer) group by i.product_id
  )
  insert into public.order_items (order_id, line_no, product_id, product_name, unit_price, quantity)
  select v_order, row_number() over (order by p.sort_order, p.id), p.id, p.name_ar, p.price, w.quantity
  from wanted w join public.products p on p.id = w.product_id and p.available
  join public.categories c on c.id = p.category_id and c.is_active;
  get diagnostics v_count = row_count;
  select count(distinct i.product_id) into v_expected from jsonb_to_recordset(p_items) as i(product_id text);
  if v_count = 0 or v_count <> v_expected then raise exception 'ITEM_UNAVAILABLE'; end if;
  return v_ref;
end; $$;

create function public.submit_message(p_name text, p_email text, p_message text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.contact_messages where email = lower(trim(p_email)) and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'TOO_MANY_REQUESTS';
  end if;
  insert into public.contact_messages (name, email, message) values (trim(p_name), lower(trim(p_email)), trim(p_message));
end; $$;

-- Saves a product with its images and tags in one transaction. SECURITY INVOKER: RLS still decides who may write.
create function public.save_product(p jsonb) returns text
language plpgsql security invoker set search_path = '' as $$
declare v_id text := coalesce(nullif(p ->> 'id', ''), gen_random_uuid()::text);
begin
  insert into public.products as t (id, category_id, name_ar, description_ar, price, available, featured, sort_order)
  values (v_id, p ->> 'category_id', trim(p ->> 'name_ar'), coalesce(p ->> 'description_ar', ''), (p ->> 'price')::numeric,
    coalesce((p ->> 'available')::boolean, true), coalesce((p ->> 'featured')::boolean, false), coalesce((p ->> 'sort_order')::integer, 0))
  on conflict (id) do update set category_id = excluded.category_id, name_ar = excluded.name_ar,
    description_ar = excluded.description_ar, price = excluded.price, available = excluded.available,
    featured = excluded.featured, sort_order = excluded.sort_order;
  delete from public.product_images where product_id = v_id;
  insert into public.product_images (product_id, url, sort_order)
  select v_id, u.url, min(u.n) from jsonb_array_elements_text(coalesce(p -> 'images', '[]')) with ordinality u(url, n)
  where trim(u.url) <> '' group by u.url;
  insert into public.tags (name_ar)
  select distinct trim(x) from jsonb_array_elements_text(coalesce(p -> 'tags', '[]')) x where trim(x) <> ''
  on conflict (name_ar) do nothing;
  delete from public.product_tags where product_id = v_id;
  insert into public.product_tags (product_id, tag_id)
  select v_id, t.id from public.tags t
  where t.name_ar in (select trim(x) from jsonb_array_elements_text(coalesce(p -> 'tags', '[]')) x);
  return v_id;
end; $$;

create function public.set_user_role(p_user uuid, p_role public.app_role) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_owner() then raise exception 'NOT_ALLOWED' using errcode = '42501'; end if;
  perform 1 from public.profiles where role = 'owner' for update;
  if p_role <> 'owner' and not exists (select 1 from public.profiles where role = 'owner' and id <> p_user) then
    raise exception 'LAST_OWNER';
  end if;
  update public.profiles set role = p_role where id = p_user;
end; $$;

-- ----------------------------------------------------------------- views
-- security_invoker: the caller's own RLS applies.
create view public.menu_products with (security_invoker = true) as
select p.id, p.category_id, p.name_ar, p.description_ar, p.price, p.available, p.featured, p.sort_order,
  coalesce((select jsonb_agg(i.url order by i.sort_order, i.id) from public.product_images i where i.product_id = p.id), '[]'::jsonb) as images,
  coalesce((select jsonb_agg(t.name_ar order by t.name_ar) from public.product_tags pt join public.tags t on t.id = pt.tag_id where pt.product_id = p.id), '[]'::jsonb) as tags
from public.products p;

create view public.staff_reservations with (security_invoker = true) as
select r.id, r.reference, r.party_size, r.starts_at, r.ends_at, r.status, r.notes, r.created_at,
  c.full_name as customer_name, c.phone as customer_phone, t.label as table_label
from public.reservations r
join public.customers c on c.id = r.customer_id
join public.restaurant_tables t on t.id = r.table_id;

create view public.staff_orders with (security_invoker = true) as
select o.id, o.reference, o.type, o.status, o.notes, o.created_at, c.full_name as customer_name, c.phone as customer_phone,
  coalesce((select jsonb_agg(jsonb_build_object('product_name', i.product_name, 'quantity', i.quantity, 'unit_price', i.unit_price) order by i.line_no)
    from public.order_items i where i.order_id = o.id), '[]'::jsonb) as items,
  (select sum(i.quantity * i.unit_price) from public.order_items i where i.order_id = o.id) as total,
  exists (select 1 from public.order_items i where i.order_id = o.id and i.unit_price is null) as has_unpriced_items
from public.orders o join public.customers c on c.id = o.customer_id;

-- ------------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.tags enable row level security;
alter table public.product_tags enable row level security;
alter table public.restaurant_tables enable row level security;
alter table public.reservations enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.contact_messages enable row level security;
alter table public.site_settings enable row level security;
alter table public.opening_hours enable row level security;

create policy profiles_read on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.is_owner()));

create policy categories_read on public.categories for select to anon, authenticated using (is_active or (select private.is_staff()));
create policy products_read on public.products for select to anon, authenticated using (available or (select private.is_staff()));
create policy images_read on public.product_images for select to anon, authenticated using (true);
create policy tags_read on public.tags for select to anon, authenticated using (true);
create policy product_tags_read on public.product_tags for select to anon, authenticated using (true);
create policy settings_read on public.site_settings for select to anon, authenticated using (true);
create policy hours_read on public.opening_hours for select to anon, authenticated using (true);

do $$
declare t text;
begin
  foreach t in array array['categories', 'products', 'product_images', 'tags', 'product_tags', 'restaurant_tables'] loop
    execute format('create policy %I on public.%I for insert to authenticated with check ((select private.is_editor()))', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select private.is_editor())) with check ((select private.is_editor()))', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select private.is_editor()))', t || '_delete', t);
  end loop;
end $$;
create policy settings_update on public.site_settings for update to authenticated using ((select private.is_editor())) with check ((select private.is_editor()));
create policy hours_update on public.opening_hours for update to authenticated using ((select private.is_editor())) with check ((select private.is_editor()));

create policy tables_read on public.restaurant_tables for select to authenticated using ((select private.is_staff()));
create policy customers_read on public.customers for select to authenticated using ((select private.is_staff()));
create policy reservations_read on public.reservations for select to authenticated using ((select private.is_staff()));
create policy reservations_update on public.reservations for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy orders_read on public.orders for select to authenticated using ((select private.is_staff()));
create policy orders_update on public.orders for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy order_items_read on public.order_items for select to authenticated using ((select private.is_staff()));
create policy messages_read on public.contact_messages for select to authenticated using ((select private.is_staff()));
create policy messages_update on public.contact_messages for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));
create policy messages_delete on public.contact_messages for delete to authenticated using ((select private.is_editor()));

-- ---------------------------------------------------------------- grants
-- Explicit, so the result does not depend on a project's default privileges.
-- Only this schema's own objects: the project has other tables and functions (such as the backup rules) that must keep working.
revoke all on public.profiles, public.customers, public.categories, public.products, public.product_images, public.tags,
  public.product_tags, public.restaurant_tables, public.reservations, public.orders, public.order_items, public.contact_messages,
  public.site_settings, public.opening_hours, public.menu_products, public.staff_reservations, public.staff_orders
  from anon, authenticated;
revoke all on function public.available_slots(date, integer),
  public.create_reservation(text, text, integer, timestamptz, text),
  public.place_order(text, text, public.order_type, jsonb, text),
  public.submit_message(text, text, text), public.save_product(jsonb), public.set_user_role(uuid, public.app_role)
  from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
grant usage on schema public, private to anon, authenticated;
grant execute on function private.is_staff(), private.is_editor(), private.is_owner() to anon, authenticated;
-- scripts/create-staff.mjs assigns the first owner with the server-side secret key.
grant usage on schema public to service_role;
grant select, update on public.profiles to service_role;

grant select on public.categories, public.products, public.product_images, public.tags, public.product_tags,
  public.site_settings, public.opening_hours, public.menu_products to anon, authenticated;
grant select on public.profiles, public.customers, public.restaurant_tables, public.reservations, public.orders,
  public.order_items, public.contact_messages, public.staff_reservations, public.staff_orders to authenticated;
grant insert, update, delete on public.categories, public.products, public.product_images, public.tags,
  public.product_tags, public.restaurant_tables to authenticated;
grant update on public.site_settings, public.opening_hours to authenticated;
grant update (status) on public.reservations, public.orders to authenticated;
grant update (is_read), delete on public.contact_messages to authenticated;

grant execute on function public.available_slots(date, integer),
  public.create_reservation(text, text, integer, timestamptz, text),
  public.place_order(text, text, public.order_type, jsonb, text),
  public.submit_message(text, text, text) to anon, authenticated;
grant execute on function public.save_product(jsonb), public.set_user_role(uuid, public.app_role) to authenticated;

-- ------------------------------------------------------- prototype data
-- Rows are read as JSON because the live prototype tables may not have exactly the columns in the repository.
do $$
begin
  if to_regclass('legacy.profiles') is not null then
    update public.profiles p set role = (l.j ->> 'role')::public.app_role
    from (select to_jsonb(x) as j from legacy.profiles x) l
    where l.j ->> 'id' = p.id::text and l.j ->> 'role' in ('owner', 'admin', 'server');
  end if;

  if to_regclass('legacy.products') is not null then
    insert into public.categories (id, name_ar, emoji, sort_order) values
      ('pizza', 'البيتزا', '🍕', 1), ('western', 'الغربي', '🍔', 2), ('desserts', 'الحلويات', '🍰', 4), ('drinks', 'المشروبات', '🥤', 5);

    -- The old list was imported several times, so keep one row per dish and category: the most recently edited one.
    create temporary table kept on commit drop as
    select distinct on (category_id, name) *
    from (
      select j, j ->> 'id' as id, coalesce(nullif(trim(j ->> 'name_ar'), ''), nullif(trim(j ->> 'name'), '')) as name,
        case when j ->> 'category_id' in ('pizza', 'western', 'desserts', 'drinks') then j ->> 'category_id' else 'western' end as category_id,
        trim(j ->> 'image_url') as image_url
      from (select to_jsonb(x) as j from legacy.products x) rows
    ) old
    where name is not null and id is not null
    order by category_id, name, (j ->> 'updated_at')::timestamptz desc nulls last, id;

    insert into public.products (id, category_id, name_ar, description_ar, price, available, featured, sort_order)
    select id, category_id, left(name, 120), left(coalesce(j ->> 'description_ar', ''), 1000),
      case when (j ->> 'price')::numeric >= 0 then (j ->> 'price')::numeric end,
      coalesce((j ->> 'available')::boolean, (j ->> 'is_available')::boolean, true),
      coalesce((j ->> 'is_featured')::boolean, false) or coalesce(image_url in ('/images/western/beef-cheeseburger.webp',
        '/images/western/chicken-scaloppine.webp', '/images/western/fried-chicken.webp', '/images/western/chicken-pizza.webp'), false),
      coalesce((j ->> 'sort_order')::integer, 0)
    from kept;

    -- The logo was only a stand-in for a missing photo; the site shows the category icon instead.
    insert into public.product_images (product_id, url)
    select id, image_url from kept where image_url ~ '^(/images/|https?://)' and image_url not like '/images/branding/%';
    drop table kept;
  end if;
  if to_regclass('legacy.site_settings') is not null then
    -- The prototype's "coming soon" sentences are dropped so that the new starting texts can fill them in.
    insert into public.site_settings (id, about_ar, address_ar, maps_url, phone)
    select 1, case when l.j ->> 'about_ar' like '%سيتم تحديث%' then '' else coalesce(l.j ->> 'about_ar', '') end,
      case when l.j ->> 'address_ar' like 'سيتم إضافة%' then '' else coalesce(l.j ->> 'address_ar', l.j ->> 'address', '') end,
      coalesce(l.j ->> 'maps_url', ''), coalesce(l.j ->> 'phone', l.j ->> 'whatsapp', '')
    from (select to_jsonb(x) as j from legacy.site_settings x limit 1) l;
  end if;
end $$;

notify pgrst, 'reload schema';

import test from 'node:test';
import assert from 'node:assert/strict';
import { asUser, createDatabase } from '../scripts/local-supabase.mjs';

const JAAD = '11111111-1111-4111-8111-111111111111';

test('upgrading keeps old products, settings, roles and tables', async () => {
  const db = await createDatabase({
    beforeMigrations: (old) => old.exec(`
      insert into auth.users (id, email) values ('${JAAD}', 'jaad@admin.com');
      update public.profiles set role = 'admin';
      insert into public.products (id, name_ar, price, category_id, image_url, sort_order) values
        ('western-01', 'بيف برجر بالجبنة', 28, 'western', '/images/western/beef-cheeseburger.webp', 1),
        ('added-by-hand', 'بيتزا خضار', 35, 'pizza', 'https://example.com/pizza.jpg', 2);
      update public.site_settings set phone = '0590000000';
      -- Tables that exist in the live project but not in the repository.
      create table public.categories (id uuid primary key default gen_random_uuid(), name text);
      create type public.order_status as enum ('x');
    `),
  });
  const one = async (sql) => (await db.query(sql)).rows[0];

  const burger = await one(`select * from public.menu_products where id = 'western-01'`);
  assert.equal(Number(burger.price), 28);
  const pizza = await one(`select * from public.menu_products where id = 'added-by-hand'`);
  assert.equal(pizza.category_id, 'pizza');
  assert.deepEqual(pizza.images, ['https://example.com/pizza.jpg']);

  const settings = await one('select * from public.site_settings');
  assert.equal(settings.phone, '0590000000');
  assert.doesNotMatch(settings.about_ar, /سيتم تحديث/);
  assert.notEqual(settings.vision_ar, '');

  const profile = await one('select * from public.profiles');
  assert.deepEqual([profile.username, profile.role], ['jaad', 'admin']);
  await asUser(db, JAAD, (tx) => tx.query(`select public.save_product('{"category_id": "pizza", "name_ar": "جديد"}')`));

  assert.equal((await one('select count(*)::int as n from legacy.products')).n, 2, 'the originals are kept');
  await assert.rejects(asUser(db, JAAD, (tx) => tx.query('select * from legacy.products')), /permission denied/);
});

test('upgrading the shape used by the live project removes repeats and logo stand-ins', async () => {
  const db = await createDatabase({
    beforeMigrations: (old) => old.exec(`
      drop table public.products, public.site_settings cascade;
      create table public.products (id uuid primary key default gen_random_uuid(), name text, name_ar text, description_ar text,
        price numeric, image_url text, is_available boolean, is_featured boolean default false, sort_order integer,
        updated_at timestamptz, available boolean not null default true, legacy_category_id uuid, category_id text);
      insert into public.products (name_ar, price, image_url, sort_order, updated_at, category_id, available) values
        ('كولا', 5, '/images/branding/logo.webp', 1, '2026-12-01', 'drinks', true),
        ('كولا', 6, '/images/branding/logo.webp', 1, '2026-12-02', 'drinks', true),
        ('برجر', 25, '/images/western/beef-cheeseburger.webp', 1, '2026-12-01', 'western', false);
      create table public.site_settings (id integer primary key, phone text, whatsapp text, address text, address_ar text, currency text);
      insert into public.site_settings values (1, null, '0591111111', null, null, 'ILS');
      -- The separate backup feature: its storage rules call this function, so signed-in users must keep access to it.
      create table public.site_access (user_id uuid, access_role text);
      insert into auth.users (id, email) values ('${JAAD}', 'jaad@admin.com');
      update public.profiles set role = 'admin';
      insert into public.site_access values ('${JAAD}', 'admin');
      create function public.has_site_role(roles text[]) returns boolean language sql stable security definer as
        $$ select exists (select 1 from public.site_access where user_id = auth.uid() and access_role = any(roles)) $$;
      create policy backup_upload on storage.objects for insert to authenticated
        with check (bucket_id = 'ramo-backups' and public.has_site_role(array['admin']));
    `),
  });
  for (const bucket of ['ramo-backups', 'product-images']) {
    await asUser(db, JAAD, (tx) => tx.query('insert into storage.objects (bucket_id, name) values ($1, $2)', [bucket, 'file']));
  }
  const { rows } = await db.query('select * from public.menu_products where price is not null order by category_id');
  assert.deepEqual(rows.map((row) => [row.name_ar, Number(row.price), row.available, row.images]), [
    ['كولا', 6, true, ['https://images.unsplash.com/photo-1629654613528-5d0a2e4166de?auto=format&fit=crop&w=600&h=450&q=55']],
    ['برجر', 25, false, ['/images/western/beef-cheeseburger.webp']],
  ]);
  const settings = (await db.query('select * from public.site_settings')).rows[0];
  assert.equal(settings.phone, '0591111111');
  assert.notEqual(settings.about_ar, '');
});

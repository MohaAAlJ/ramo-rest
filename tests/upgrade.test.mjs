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
  assert.notEqual(burger.description_ar, '');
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

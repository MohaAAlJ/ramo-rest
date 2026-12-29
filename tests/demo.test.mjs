import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { addUser, asUser, createDatabase } from '../scripts/local-supabase.mjs';

test('sample data fills the dashboard once and can be removed completely', async () => {
  const db = await createDatabase();
  const admin = await addUser(db, 'admin', 'admin');
  const count = async (table) => (await asUser(db, admin, (tx) => tx.query(`select count(*)::int as n from public.${table}`))).rows[0].n;
  // Dish names used by the real menu but not by the starter menu.
  await db.exec(`insert into public.products (category_id, name_ar, price) values ('western', 'برجر بالجبنة', 25), ('western', 'برجر لحم', 25)`);
  await db.exec(`update public.products set price = 10 where price is null`);

  const demo = await readFile(new URL('../supabase/demo.sql', import.meta.url), 'utf8');
  await db.exec(demo);
  assert.equal(await count('staff_reservations'), 13);
  assert.ok(await count('staff_orders') >= 9);
  assert.equal(await count('contact_messages'), 5);
  const empty = await db.query('select reference from public.staff_orders where total is null or total <= 0');
  assert.equal(empty.rows.length, 0);
  await assert.rejects(db.exec(demo), /already there/);

  const cleanup = demo.split('\n').filter((line) => line.startsWith('--   delete')).map((line) => line.slice(2)).join('\n');
  await db.exec(cleanup);
  for (const table of ['staff_reservations', 'staff_orders', 'customers', 'contact_messages']) assert.equal(await count(table), 0, table);
});

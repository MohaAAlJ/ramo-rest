import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { addUser, asUser, createDatabase } from '../scripts/local-supabase.mjs';

let db;
const ids = {};
before(async () => {
  db = await createDatabase();
  for (const role of ['owner', 'admin', 'server', 'client']) ids[role] = await addUser(db, role, role);
});
const run = (who, sql, args = []) => asUser(db, who ? ids[who] : null, (tx) => tx.query(sql, args));
const product = (extra = {}) => JSON.stringify({ category_id: 'pizza', name_ar: 'مارغريتا', price: 30, images: ['/images/a.webp'], tags: ['بالفرن', 'جديد'], ...extra });
const inDays = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

test('visitors read the menu but no private data', async () => {
  const menu = await run(null, 'select * from public.menu_products');
  const count = (category) => menu.rows.filter((row) => row.category_id === category).length;
  assert.equal(count('drinks'), 15);
  assert.equal(count('western') + count('oriental'), 16);
  for (const dish of menu.rows) {
    assert.equal(dish.images.length, 1, dish.name_ar);
    if (!dish.images[0].startsWith('https://images.unsplash.com/photo-')) await access(new URL(`../public${dish.images[0]}`, import.meta.url));
  }
  for (const table of ['profiles', 'customers', 'orders', 'order_items', 'reservations', 'contact_messages', 'staff_orders', 'staff_reservations']) {
    await assert.rejects(run(null, `select * from public.${table}`), /permission denied/, table);
  }
  await assert.rejects(run(null, `insert into public.products (category_id, name_ar) values ('pizza', 'x')`), /permission denied/);
  await assert.rejects(run(null, 'select public.save_product($1)', [product()]), /permission denied/);
});

test('only owner and admin can change products', async () => {
  for (const who of ['client', 'server']) await assert.rejects(run(who, 'select public.save_product($1)', [product()]), /row-level security/, who);
  const id = (await run('admin', 'select public.save_product($1) as id', [product()])).rows[0].id;
  let row = (await run(null, 'select * from public.menu_products where id = $1', [id])).rows[0];
  assert.deepEqual(row.tags, ['بالفرن', 'جديد']);
  await run('owner', 'select public.save_product($1)', [product({ id, name_ar: 'مارغريتا كبيرة', tags: [], available: false })]);
  assert.equal((await run(null, 'select * from public.menu_products where id = $1', [id])).rows.length, 0, 'hidden from visitors');
  row = (await run('server', 'select * from public.menu_products where id = $1', [id])).rows[0];
  assert.equal(row.name_ar, 'مارغريتا كبيرة');
  assert.deepEqual(row.tags, []);
});

test('customers cannot read staff data and nobody can promote themselves', async () => {
  assert.equal((await run('client', 'select * from public.customers')).rows.length, 0);
  assert.equal((await run('client', 'select * from public.profiles')).rows.length, 1);
  await assert.rejects(run('admin', `update public.profiles set role = 'owner' where id = $1`, [ids.admin]), /permission denied/);
  await assert.rejects(run('admin', `select public.set_user_role($1, 'owner')`, [ids.admin]), /NOT_ALLOWED/);
  await assert.rejects(run('owner', `select public.set_user_role($1, 'client')`, [ids.owner]), /LAST_OWNER/);
  await run('owner', `select public.set_user_role($1, 'server')`, [ids.client]);
  await run('owner', `select public.set_user_role($1, 'client')`, [ids.client]);
});

test('reservations use the smallest free table and never double-book', async () => {
  const slots = (await run(null, 'select * from public.available_slots($1::date, 8)', [inDays(3)])).rows;
  assert.ok(slots.length > 10);
  const at = slots[4].slot;
  const book = (phone, party = 8, when = at) => run(null, 'select public.create_reservation($1, $2, $3, $4) as ref', ['زبون', phone, party, when]);
  assert.match((await book('0591111111')).rows[0].ref, /^[0-9A-F]{8}$/);
  await assert.rejects(book('0592222222'), /SLOT_UNAVAILABLE/, 'only one table seats 8');
  await book('0593333333', 2);
  const rows = (await run('server', 'select * from public.staff_reservations where party_size = 2')).rows;
  assert.equal(rows[0].table_label, 'طاولة 1');
  await assert.rejects(book('0594444444', 2, new Date(at.getTime() + 60000)), /SLOT_UNAVAILABLE/, 'times must be real slots');
  await assert.rejects(book('12', 2), /INVALID_PHONE/);
  await run('server', `update public.reservations set status = 'cancelled' where party_size = 8`);
  await book('0592222222');
  await assert.rejects(db.query(`update public.reservations set status = 'confirmed' where status = 'cancelled'`), /reservations_no_overlap/);
});

test('orders take names and prices from the database', async () => {
  await run('owner', `update public.products set price = 25 where id = 'western-02'`);
  const order = (items) => run(null, `select public.place_order('سامي', '0599999999', 'pickup', $1) as ref`, [JSON.stringify(items)]);
  const ref = (await order([{ product_id: 'western-02', quantity: 2, unit_price: 0 }, { product_id: 'western-01', quantity: 1 }])).rows[0].ref;
  const row = (await run('server', 'select * from public.staff_orders where reference = $1', [ref])).rows[0];
  assert.equal(Number(row.total), 50);
  assert.equal(row.has_unpriced_items, true);
  await assert.rejects(order([]), /EMPTY_ORDER/);
  await assert.rejects(order([{ product_id: 'nope', quantity: 1 }]), /ITEM_UNAVAILABLE/);
  await assert.rejects(order([{ product_id: 'western-02', quantity: -3 }]), /check constraint/);
  for (let i = 0; i < 4; i++) await order([{ product_id: 'western-01', quantity: 1 }]);
  await assert.rejects(order([{ product_id: 'western-01', quantity: 1 }]), /TOO_MANY_REQUESTS/);
});

test('contact messages are write-only for visitors', async () => {
  await run(null, `select public.submit_message('ليان', 'Layan@Example.com', 'مرحبا، عندي سؤال')`);
  await assert.rejects(run(null, `select public.submit_message('ليان', 'bad', 'مرحبا، عندي سؤال')`), /check constraint/);
  assert.equal((await run('server', 'select * from public.contact_messages')).rows[0].email, 'layan@example.com');
});

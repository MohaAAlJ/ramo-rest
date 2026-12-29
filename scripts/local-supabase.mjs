// A tiny local stand-in for Supabase, for development and tests only.
// It runs the REAL migrations and RLS policies in an embedded Postgres (PGlite), so no Docker is needed.
// Data lives in memory and resets on restart. Never deploy this file.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';

const root = new URL('../supabase/', import.meta.url);
export const DEV_PASSWORD = 'roma-local-only';
const DEV_USERS = ['owner', 'admin', 'server', 'client'];

export async function createDatabase({ beforeMigrations } = {}) {
  const db = await PGlite.create({ extensions: { btree_gist } });
  // The minimum of Supabase's own schemas that the migrations rely on.
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth; create schema storage; create schema extensions;
    create table auth.users (id uuid primary key, email text unique, created_at timestamptz default now());
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth, storage, extensions to anon, authenticated;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, unique (bucket_id, name));
    alter table storage.objects enable row level security;
    grant select, insert, update, delete on storage.objects to authenticated;
  `);
  // Start from the first release, like the real project did, so every run also tests the upgrade.
  await db.exec(await readFile(new URL('prototype/schema.sql', root), 'utf8'));
  await beforeMigrations?.(db);
  const files = (await readdir(new URL('migrations/', root))).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) await db.exec(await readFile(new URL(`migrations/${file}`, root), 'utf8'));
  await db.exec(await readFile(new URL('seed.sql', root), 'utf8'));
  return db;
}

export async function addUser(db, name, role) {
  const id = randomUUID();
  await db.query('insert into auth.users (id, email) values ($1, $2)', [id, `${name}@staff.roma.example`]);
  if (role) await db.query('update public.profiles set role = $1::public.app_role where id = $2', [role, id]);
  return id;
}

/** Run work exactly as an API caller would: as anon or authenticated, with RLS on. */
export function asUser(db, uid, work) {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.uid', $1, true)`, [uid ?? '']);
    await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`);
    return work(tx);
  });
}

const ident = (name) => {
  if (!/^[a-z_][a-z0-9_]*$/.test(name)) throw new Error(`Bad identifier: ${name}`);
  return `"${name}"`;
};

function buildWhere(params, values) {
  const parts = [];
  for (const [key, raw] of params) {
    if (['select', 'order', 'limit', 'offset', 'columns', 'on_conflict'].includes(key)) continue;
    const match = /^(eq|neq|gte|lte|gt|lt)\.(.*)$/s.exec(raw);
    if (!match) throw new Error(`Filter not supported locally: ${key}=${raw}`);
    values.push(match[2]);
    const op = { eq: '=', neq: '<>', gte: '>=', lte: '<=', gt: '>', lt: '<' }[match[1]];
    parts.push(`${ident(key)} ${op} $${values.length}`);
  }
  return parts.length ? ` where ${parts.join(' and ')}` : '';
}

const encode = (v) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v);
// PostgREST returns numerics as JSON numbers; let Postgres do the JSON encoding so types match.
const asJson = (sql) => `with r as (${sql}) select coalesce(json_agg(r), '[]'::json)::text as body from r`;

export async function startServer({ port = 54321 } = {}) {
  const db = await createDatabase();
  const users = new Map();
  for (const name of DEV_USERS) users.set(`${name}@staff.roma.example`, await addUser(db, name, name));
  const sessions = new Map();
  const uploads = new Map();

  const sessionFor = (email) => {
    const id = users.get(email);
    const exp = Math.floor(Date.now() / 1000) + 86400;
    const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const token = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: id, email, exp, role: 'authenticated', jti: randomUUID() })}.local`;
    sessions.set(token, id);
    const user = { id, email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
    return { access_token: token, token_type: 'bearer', expires_in: 86400, expires_at: exp, refresh_token: email, user };
  };

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const send = (status, body, headers = {}) => {
      res.writeHead(status, { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json', ...headers });
      res.end(body === undefined ? '' : Buffer.isBuffer(body) || typeof body === 'string' ? body : JSON.stringify(body));
    };
    try {
      if (req.method === 'OPTIONS') return send(204);
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const raw = Buffer.concat(chunks);
      const uid = sessions.get((req.headers.authorization ?? '').replace('Bearer ', '')) ?? null;
      const path = url.pathname;

      if (path === '/auth/v1/token') {
        const input = JSON.parse(raw.toString());
        const email = input.email ?? input.refresh_token;
        const valid = users.has(email) && (input.refresh_token || input.password === DEV_PASSWORD);
        return valid ? send(200, sessionFor(email)) : send(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      }
      if (path === '/auth/v1/logout') return send(204);
      if (path === '/auth/v1/user') {
        const email = [...users].find(([, id]) => id === uid)?.[0];
        return uid ? send(200, { id: uid, email, aud: 'authenticated' }) : send(401, { msg: 'Not signed in' });
      }

      const publicFile = /^\/storage\/v1\/object\/public\/(.+)$/.exec(path);
      if (publicFile) {
        const file = uploads.get(decodeURIComponent(publicFile[1]));
        return file ? send(200, file.data, { 'content-type': file.type }) : send(404, { message: 'Not found' });
      }
      const upload = /^\/storage\/v1\/object\/([^/]+)\/(.+)$/.exec(path);
      if (upload && req.method === 'POST') {
        const [, bucket, name] = upload;
        await asUser(db, uid, (tx) => tx.query('insert into storage.objects (bucket_id, name) values ($1, $2)', [bucket, name]));
        const type = req.headers['content-type'] ?? '';
        let file = { data: raw, type };
        if (type.startsWith('multipart/')) {
          const form = await new Response(raw, { headers: { 'content-type': type } }).formData();
          const blob = [...form.values()].find((v) => typeof v !== 'string');
          file = { data: Buffer.from(await blob.arrayBuffer()), type: blob.type };
        }
        uploads.set(`${bucket}/${name}`, file);
        return send(200, { Id: randomUUID(), Key: `${bucket}/${name}` });
      }

      const rpc = /^\/rest\/v1\/rpc\/(\w+)$/.exec(path);
      if (rpc) {
        const args = raw.length ? JSON.parse(raw.toString()) : {};
        const names = Object.keys(args);
        const call = `public.${ident(rpc[1])}(${names.map((n, i) => `${ident(n)} => $${i + 1}`).join(', ')})`;
        const body = await asUser(db, uid, async (tx) => {
          const meta = await tx.query('select proretset, prorettype::regtype::text as type from pg_proc where proname = $1', [rpc[1]]);
          const { proretset, type } = meta.rows[0] ?? {};
          const values = names.map((n) => encode(args[n]));
          if (proretset) return (await tx.query(asJson(`select * from ${call}`), values)).rows[0].body;
          const out = await tx.query(`select to_json(${type === 'void' ? 'null::text' : 'x'})::text as body from (select ${call} as x) s`, values);
          return out.rows[0].body ?? 'null';
        });
        return send(200, body);
      }

      const table = /^\/rest\/v1\/(\w+)$/.exec(path);
      if (!table) return send(404, { message: `Not implemented locally: ${path}` });
      const name = `public.${ident(table[1])}`;
      const values = [];
      let sql;
      if (req.method === 'GET') {
        const order = (url.searchParams.get('order') ?? '').split(',').filter(Boolean)
          .map((o) => o.split('.')).map(([c, dir]) => `${ident(c)} ${dir === 'desc' ? 'desc' : 'asc'}`).join(', ');
        sql = `select * from ${name}${buildWhere(url.searchParams, values)}${order ? ` order by ${order}` : ''}`;
        const limit = Number(url.searchParams.get('limit'));
        if (limit) sql += ` limit ${limit}`;
      } else {
        const wantsRows = (req.headers.prefer ?? '').includes('return=representation');
        const returning = wantsRows ? ' returning *' : ' returning 1 as ok';
        const input = raw.length ? JSON.parse(raw.toString()) : null;
        if (req.method === 'POST') {
          const rows = Array.isArray(input) ? input : [input];
          const cols = Object.keys(rows[0]);
          const tuples = rows.map((r) => `(${cols.map((c) => { values.push(encode(r[c])); return `$${values.length}`; }).join(', ')})`);
          sql = `insert into ${name} (${cols.map(ident).join(', ')}) values ${tuples.join(', ')}`;
          const conflict = url.searchParams.get('on_conflict');
          if ((req.headers.prefer ?? '').includes('merge-duplicates') && conflict) {
            sql += ` on conflict (${conflict.split(',').map(ident).join(', ')}) do update set ${cols.map((c) => `${ident(c)} = excluded.${ident(c)}`).join(', ')}`;
          }
        } else if (req.method === 'PATCH') {
          const sets = Object.keys(input).map((c) => { values.push(encode(input[c])); return `${ident(c)} = $${values.length}`; });
          sql = `update ${name} set ${sets.join(', ')}`;
          sql += buildWhere(url.searchParams, values);
        } else if (req.method === 'DELETE') {
          sql = `delete from ${name}`;
          sql += buildWhere(url.searchParams, values);
        }
        sql += returning;
      }
      const body = await asUser(db, uid, async (tx) => (await tx.query(asJson(sql), values)).rows[0].body);
      if ((req.headers.accept ?? '').includes('vnd.pgrst.object')) {
        const rows = JSON.parse(body);
        return rows.length === 1 ? send(200, rows[0]) : send(406, { code: 'PGRST116', message: 'Expected exactly one row', details: `${rows.length} rows` });
      }
      return send(200, body);
    } catch (error) {
      return send(error.code === '42501' ? 403 : 400, { code: error.code ?? 'LOCAL', message: error.message });
    }
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return { db, server };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await startServer();
  console.log('Local database ready on http://localhost:54321');
  console.log(`Sign in as ${DEV_USERS.join(', ')} with password: ${DEV_PASSWORD}`);
}

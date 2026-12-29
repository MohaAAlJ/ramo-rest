# ROMA Restaurant

Arabic (RTL) restaurant site: menu with category tabs, dish pages, cart and trial ordering, table booking, contact form, and a staff dashboard. React + TypeScript + Vite on Vercel, Supabase (Postgres) for data, login and photo uploads.

## Run it on your computer

Needs Node.js 20.19 or newer.

```powershell
npm install
npm run dev:local
```

Open http://localhost:5173. This starts the site with a throwaway local database that runs the real migrations and security rules. No Supabase account is needed, and data resets on restart. Local logins are printed in the terminal.

To use the real Supabase project instead, copy `.env.example` to `.env.local`, fill in both values, and run `npm run dev`.

## Checks

```powershell
npm run typecheck
npm test
npm run build
```

`npm test` checks the database rules: who can read or edit what, no double bookings, and order prices that come from the database. `npm run build` needs the two variables from `.env.example` and stops if they are missing, because a build without them has a dead login.

## Put it online

Update the database **before** merging a release that changes it: the site expects the new tables.

1. **Back up** the current data (Supabase dashboard, or `npx supabase db dump --data-only -f backups/before.sql`; `backups/` is git-ignored).
2. **Database:** `npx supabase login`, `npx supabase link --project-ref <ref>`, then `npx supabase db push --include-seed`.
   The first-release tables are not deleted. They move to a private `legacy` schema, and products, settings and staff roles are copied into the new tables. After checking everything, remove them with `drop schema legacy cascade;`.
3. **Keys:** Vercel needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The names created by the Vercel-Supabase integration also work. Never use a secret or `service_role` key; the build refuses them.
4. **Staff:** existing accounts keep their role. For new ones, see `scripts/create-staff.mjs`.
5. **Deploy:** merge to `main`. Vercel builds it automatically.

The live project was upgraded on 2026-12-29 through the Supabase SQL editor. Before the first `db push` to it, run `npx supabase migration repair --status applied 20261229000100 20261229000200` so these two are not run again.

**Sample data:** `supabase/demo.sql` adds invented bookings, orders and messages for presentations. The lines that remove them are at the top of the file; run those before opening for real customers.

If the Supabase key ever changes, update it in Vercel and redeploy: the key is baked in at build time.

## Roles

| Role | Can do |
|---|---|
| `owner` | Everything, including changing team roles |
| `admin` | Menu, categories, tables, settings, orders, bookings, messages |
| `server` | See the menu; handle orders, bookings and messages |
| `client` | Nothing in the dashboard (default for any new account) |

The database enforces these through Row Level Security. Hiding buttons in the dashboard is only for convenience.

## Database

`categories` → `products` → `product_images`, and `products` ↔ `tags` through `product_tags`. `customers` → `reservations` → `restaurant_tables`, and `customers` → `orders` → `order_items`. `site_settings`, `opening_hours`, `contact_messages` and `profiles` stand alone.

- A reservation holds a table for 90 minutes; a Postgres exclusion constraint makes double booking impossible.
- `order_items` keeps the dish name and price at the time of the order on purpose, so later menu edits don't change old orders.
- Visitors can't write to tables. They call `create_reservation`, `place_order` and `submit_message`, which validate everything.

## Content to confirm

Prices, address, phone and social links are empty until the owner provides them. Dish descriptions, opening hours, table layout, and the vision and mission texts are starting values to review in the dashboard.

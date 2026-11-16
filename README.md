# ROMA Restaurant — Bold Street Food

Arabic RTL, mobile-first restaurant menu built with **React + TypeScript + Vite**, local optimized product photos, and an **optional Supabase backend**. University demo; no traditional server, payment processing, or ordering backend.

## Start locally

Requires Node.js 20.19+ (or compatible supported Vite version).

```bash
npm install
npm run dev
```

Open the address printed by Vite (usually `http://localhost:5173`). For production testing:

```bash
npm run typecheck
npm run build
npm run preview
```

Without environment variables, the public menu loads from `src/data/products.json`. The staff login page explains that authentication is not configured; the admin dashboard cannot be accessed. Everything remains usable as a **local catalog demo**.

## Connect Supabase

1. Create a Supabase project.
2. Run `supabase/schema.sql` in Supabase SQL Editor and then `supabase/seed.sql`.
3. Copy `.env.example` to `.env.local`, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Supabase publishable/anon key only, never the service-role key).
4. Enable Email / Password in Supabase Auth, create a user, and verify their email if your project requires it.
5. Promote the account using SQL Editor, replacing UUID with the account ID: `UPDATE public.profiles SET role = 'owner' WHERE id = '...';`
6. Restart Vite. Go to `/login`, sign in, and use `/admin`.

The role model is `owner`, `admin`, `server`, `client`. Only owner/admin may edit products and the About/Location settings. Servers can view the staff catalog. Clients have no dashboard access. Supabase **Row Level Security** enforces these permissions in the database. New accounts default to `client` and cannot promote themselves.

**Important:** Product photographs remain in `public/images/`, referenced by relative URLs in Supabase (`/images/western/...`). If deployed later, include those assets with the app. The dashboard edits image *paths*, not uploads. Inserting new images still means placing files in `public/images/` locally. Prices are `null` until supplied; do not substitute invented prices.

## Pages

- `/` — branded landing page with category links.
- `/menu` — searchable menu with category filter and product detail modal.
- `/location` — restaurant address and safe Google Maps link once configured.
- `/about` — editable restaurant / owner story.
- `/login` — Supabase email/password login.
- `/admin` — RLS-protected staff admin dashboard.

## Data & content

- Product record: `id`, `name_ar`, `description_ar`, `price`, `category_id`, `image_url`, `available`, `sort_order`.
- Categories: `pizza`, `western`, `desserts`, `drinks`.
- 11 supplied western food photographs included in WebP format. **Photo-to-name mappings need confirmation** because the WhatsApp transfer did not preserve direct per-image associations.
- No real prices, restaurant street address, phone number, or owner biography supplied yet. Those are intentionally blank/pending.

## Engineering notes

Read `AGENTS.md` and `CLAUDE.md` before editing. Don't commit credentials, and don't rely on UI checks alone for authorization.

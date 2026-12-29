# Project guidance for coding agents

Arabic RTL React/TypeScript site for ROMA Restaurant, orange/cream "Bold Street Food" look. Read `README.md` for setup and `CLAUDE.md` for standards.

## Where things live
- `src/App.tsx`: routes only. `src/pages/`: one file per public page. `src/admin/`: staff dashboard, loaded lazily, with its own `admin.css`.
- `src/components/ui.tsx`: Modal, Field, toasts, loading and empty states. Reuse these.
- `src/lib/api.ts`: every database call and the Arabic error messages. `types.ts`: matches the database. `menu.ts`: the menu as visitors see it.
- `src/styles.css`: design tokens and shared classes. Use the tokens, not raw colours.
- `supabase/migrations/`: schema, security rules, functions. Never edit a migration that has been applied; add a new one. `seed.sql`: starter content, safe to re-run.
- `scripts/local-supabase.mjs`: local test database. It supports only the query features this app uses; extend it if you need more.
- `supabase/prototype/schema.sql`: the first release's tables, used only to test upgrading. Not a migration.

## Rules
- Permissions belong in RLS and database functions. Dashboard checks are only for display.
- New tables need RLS, policies **and** explicit grants.
- Prices are nullable; never invent one.
- Before finishing: `npm run typecheck`, `npm test`, and try the change with `npm run dev:local` at desktop and phone width.

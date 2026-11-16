# Project guidance for coding agents

## Goal
Maintain a small, comprehensible Arabic RTL React/TypeScript site for ROMA Restaurant with the retro orange/cream "Bold Street Food" design. Prioritize ease of local operation for a university project.

## Architecture
- `src/App.tsx`: routed pages and their local state. Extract a page/component when it becomes hard to reason about; don't duplicate global navigation.
- `src/components/Navbar.tsx`: single global navbar used on all pages.
- `src/components/ProductCard.tsx`, `ProductDialog.tsx`: reusable catalog presentation.
- `src/data/categories.ts`, `products.json`: fallback local catalog. Keep IDs stable.
- `src/lib/types.ts`: type contracts. `catalog.ts`: public data reads and fallback. `supabase.ts`: single configured client.
- `public/images/branding/`: brand art; `public/images/western/`: actual supplied menu images.
- `src/styles.css`: reusable responsive styles; preserve brand tokens and RTL.
- `supabase/schema.sql`: RLS schema; `seed.sql`: starter rows. Update together if model changes.

## Decisions / next tasks
- Await user verification of photos-to-dishes assignment and actual prices/descriptions.
- Await pizza, dessert, drink photos and respective product names.
- Await owner/about text, restaurant address, valid Google Maps URL.
- Await Supabase project URL and **public anon/publishable** key, configured in `.env.local`, never in git.
- Publish only to the user's *private* repository after GitHub access is confirmed.

## Quality gate
`npm run typecheck && npm run build`. Keep data/role rules secure in SQL, never trust frontend roles for authorization. All interactive controls must work.

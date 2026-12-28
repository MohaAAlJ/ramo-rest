# Data layer
`types.ts` has shared domain types; `supabase.ts` is the single optional connection; `catalog.ts` reads the catalog/settings and falls back to local JSON only when no client is configured. Never move service-role secrets into frontend code. Use SQL RLS for every write; don't assume a React role gate is security.

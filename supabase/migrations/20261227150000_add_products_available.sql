-- The admin product editor writes an "available" flag.
-- Add the column so Supabase upserts no longer fail with PGRST204/schema-cache errors.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS available boolean NOT NULL DEFAULT true;

COMMENT ON COLUMN public.products.available IS
  'Whether this product is currently available to customers.';

-- Ask PostgREST to refresh its schema cache after applying the migration.
NOTIFY pgrst, 'reload schema';

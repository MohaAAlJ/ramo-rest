-- The product editor also writes category_id. Keep it nullable so existing
-- products remain valid; UUID matches the usual Supabase category primary key.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS category_id uuid;

COMMENT ON COLUMN public.products.category_id IS
  'Optional category identifier assigned by the admin product editor.';

-- Reload PostgREST's schema cache so the new column is immediately discoverable.
NOTIFY pgrst, 'reload schema';

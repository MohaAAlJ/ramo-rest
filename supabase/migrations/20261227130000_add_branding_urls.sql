-- Ramo branding settings: the restaurant logo is shown in the page itself;
-- the favicon is the small icon shown beside the site name in browser tabs.
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS favicon_url text;

COMMENT ON COLUMN public.site_settings.logo_url IS
  'Public image URL for the restaurant logo displayed in the website header.';
COMMENT ON COLUMN public.site_settings.favicon_url IS
  'Public image URL for the browser tab favicon.';

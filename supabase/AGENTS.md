# Supabase migration notes
Run `schema.sql` then `seed.sql` in the project SQL Editor. Keep the role model `owner`, `admin`, `server`, `client` and enforce edits server-side with RLS. New signups get `client`; only trusted SQL promotes roles. Keep null prices null until confirmed. Do not add privileged credentials to Git.

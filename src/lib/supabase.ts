import { createClient } from '@supabase/supabase-js';

const url: string = import.meta.env.VITE_SUPABASE_URL ?? '';
const key: string = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '';

/** Production builds fail without these variables (see vite.config.ts); this only guards local dev. */
export const isConfigured = Boolean(url && key);
export const supabase = createClient(url || 'http://localhost', key || 'missing');

// Accounts made before usernames had a standard address. New ones come from scripts/create-staff.mjs.
const EXISTING_ACCOUNTS: Record<string, string> = { jaad: 'jaad@admin.com' };

/** Staff sign in with a username; Supabase Auth needs an email, so usernames map to a reserved, undeliverable domain. */
export const usernameToEmail = (value: string) => {
  const name = value.trim().toLowerCase();
  return name.includes('@') ? name : EXISTING_ACCOUNTS[name] ?? `${name}@staff.roma.example`;
};

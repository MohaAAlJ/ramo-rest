import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// The first name that has a value wins. The others are names used by the Vercel-Supabase integration and older setups.
// Only public values may be listed: whatever is chosen ends up in the browser bundle.
const sources = {
  VITE_SUPABASE_URL: ['VITE_SUPABASE_URL', 'SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL'],
  VITE_SUPABASE_PUBLISHABLE_KEY: [
    'VITE_SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    'VITE_SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  ],
};

/** True for sb_secret_ keys and legacy service_role tokens, which must never reach the browser. */
function isSecretKey(key: string) {
  if (key.startsWith('sb_secret_')) return true;
  const payload = key.split('.')[1];
  return Boolean(payload) && Buffer.from(payload, 'base64url').toString().includes('service_role');
}

export default defineConfig(({ command, mode }) => {
  const env: Record<string, string | undefined> = { ...loadEnv(mode, '.', ''), ...process.env };
  const values = Object.fromEntries(
    Object.entries(sources).map(([target, names]) => [target, names.map((name) => env[name]).find(Boolean) ?? '']),
  );

  if (isSecretKey(values.VITE_SUPABASE_PUBLISHABLE_KEY)) {
    throw new Error('A secret Supabase key is set where the publishable key belongs. Replace it, and rotate the secret key.');
  }
  // Vite inlines these at build time. Without them the site builds "successfully" with login
  // and the database silently removed, which is exactly how the first release broke. Fail loudly.
  const missing = Object.keys(values).filter((name) => !values[name]);
  if (command === 'build' && missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}. See README.md.`);

  return {
    plugins: [react()],
    define: Object.fromEntries(Object.entries(values).map(([name, value]) => [`import.meta.env.${name}`, JSON.stringify(value)])),
  };
});

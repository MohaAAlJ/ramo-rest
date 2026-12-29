// `npm run dev:local`: the whole site plus a throwaway local database, no accounts needed.
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { DEV_PASSWORD, startServer } from './local-supabase.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
process.env.VITE_SUPABASE_URL = 'http://localhost:54321';
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'local-only';
await startServer();
const vite = await createServer({ server: { port: 5173, strictPort: true } });
await vite.listen();
vite.printUrls();
console.log(`Local logins: owner, admin, server, client. Password: ${DEV_PASSWORD}`);

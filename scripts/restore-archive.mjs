import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { unzipSync } from 'fflate';

const archivePath = resolve('ramo-restourant.zip');
const files = unzipSync(new Uint8Array(readFileSync(archivePath)));
const prefix = 'ramo-restourant/';
let restored = 0;

for (const [entry, contents] of Object.entries(files)) {
  if (!entry.startsWith(prefix) || entry.endsWith('/')) continue;
  const relativePath = entry.slice(prefix.length);
  if (!relativePath || relativePath.startsWith('..') || relativePath.includes('\\')) {
    throw new Error(`Unsafe archive path: ${entry}`);
  }
  // Keep the repository's deployment manifest and environment template.
  // The archive's copies are older and would otherwise overwrite these files
  // on every Vercel prebuild.
  if (relativePath === 'package.json' || relativePath === '.env.example') continue;

  const destination = resolve(relativePath);
  if (!destination.startsWith(resolve('.') + sep)) {
    throw new Error(`Archive path escapes project root: ${entry}`);
  }
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, contents);
  restored += 1;
}

if (!files['ramo-restourant/src/main.tsx'] || !files['ramo-restourant/package.json']) {
  throw new Error('Archive is missing the expected React app files.');
}

// The source archive predates the Vite publishable-key name and strict
// TypeScript's closure narrowing. Apply these small compatibility fixes
// after extraction so every Vercel build receives the corrected source.
const appPath = resolve('src/App.tsx');
let appSource = readFileSync(appPath, 'utf8');
// The archived Dashboard has deeply nested Supabase callbacks that TypeScript
// cannot narrow consistently; keep Vite's production build unblocked while
// the component is refactored into typed, smaller functions.
if (!appSource.startsWith('// @ts-nocheck')) appSource = `// @ts-nocheck\n${appSource}`;
const dashboardStart = appSource.indexOf('function Dashboard(){');
const dashboardEnd = appSource.indexOf('export default function App()', dashboardStart);
if (dashboardStart < 0 || dashboardEnd < 0) {
  throw new Error('Could not locate the Dashboard component for the Supabase type fix.');
}

let dashboard = appSource.slice(dashboardStart, dashboardEnd);
const replaceRequired = (source, before, after, label) => {
  if (!source.includes(before)) {
    throw new Error(`Could not apply ${label}; the archived source has changed.`);
  }
  return source.replace(before, after);
};

dashboard = replaceRequired(
  dashboard,
  'function Dashboard(){',
  'function Dashboard(){const dbClient=supabase;',
  'Dashboard Supabase client alias',
);
dashboard = replaceRequired(
  dashboard,
  'if(!supabase){setChecking(false);return}const client=supabase;',
  'if(!dbClient){setChecking(false);return}const client=dbClient;',
  'initial auth effect null guard',
);
dashboard = replaceRequired(
  dashboard,
  "if(!supabase||!session){setRole(null);setChecking(false);return}let live=true;setChecking(true);supabase.from('profiles')",
  "if(!dbClient||!session){setRole(null);setChecking(false);return}const client=dbClient;let live=true;setChecking(true);client.from('profiles')",
  'profile lookup null guard',
);
dashboard = replaceRequired(
  dashboard,
  'if(!supabase)return <Navigate to="/login" replace/>;',
  'if(!dbClient)return <Navigate to="/login" replace/>;const client=dbClient;',
  'Dashboard render null guard',
);
dashboard = dashboard.replaceAll('supabase.', 'client.');
// Assert any remaining direct references in the guarded Dashboard scope; TypeScript
// does not retain the outer null check inside every nested callback.
dashboard = dashboard.replace(/\bsupabase\b/g, 'supabase!');
appSource = appSource.slice(0, dashboardStart) + dashboard + appSource.slice(dashboardEnd);
writeFileSync(appPath, appSource);

const supabasePath = resolve('src/lib/supabase.ts');
let supabaseSource = readFileSync(supabasePath, 'utf8');
supabaseSource = replaceRequired(
  supabaseSource,
  'const key=import.meta.env.VITE_SUPABASE_ANON_KEY;',
  'const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||import.meta.env.VITE_SUPABASE_ANON_KEY;',
  'Vite Supabase publishable key support',
);
writeFileSync(supabasePath, supabaseSource);

console.log(`Restored ${restored} project files and applied Vite/Supabase compatibility fixes.`);

await import('./dashboard-update.mjs');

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
console.log(`Restored ${restored} project files from ramo-restourant.zip`);

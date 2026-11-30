// Rewrites the PRECACHE list in sw.js from the files on disk.
// Run with `npm run precache` after adding a word list or any app file.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('..', import.meta.url));
const walk = (dir) => readdirSync(join(root, dir)).sort().flatMap((f) => {
  const rel = `${dir}/${f}`;
  return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
});

const files = [
  './',
  'index.html',
  'manifest.webmanifest',
  ...walk('js'),
  ...walk('css'),
  ...walk('fonts'),
  ...walk('words'),
  ...walk('icons').filter((f) => f.endsWith('.png')),
].map((f) => (f === './' ? f : `./${f}`));

const swPath = join(root, 'sw.js');
const sw = readFileSync(swPath, 'utf8');
const list = files.map((f) => `  '${f}',`).join('\n');
// A hash of every cached file: any change makes sw.js differ, so phones get the update.
const hash = createHash('sha256');
for (const f of files) if (f !== './') hash.update(readFileSync(join(root, f.slice(2))));
const build = hash.digest('hex').slice(0, 12);
writeFileSync(swPath, sw
  .replace(/const PRECACHE = \[[\s\S]*?\];/, `const PRECACHE = [\n${list}\n];`)
  .replace(/const BUILD = '[0-9a-f]*';/, `const BUILD = '${build}';`));
console.log(`sw.js: ${files.length} files precached, build ${build}`);

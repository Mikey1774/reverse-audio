import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const list = [...sw.match(/PRECACHE\s*=\s*\[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1].replace(/^\.\//, ''));

function walk(dir) {
  return readdirSync(join(root, dir)).flatMap((f) => {
    const rel = `${dir}/${f}`;
    return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
  });
}

test('every app file is precached for offline play', () => {
  const required = [
    'index.html', 'manifest.webmanifest',
    ...walk('js'), ...walk('css'), ...walk('fonts'), ...walk('words'),
    ...walk('icons').filter((f) => f.endsWith('.png')),
  ];
  const missing = required.filter((f) => !list.includes(f));
  assert.deepEqual(missing, []);
});

test('every precached file exists', () => {
  const absent = list.filter((f) => f !== '' && !existsSync(join(root, f)));
  assert.deepEqual(absent, []);
});

test('service worker version matches the app version', () => {
  const app = readFileSync(join(root, 'js/version.js'), 'utf8').match(/VERSION = "([^"]+)"/)[1];
  const worker = sw.match(/VERSION = ['"]([^'"]+)['"]/)[1];
  assert.equal(worker, app);
});

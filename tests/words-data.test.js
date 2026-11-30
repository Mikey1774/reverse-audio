import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkWord } from '../scripts/backwards-friendly.mjs';

const dir = fileURLToPath(new URL('../words/', import.meta.url));
const index = JSON.parse(readFileSync(`${dir}index.json`, 'utf8'));

for (const cat of index) {
  test(`word list "${cat.id}" is valid`, () => {
    assert.ok(['everyday', 'fun'].includes(cat.group), 'group');
    const path = `${dir}${cat.id}.json`;
    assert.ok(existsSync(path), `${cat.id}.json exists`);
    const file = JSON.parse(readFileSync(path, 'utf8'));
    assert.equal(file.id, cat.id);
    assert.ok(file.words.length >= 60 && file.words.length <= 200, `60-200 words (has ${file.words.length})`);
    const seen = new Set();
    for (const w of file.words) {
      assert.equal(typeof w.text, 'string');
      assert.equal(w.text, w.text.trim(), `no outer spaces: "${w.text}"`);
      const words = w.text.split(/\s+/).length;
      assert.ok(words >= 1 && words <= 2, `1-2 words: "${w.text}"`);
      const check = checkWord(w.text);
      assert.ok(check.ok, `hard to say backwards: "${w.text}" (${check.problems.join(', ')})`);
      assert.ok(w.text.length <= 24, `max 24 chars: "${w.text}"`);
      const key = w.text.toLowerCase();
      assert.ok(!seen.has(key), `duplicate: "${w.text}"`);
      seen.add(key);
      if ('emoji' in w) assert.ok(typeof w.emoji === 'string' && w.emoji.length > 0 && w.emoji.length <= 8, `emoji: "${w.text}"`);
    }
  });
}

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reverseSamples, trimSilence, isUsableRecording } from '../js/audio/samples.js';

const SR = 48000;
const fill = (n, v) => new Float32Array(n).fill(v);
const concat = (...parts) => {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};

test('reverseSamples flips order without touching the input', () => {
  const input = Float32Array.from([1, 2, 3]);
  assert.deepEqual(Array.from(reverseSamples(input)), [3, 2, 1]);
  assert.deepEqual(Array.from(input), [1, 2, 3]);
});

test('reversing twice gives back the original', () => {
  const x = Float32Array.from({ length: SR }, (_, i) => Math.sin(i / 10));
  assert.deepEqual(reverseSamples(reverseSamples(x)), x);
});

test('trimSilence removes silence and keeps 0.05 s padding each side', () => {
  const s = concat(fill(4800, 0), fill(4800, 0.5), fill(4800, 0));
  assert.equal(trimSilence(s, SR).length, 4800 + 2 * 2400);
});

test('trimSilence of pure silence is empty', () => {
  assert.equal(trimSilence(fill(SR, 0), SR).length, 0);
});

test('isUsableRecording needs at least 0.15 s of sound', () => {
  assert.equal(isUsableRecording(fill(SR * 0.1, 0.5), SR), false);
  assert.equal(isUsableRecording(fill(SR * 0.2, 0.5), SR), true);
});

test('a short blip inside silence is not a usable recording', () => {
  const s = concat(fill(SR * 0.2, 0), fill(SR * 0.05, 0.3), fill(SR * 0.25, 0));
  assert.equal(isUsableRecording(s, SR), false);
});

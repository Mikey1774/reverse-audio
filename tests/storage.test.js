import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../js/storage.js';

function fakeStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    _m: m,
  };
}

test('used words round-trip as a Set', () => {
  const s = createStore(fakeStorage());
  assert.equal(s.getUsed().size, 0);
  s.saveUsed(new Set(['food:Sausage']));
  assert.deepEqual([...s.getUsed()], ['food:Sausage']);
});

test('last players round-trip', () => {
  const s = createStore(fakeStorage());
  assert.equal(s.getLastPlayers(), null);
  s.saveLastPlayers({ players: ['Alex', 'Dave'], fullTimeGuesser: 'Nan' });
  assert.deepEqual(s.getLastPlayers(), { players: ['Alex', 'Dave'], fullTimeGuesser: 'Nan' });
});

test('game round-trips and saveGame(null) removes it', () => {
  const fs = fakeStorage();
  const s = createStore(fs);
  s.saveGame({ v: 1, phase: 'turn-start' });
  assert.deepEqual(s.getGame(), { v: 1, phase: 'turn-start' });
  s.saveGame(null);
  assert.equal(s.getGame(), null);
  assert.equal(fs._m.has('ra.game'), false);
});

test('corrupt JSON is treated as absent', () => {
  const fs = fakeStorage();
  fs.setItem('ra.game', '{nope');
  fs.setItem('ra.used', 'garbage');
  const s = createStore(fs);
  assert.equal(s.getGame(), null);
  assert.equal(s.getUsed().size, 0);
});

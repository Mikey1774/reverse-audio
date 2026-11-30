import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickGuesser } from '../js/game/rotation.js';

test('picks the next player after the current one when counts are equal', () => {
  assert.equal(pickGuesser(['A', 'B', 'C'], 'A', {}), 'B');
});
test('prefers whoever has guessed least', () => {
  assert.equal(pickGuesser(['A', 'B', 'C'], 'B', { B: 1 }), 'C');
  assert.equal(pickGuesser(['A', 'B', 'C'], 'C', { B: 1, C: 1 }), 'A');
});
test('never picks the current player', () => {
  assert.equal(pickGuesser(['A', 'B'], 'A', { B: 5 }), 'B');
});

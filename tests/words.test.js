import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickWord, markUsed } from '../js/game/words.js';

const cat = (id, texts) => ({ id, name: id, emoji: '', group: 'everyday', words: texts.map((text) => ({ text })) });
const lists = { food: cat('food', ['Sausage', 'Chips', 'Cake']), animals: cat('animals', ['Dog', 'Cat']) };
const seq = (...vals) => { let i = 0; return () => vals[i++ % vals.length]; };

test('pickWord only returns words from the chosen categories', () => {
  for (let i = 0; i < 20; i++) {
    const w = pickWord(['animals'], lists, new Set(), Math.random);
    assert.equal(w.category, 'animals');
    assert.ok(['Dog', 'Cat'].includes(w.text));
  }
});

test('pickWord returns the only unused word', () => {
  const used = new Set(['food:Sausage', 'food:Chips']);
  assert.deepEqual(pickWord(['food'], lists, used, seq(0.99)), { text: 'Cake', category: 'food' });
});

test('pickWord does not mark the word as used', () => {
  const used = new Set();
  pickWord(['food'], lists, used, seq(0));
  assert.equal(used.size, 0);
});

test('when a category is used up it starts over, leaving other categories alone', () => {
  const used = new Set(['food:Sausage', 'food:Chips', 'food:Cake', 'animals:Dog']);
  const w = pickWord(['food'], lists, used, seq(0));
  assert.equal(w.category, 'food');
  assert.ok(![...used].some((k) => k.startsWith('food:')));
  assert.ok(used.has('animals:Dog'));
});

test('pickWord keeps the emoji when there is one', () => {
  const l = { x: { id: 'x', words: [{ text: 'Hot dog', emoji: '🌭' }] } };
  assert.deepEqual(pickWord(['x'], l, new Set(), seq(0)), { text: 'Hot dog', emoji: '🌭', category: 'x' });
});

test('markUsed records category:text', () => {
  const used = new Set();
  markUsed(used, { text: 'Sausage', category: 'food' });
  assert.ok(used.has('food:Sausage'));
});

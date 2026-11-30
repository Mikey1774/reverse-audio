import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkWord, syllables, hardSounds } from '../scripts/backwards-friendly.mjs';

test('counts syllables roughly the way people say them', () => {
  assert.equal(syllables('cheese'), 1);
  assert.equal(syllables('lemon'), 2);
  assert.equal(syllables('banana'), 3);
  assert.equal(syllables('moose'), 1);
  assert.equal(syllables('snail'), 1);
  assert.equal(syllables('honey'), 2);
});

test('finds the hard popping sounds (p t k b d g ch j) from spelling', () => {
  assert.deepEqual(hardSounds('banana').map((h) => h.sound), ['b']);
  assert.deepEqual(hardSounds('cheese').map((h) => h.sound), ['ch']);
  assert.deepEqual(hardSounds('mice').map((h) => h.sound), [], 'soft c is an s sound');
  assert.deepEqual(hardSounds('phone').map((h) => h.sound), [], 'ph is an f sound');
  assert.deepEqual(hardSounds('shell').map((h) => h.sound), []);
  assert.deepEqual(hardSounds('duck').map((h) => h.sound), ['d', 'k'], 'ck is one k');
  assert.deepEqual(hardSounds('sausage').map((h) => h.sound), [], 'ge at the end is soft');
});

test('backwards-friendly words pass', () => {
  for (const w of ['Banana', 'Lemon', 'Melon', 'Cheese', 'Lion', 'Llama', 'Walrus', 'Zebra',
    'Snail', 'Moose', 'Sofa', 'Mirror', 'Shower', 'Window', 'Elmo', 'Moana', 'Mario', 'Shrek', 'Sausage']) {
    assert.ok(checkWord(w).ok, `${w}: ${checkWord(w).problems.join(', ')}`);
  }
});

test('words full of popping sounds or too long are rejected', () => {
  for (const w of ['Hot chocolate', 'Toothpaste', 'Cupcake', 'Ticket', 'Pickpocket', 'Bucket',
    'Big Ben', 'Tablet', 'Star Wars', 'Spaghetti', 'Pancake', 'Carrot', 'Chocolate', 'Caterpillar']) {
    assert.equal(checkWord(w).ok, false, `${w} should be rejected`);
  }
});

test('more than two words is rejected', () => {
  assert.equal(checkWord('Fish and chips').ok, false);
});

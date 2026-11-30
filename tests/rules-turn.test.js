import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, reduce, currentPlayer, guesserLabel, watchers } from '../js/game/rules.js';
import { makeCtx, settings, run, playTurn } from './helpers.js';

test('new game starts at turn-start with player 1, guesser 2 and a word', () => {
  const s = createGame(settings(), makeCtx());
  assert.equal(s.phase, 'turn-start');
  assert.equal(s.turn.playerId, 'p1');
  assert.equal(s.turn.guesserId, 'p2');
  assert.equal(s.turn.word.text, 'Word1');
  assert.equal(currentPlayer(s).name, 'A');
  assert.equal(guesserLabel(s), 'B');
});

test('with a full-time guesser, guesserId is null and the label is their name', () => {
  const s = createGame(settings({ fullTimeGuesser: 'Nan' }), makeCtx());
  assert.equal(s.turn.guesserId, null);
  assert.equal(guesserLabel(s), 'Nan');
});

test('own-word mode needs the word typed before lockWord', () => {
  const ctx = makeCtx();
  let s = createGame(settings({ wordMode: 'own' }), ctx);
  assert.equal(s.turn.word, null);
  s = run(reduce, s, ctx, 'ready');
  assert.equal(reduce(s, { type: 'lockWord' }, ctx), s);
  assert.equal(reduce(s, { type: 'setOwnWord', text: '   ' }, ctx), s);
  s = run(reduce, s, ctx, { type: 'setOwnWord', text: '  Back to the Future ' }, 'lockWord');
  assert.equal(s.turn.word.text, 'Back to the Future');
  assert.equal(s.phase, 'copy-it');
});

test('a correct guess gives the player one point and nobody else', () => {
  const ctx = makeCtx();
  const s = playTurn(reduce, createGame(settings(), ctx), ctx, true);
  assert.deepEqual(s.players.map((p) => p.score), [1, 0, 0]);
  assert.equal(s.phase, 'reveal');
});

test('changing the answer never double counts', () => {
  const ctx = makeCtx();
  let s = playTurn(reduce, createGame(settings(), ctx), ctx, true);
  s = reduce(s, { type: 'score', correct: false }, ctx);
  assert.equal(s.players[0].score, 0);
  s = reduce(s, { type: 'score', correct: true }, ctx);
  s = reduce(s, { type: 'score', correct: true }, ctx);
  assert.equal(s.players[0].score, 1);
});

test('copy rules: one retry, no locking while a retry is pending', () => {
  const ctx = makeCtx();
  let s = run(reduce, createGame(settings(), ctx), ctx, 'ready', 'lockWord');
  assert.equal(reduce(s, { type: 'lockCopy' }, ctx), s, 'cannot lock before any copy');
  s = run(reduce, s, ctx, 'copyRecorded');
  assert.equal(reduce(s, { type: 'copyRecorded' }, ctx), s, 'mic is off after try 1');
  s = run(reduce, s, ctx, 'tryAgain');
  assert.equal(reduce(s, { type: 'lockCopy' }, ctx), s, 'cannot lock while awaiting the retry');
  s = run(reduce, s, ctx, 'copyRecorded');
  assert.equal(s.turn.copy.tries, 2);
  assert.equal(reduce(s, { type: 'tryAgain' }, ctx), s, 'only one retry');
  assert.equal(reduce(s, { type: 'copyRecorded' }, ctx), s, 'no more copies');
  s = run(reduce, s, ctx, 'lockCopy');
  assert.equal(s.phase, 'guess');
});

test('the guesser gets at most 3 plays', () => {
  const ctx = makeCtx();
  let s = run(reduce, createGame(settings(), ctx), ctx, 'ready', 'lockWord', 'copyRecorded', 'lockCopy');
  s = run(reduce, s, ctx, 'guessPlayed', 'guessPlayed', 'guessPlayed', 'guessPlayed');
  assert.equal(s.turn.plays, 3);
});

test('back: say-word to turn-start, copy-it to say-word only before a copy', () => {
  const ctx = makeCtx();
  let s = run(reduce, createGame(settings(), ctx), ctx, 'ready');
  assert.equal(reduce(s, { type: 'back' }, ctx).phase, 'turn-start');
  s = run(reduce, s, ctx, 'lockWord');
  assert.equal(reduce(s, { type: 'back' }, ctx).phase, 'say-word');
  s = run(reduce, s, ctx, 'copyRecorded');
  assert.equal(reduce(s, { type: 'back' }, ctx), s);
  s = run(reduce, s, ctx, 'lockCopy');
  assert.equal(reduce(s, { type: 'back' }, ctx), s);
});

test('watchers are the active players neither playing nor guessing', () => {
  const s = createGame(settings({ players: ['A', 'B', 'C', 'D'] }), makeCtx());
  assert.deepEqual(watchers(s).map((p) => p.name), ['C', 'D']);
});

test('reduce does not mutate the previous state', () => {
  const ctx = makeCtx();
  const s = createGame(settings(), ctx);
  const copy = JSON.parse(JSON.stringify(s));
  playTurn(reduce, s, ctx, true);
  assert.deepEqual(s, copy);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, reduce, turnLabel, currentPlayer, canEditPlayers } from '../js/game/rules.js';
import { makeCtx, settings, run, playTurn } from './helpers.js';

const next = (s, ctx, correct) => reduce(playTurn(reduce, s, ctx, correct), { type: 'nextTurn' }, ctx);

test('3 players x 2 rounds ends after 6 turns with the right winner', () => {
  const ctx = makeCtx();
  let s = createGame(settings(), ctx);
  const results = [true, true, false, true, false, false]; // A 2, B 1, C 0
  results.forEach((r, i) => {
    if (i === 3) assert.deepEqual(turnLabel(s), { round: 2, rounds: 2, turn: 1, turns: 3 });
    s = next(s, ctx, r);
  });
  assert.equal(s.phase, 'end');
  assert.deepEqual(s.winners, ['p1']);
});

test('nextTurn needs a result first', () => {
  const ctx = makeCtx();
  const s = run(reduce, createGame(settings(), ctx), ctx, 'ready', 'lockWord', 'copyRecorded', 'lockCopy', 'reveal');
  assert.equal(reduce(s, { type: 'nextTurn' }, ctx), s);
});

test('the guesser rotates fairly and new turns get new words', () => {
  const ctx = makeCtx();
  let s = createGame(settings(), ctx);
  const seen = [];
  for (let i = 0; i < 3; i++) {
    seen.push([s.turn.playerId, s.turn.guesserId, s.turn.word.text]);
    s = next(s, ctx, false);
  }
  assert.deepEqual(seen, [['p1', 'p2', 'Word1'], ['p2', 'p3', 'Word2'], ['p3', 'p1', 'Word3']]);
});

function tiedGame(results) {
  const ctx = makeCtx();
  let s = createGame(settings({ players: results.map((_, i) => 'ABCD'[i]), rounds: 1 }), ctx);
  for (const r of results) s = next(s, ctx, r);
  return { s, ctx };
}

test('a tie for first starts sudden death between the tied players', () => {
  const { s } = tiedGame([true, true, false]);
  assert.deepEqual(s.suddenDeath.contenders, ['p1', 'p2']);
  assert.equal(s.phase, 'turn-start');
  assert.equal(s.turn.playerId, 'p1');
  assert.deepEqual(turnLabel(s), { suddenDeath: true });
});

test('sudden death: scorer beats misser, and scores are not changed', () => {
  let { s, ctx } = tiedGame([true, true, false]);
  s = next(s, ctx, true);
  assert.equal(s.turn.playerId, 'p2');
  s = next(s, ctx, false);
  assert.equal(s.phase, 'end');
  assert.deepEqual(s.winners, ['p1']);
  assert.deepEqual(s.players.map((p) => p.score), [1, 1, 0]);
});

test('sudden death: both score means another pass with both', () => {
  let { s, ctx } = tiedGame([true, true, false]);
  s = next(next(s, ctx, true), ctx, true);
  assert.equal(s.phase, 'turn-start');
  assert.deepEqual(s.suddenDeath.contenders, ['p1', 'p2']);
  assert.equal(s.turn.playerId, 'p1');
});

test('sudden death: in a 3-way tie, the ones who score go through', () => {
  let { s, ctx } = tiedGame([true, true, true, false]);
  s = next(next(next(s, ctx, true), ctx, true), ctx, false);
  assert.deepEqual(s.suddenDeath.contenders, ['p1', 'p2']);
});

test('a tie where only one tied player is still active gives joint winners', () => {
  const ctx = makeCtx();
  let s = createGame(settings({ rounds: 1 }), ctx);
  s = next(s, ctx, true); // A 1
  s = next(s, ctx, true); // B 1
  s = reduce(s, { type: 'editPlayers', add: [], remove: ['p1'] }, ctx);
  s = next(s, ctx, false); // C 0
  assert.equal(s.phase, 'end');
  assert.deepEqual(s.winners, ['p1', 'p2']);
});

test('removing the current player at turn-start moves on to the next player', () => {
  const ctx = makeCtx();
  let s = next(createGame(settings(), ctx), ctx, false); // B's turn
  s = reduce(s, { type: 'editPlayers', add: [], remove: ['p2'] }, ctx);
  assert.equal(currentPlayer(s).name, 'C');
  assert.equal(s.phase, 'turn-start');
  assert.equal(s.players[1].active, false);
});

test('removing the current guesser picks a new guesser', () => {
  const ctx = makeCtx();
  let s = createGame(settings({ players: ['A', 'B', 'C', 'D'] }), ctx);
  assert.equal(s.turn.guesserId, 'p2');
  s = reduce(s, { type: 'editPlayers', add: [], remove: ['p2'] }, ctx);
  assert.equal(s.turn.playerId, 'p1');
  assert.ok(['p3', 'p4'].includes(s.turn.guesserId));
});

test('cannot drop below the minimum number of players', () => {
  const ctx = makeCtx();
  const s = createGame(settings({ players: ['A', 'B'] }), ctx);
  assert.deepEqual(canEditPlayers(s, [], ['p2']), { ok: false, reason: 'min-players' });
  assert.equal(reduce(s, { type: 'editPlayers', add: [], remove: ['p2'] }, ctx), s);
  const g = createGame(settings({ players: ['A', 'B'], fullTimeGuesser: 'Nan' }), ctx);
  assert.deepEqual(canEditPlayers(g, [], ['p2']), { ok: true });
});

test('a player added mid-round gets a turn later in the same round', () => {
  const ctx = makeCtx();
  let s = createGame(settings({ rounds: 1 }), ctx);
  s = reduce(s, { type: 'editPlayers', add: ['D'], remove: [] }, ctx);
  assert.equal(s.players[3].name, 'D');
  assert.equal(s.players[3].score, 0);
  for (let i = 0; i < 3; i++) s = next(s, ctx, false);
  assert.equal(currentPlayer(s).name, 'D');
  assert.deepEqual(turnLabel(s), { round: 1, rounds: 1, turn: 4, turns: 4 });
});

test('editing at turn-start keeps the word if the player is unchanged', () => {
  const ctx = makeCtx();
  let s = createGame(settings(), ctx);
  s = reduce(s, { type: 'editPlayers', add: ['D'], remove: [] }, ctx);
  assert.equal(s.turn.word.text, 'Word1');
});

test('adding a player mid-turn leaves the turn alone', () => {
  const ctx = makeCtx();
  let s = run(reduce, createGame(settings(), ctx), ctx, 'ready', 'lockWord', 'copyRecorded');
  const turn = s.turn;
  s = reduce(s, { type: 'editPlayers', add: ['D'], remove: [] }, ctx);
  assert.equal(s.phase, 'copy-it');
  assert.deepEqual(s.turn, turn);
  assert.equal(s.players[3].name, 'D');
});

test('editing players on the score screen does not give the player another turn', () => {
  const ctx = makeCtx();
  let s = playTurn(reduce, createGame(settings(), ctx), ctx, true); // A scores, reveal
  s = reduce(s, { type: 'editPlayers', add: ['D'], remove: [] }, ctx);
  assert.equal(s.phase, 'reveal');
  s = reduce(s, { type: 'nextTurn' }, ctx);
  assert.equal(currentPlayer(s).name, 'B');
  assert.equal(s.players[0].score, 1);
});

test('removing the guesser mid-turn restarts the turn with a new guesser', () => {
  const ctx = makeCtx();
  let s = run(reduce, createGame(settings({ players: ['A', 'B', 'C', 'D'] }), ctx), ctx, 'ready', 'lockWord');
  s = reduce(s, { type: 'editPlayers', add: [], remove: ['p2'] }, ctx);
  assert.equal(s.phase, 'turn-start');
  assert.equal(s.turn.playerId, 'p1');
  assert.notEqual(s.turn.guesserId, 'p2');
});

test('removing every sudden-death contender ends with the top active players as winners', () => {
  const ctx = makeCtx();
  let s = createGame(settings({ players: ['A', 'B', 'C', 'D'], rounds: 1 }), ctx);
  for (const r of [true, true, false, false]) s = next(s, ctx, r);
  assert.deepEqual(s.suddenDeath.contenders, ['p1', 'p2']);
  s = reduce(s, { type: 'editPlayers', add: [], remove: ['p1', 'p2'] }, ctx);
  assert.equal(s.phase, 'end');
  assert.deepEqual(s.winners, ['p3', 'p4']);
});

test('resume mid-turn restarts the turn with a new word and keeps scores', () => {
  const ctx = makeCtx();
  let s = next(createGame(settings(), ctx), ctx, true);
  s = run(reduce, s, ctx, 'ready', 'lockWord', 'copyRecorded');
  const oldWord = s.turn.word.text;
  s = reduce(JSON.parse(JSON.stringify(s)), { type: 'resume' }, ctx);
  assert.equal(s.phase, 'turn-start');
  assert.notEqual(s.turn.word.text, oldWord);
  assert.equal(s.turn.copy.tries, 0);
  assert.equal(s.players[0].score, 1);
});

test('resume at turn-start or reveal changes nothing', () => {
  const ctx = makeCtx();
  const s = createGame(settings(), ctx);
  assert.equal(reduce(s, { type: 'resume' }, ctx), s);
});

test('skipTurn keeps the player and gives a new word', () => {
  const ctx = makeCtx();
  let s = run(reduce, createGame(settings(), ctx), ctx, 'ready', 'lockWord');
  s = reduce(s, { type: 'skipTurn' }, ctx);
  assert.equal(s.phase, 'turn-start');
  assert.equal(s.turn.playerId, 'p1');
  assert.equal(s.turn.word.text, 'Word2');
});

test('adjustScore never goes below zero', () => {
  const ctx = makeCtx();
  let s = createGame(settings(), ctx);
  s = reduce(s, { type: 'adjustScore', playerId: 'p2', delta: 2 }, ctx);
  s = reduce(s, { type: 'adjustScore', playerId: 'p2', delta: -5 }, ctx);
  assert.equal(s.players[1].score, 0);
});

test('endGame finishes straight away', () => {
  const ctx = makeCtx();
  let s = next(createGame(settings(), ctx), ctx, true);
  s = reduce(s, { type: 'endGame' }, ctx);
  assert.equal(s.phase, 'end');
  assert.deepEqual(s.winners, ['p1']);
});

test('state survives a JSON round-trip and play continues', () => {
  const ctx = makeCtx();
  let s = JSON.parse(JSON.stringify(createGame(settings(), ctx)));
  s = next(s, ctx, true);
  assert.equal(s.turn.playerId, 'p2');
});

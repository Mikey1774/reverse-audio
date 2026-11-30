import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playersProblem, toSettings } from '../js/game/setup.js';

const d = (over) => ({ players: ['Mike', 'Dave'], guesserOn: false, guesserName: '', wordMode: 'pick', categories: ['food'], rounds: 3, ...over });

test('two named players and no full-time guesser is fine', () => {
  assert.equal(playersProblem(d()), null);
});
test('one player needs a full-time guesser', () => {
  assert.equal(playersProblem(d({ players: ['Mike'] })), 'Add at least 2 players');
  assert.equal(playersProblem(d({ players: ['Mike'], guesserOn: true, guesserName: 'Nan' })), null);
});
test('blank rows are ignored but at least the minimum must be named', () => {
  assert.equal(playersProblem(d({ players: ['Mike', '  ', 'Dave'] })), null);
  assert.equal(playersProblem(d({ players: ['Mike', ' '] })), 'Add at least 2 players');
});
test('the guesser needs a name when switched on', () => {
  assert.equal(playersProblem(d({ guesserOn: true, guesserName: ' ' })), "Type the guesser's name");
});
test('names must be different, including the guesser', () => {
  assert.equal(playersProblem(d({ players: ['Mike', 'mike '] })), 'Two people have the same name');
  assert.equal(playersProblem(d({ guesserOn: true, guesserName: 'Dave' })), 'Two people have the same name');
});
test('toSettings trims names and drops blanks', () => {
  assert.deepEqual(toSettings(d({ players: [' Mike ', '', 'Dave'], guesserOn: true, guesserName: ' Nan ' })), {
    players: ['Mike', 'Dave'], fullTimeGuesser: 'Nan', wordMode: 'pick', categories: ['food'], rounds: 3,
  });
  assert.equal(toSettings(d({ guesserName: 'Nan' })).fullTimeGuesser, null);
});

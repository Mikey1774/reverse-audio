// Shared test helpers for the game rules.
export function makeCtx() {
  let n = 0;
  return { pickWord: () => ({ text: `Word${++n}`, category: 'food' }) };
}
export const settings = (over = {}) => ({
  players: ['A', 'B', 'C'], fullTimeGuesser: null, wordMode: 'pick', categories: ['food'], rounds: 2, ...over,
});
/** Applies actions in order. */
export function run(reduce, state, ctx, ...actions) {
  return actions.reduce((s, a) => reduce(s, typeof a === 'string' ? { type: a } : a, ctx), state);
}
/** Plays the current turn through to reveal, with a scored result. */
export function playTurn(reduce, state, ctx, correct) {
  return run(reduce, state, ctx, 'ready', 'lockWord', 'copyRecorded', 'lockCopy', 'reveal', { type: 'score', correct });
}

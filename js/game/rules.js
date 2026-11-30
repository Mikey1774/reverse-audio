// The game rules as a pure reducer. State is plain JSON (no audio) so it
// can be saved and resumed.
import { pickGuesser } from './rotation.js';

const freshCopy = () => ({ tries: 0, awaitingRetry: false });

const activeIds = (state) => state.players.filter((p) => p.active).map((p) => p.id);

function newTurn(state, playerId, ctx) {
  const guesserId = state.guesserName
    ? null
    : pickGuesser(activeIds(state), playerId, state.guesserCounts);
  return {
    playerId,
    guesserId,
    word: state.wordMode === 'pick' ? ctx.pickWord() : null,
    copy: freshCopy(),
    plays: 0,
    result: null,
  };
}

export function createGame(settings, ctx) {
  const players = settings.players.map((name, i) => ({ id: `p${i + 1}`, name, score: 0, active: true }));
  const base = {
    v: 1,
    players,
    guesserName: settings.fullTimeGuesser || null,
    wordMode: settings.wordMode,
    categories: [...settings.categories],
    rounds: settings.rounds,
    round: 1,
    order: players.map((p) => p.id),
    turnIndex: 0,
    guesserCounts: {},
    phase: 'turn-start',
    turn: null,
    suddenDeath: null,
    winners: [],
  };
  return { ...base, turn: newTurn(base, base.order[0], ctx) };
}

const withTurn = (state, patch) => ({ ...state, turn: { ...state.turn, ...patch } });

function setScore(state, correct) {
  const { turn } = state;
  const before = turn.result === true ? 1 : 0;
  const after = correct ? 1 : 0;
  const players = state.players.map((p) =>
    p.id === turn.playerId ? { ...p, score: p.score - before + after } : p);
  return { ...state, players, turn: { ...turn, result: correct } };
}

export function reduce(state, action, ctx) {
  const { phase, turn } = state;
  switch (action.type) {
    case 'ready':
      return phase === 'turn-start' ? { ...state, phase: 'say-word' } : state;

    case 'setOwnWord': {
      const text = (action.text || '').trim();
      if (phase !== 'say-word' || state.wordMode !== 'own' || !text) return state;
      return withTurn(state, { word: { text, category: 'own' } });
    }

    case 'lockWord':
      return phase === 'say-word' && turn.word ? { ...state, phase: 'copy-it' } : state;

    case 'copyRecorded': {
      const { tries, awaitingRetry } = turn.copy;
      if (phase !== 'copy-it' || !(tries === 0 || awaitingRetry)) return state;
      return withTurn(state, { copy: { tries: tries + 1, awaitingRetry: false } });
    }

    case 'tryAgain':
      if (phase !== 'copy-it' || turn.copy.tries !== 1 || turn.copy.awaitingRetry) return state;
      return withTurn(state, { copy: { ...turn.copy, awaitingRetry: true } });

    case 'lockCopy':
      if (phase !== 'copy-it' || turn.copy.tries < 1 || turn.copy.awaitingRetry) return state;
      return { ...state, phase: 'guess' };

    case 'guessPlayed':
      return phase === 'guess' && turn.plays < 3 ? withTurn(state, { plays: turn.plays + 1 }) : state;

    case 'reveal':
      return phase === 'guess' ? { ...state, phase: 'reveal' } : state;

    case 'score':
      return phase === 'reveal' ? setScore(state, !!action.correct) : state;

    case 'back':
      if (phase === 'say-word') return { ...state, phase: 'turn-start' };
      if (phase === 'copy-it' && turn.copy.tries === 0) return { ...state, phase: 'say-word' };
      return state;

    default:
      return state;
  }
}

// ---- Selectors ----

export const playerById = (state, id) => state.players.find((p) => p.id === id);

export const currentPlayer = (state) => playerById(state, state.turn.playerId);

export function guesserLabel(state) {
  return state.guesserName || playerById(state, state.turn.guesserId).name;
}

export function watchers(state) {
  return state.players.filter((p) =>
    p.active && p.id !== state.turn.playerId && p.id !== state.turn.guesserId);
}

export function turnLabel(state) {
  return { round: state.round, rounds: state.rounds, turn: state.turnIndex + 1, turns: state.order.length };
}

export function standings(state) {
  return [...state.players].sort((a, b) => b.score - a.score);
}

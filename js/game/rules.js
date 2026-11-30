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
  // In sudden death the result decides who goes through; scores stay put.
  if (state.suddenDeath) return { ...state, turn: { ...turn, result: correct } };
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

    case 'nextTurn':
      return phase === 'reveal' && turn.result !== null ? nextTurn(state, ctx) : state;

    case 'skipTurn':
      return phase === 'end' ? state : restartTurn(state, ctx);

    case 'resume':
      return ['say-word', 'copy-it', 'guess'].includes(phase) ? restartTurn(state, ctx) : state;

    case 'editPlayers':
      return editPlayers(state, action.add || [], action.remove || [], ctx);

    case 'adjustScore':
      return {
        ...state,
        players: state.players.map((p) =>
          p.id === action.playerId ? { ...p, score: Math.max(0, p.score + action.delta) } : p),
      };

    case 'endGame':
      if (phase === 'end') return state;
      if (state.suddenDeath) return endWith(state, state.suddenDeath.contenders);
      return finish(state, ctx);

    default:
      return state;
  }
}

// ---- Turn progression ----

function startTurn(state, playerId, ctx) {
  return { ...state, phase: 'turn-start', turn: newTurn(state, playerId, ctx) };
}

/** Same player and guesser, fresh word and attempts. */
function restartTurn(state, ctx) {
  const { playerId, guesserId } = state.turn;
  return {
    ...state,
    phase: 'turn-start',
    turn: { ...newTurn(state, playerId, ctx), guesserId },
  };
}

const endWith = (state, winners) => ({ ...state, phase: 'end', winners: [...winners] });

function finish(state, ctx) {
  const top = Math.max(...state.players.map((p) => p.score));
  const tied = state.players.filter((p) => p.score === top);
  const activeTied = tied.filter((p) => p.active).map((p) => p.id);
  if (activeTied.length >= 2) {
    const sd = { contenders: activeTied, pass: [...activeTied], index: 0, scored: [] };
    return startTurn({ ...state, suddenDeath: sd }, sd.pass[0], ctx);
  }
  return endWith(state, tied.map((p) => p.id));
}

function nextTurn(prev, ctx) {
  const { turn } = prev;
  const state = turn.guesserId
    ? { ...prev, guesserCounts: { ...prev.guesserCounts, [turn.guesserId]: (prev.guesserCounts[turn.guesserId] || 0) + 1 } }
    : prev;

  if (state.suddenDeath) {
    const sd = state.suddenDeath;
    const scored = turn.result ? [...sd.scored, turn.playerId] : sd.scored;
    if (sd.index + 1 < sd.pass.length) {
      const nextSd = { ...sd, scored, index: sd.index + 1 };
      return startTurn({ ...state, suddenDeath: nextSd }, nextSd.pass[nextSd.index], ctx);
    }
    return nextPass(state, sd.contenders, scored, ctx);
  }

  if (state.turnIndex + 1 < state.order.length) {
    const s = { ...state, turnIndex: state.turnIndex + 1 };
    return startTurn(s, s.order[s.turnIndex], ctx);
  }
  return nextRound(state, ctx);
}

/** After every contender has had a go: knock out the missers if someone scored. */
function nextPass(state, contenders, scored, ctx) {
  let left = contenders;
  if (scored.length > 0 && scored.length < contenders.length) left = contenders.filter((id) => scored.includes(id));
  if (left.length === 1) return endWith({ ...state, suddenDeath: null }, left);
  const sd = { contenders: left, pass: [...left], index: 0, scored: [] };
  return startTurn({ ...state, suddenDeath: sd }, sd.pass[0], ctx);
}

function nextRound(state, ctx) {
  const round = state.round + 1;
  if (round > state.rounds) return finish({ ...state, round: state.rounds }, ctx);
  const s = { ...state, round, order: activeIds(state), turnIndex: 0 };
  return startTurn(s, s.order[0], ctx);
}

// ---- Editing players ----

export function canEditPlayers(state, add, remove) {
  const removing = new Set(remove);
  const activeAfter = state.players.filter((p) => p.active && !removing.has(p.id)).length + add.length;
  const min = state.guesserName ? 1 : 2;
  return activeAfter >= min ? { ok: true } : { ok: false, reason: 'min-players' };
}

/** Removes ids from a list, keeping `index` pointing at the same or next person. */
function dropFrom(list, index, removing) {
  let i = index;
  list.forEach((id, k) => { if (removing.has(id) && k < index) i--; });
  return { list: list.filter((id) => !removing.has(id)), index: i };
}

function editPlayers(state, add, remove, ctx) {
  if (state.phase === 'end' || !canEditPlayers(state, add, remove).ok) return state;
  const removing = new Set(remove);
  let nextNum = Math.max(0, ...state.players.map((p) => Number(p.id.slice(1)))) + 1;
  const added = add.map((name) => ({ id: `p${nextNum++}`, name, score: 0, active: true }));
  let s = {
    ...state,
    players: [...state.players.map((p) => (removing.has(p.id) ? { ...p, active: false } : p)), ...added],
  };

  let playerId;
  if (s.suddenDeath) {
    const sd = s.suddenDeath;
    const { list: pass, index } = dropFrom(sd.pass, sd.index, removing);
    const contenders = sd.contenders.filter((id) => !removing.has(id));
    const scored = sd.scored.filter((id) => !removing.has(id));
    if (contenders.length === 1) return endWith({ ...s, suddenDeath: null }, contenders);
    if (contenders.length === 0) {
      const active = s.players.filter((p) => p.active);
      const top = Math.max(...active.map((p) => p.score));
      return endWith({ ...s, suddenDeath: null }, active.filter((p) => p.score === top).map((p) => p.id));
    }
    if (index >= pass.length) return nextPass(s, contenders, scored, ctx);
    s = { ...s, suddenDeath: { contenders, pass, index, scored } };
    playerId = pass[index];
  } else {
    const { list, index } = dropFrom(s.order, s.turnIndex, removing);
    s = { ...s, order: [...list, ...added.map((p) => p.id)], turnIndex: index };
    if (index >= s.order.length) return nextRound(s, ctx);
    playerId = s.order[index];
  }

  // Mid-turn, nobody involved removed: the turn simply carries on.
  const involvedRemoved = removing.has(state.turn.playerId) || removing.has(state.turn.guesserId);
  if (state.phase !== 'turn-start' && !involvedRemoved && playerId === state.turn.playerId) return s;

  const keepWord = state.phase === 'turn-start' && playerId === state.turn.playerId;
  if (!keepWord) return startTurn(s, playerId, ctx);
  const turn = { ...state.turn };
  if (!s.guesserName && removing.has(turn.guesserId)) {
    turn.guesserId = pickGuesser(activeIds(s), playerId, s.guesserCounts);
  }
  return { ...s, phase: 'turn-start', turn };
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
  if (state.suddenDeath) return { suddenDeath: true };
  return { round: state.round, rounds: state.rounds, turn: state.turnIndex + 1, turns: state.order.length };
}

export function standings(state) {
  return [...state.players].sort((a, b) => b.score - a.score);
}

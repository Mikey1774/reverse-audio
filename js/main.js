// Controller: holds the game state, routes to screens, owns recordings.
import { createStore } from './storage.js';
import { loadCategories, pickWord, markUsed } from './game/words.js';
import { createGame, reduce } from './game/rules.js';
import { toSettings } from './game/setup.js';
import { h, logo } from './ui/dom.js';
import * as setupPlayers from './ui/screens/setup-players.js';
import * as setupGame from './ui/screens/setup-game.js';

const app = document.getElementById('app');
const store = createStore();
const used = store.getUsed();
let categories = { index: [], lists: {} };
let state = null; // the game, or null while setting up
let setup = null; // { step: 'players' | 'game', draft }

let topicIds = []; // topics of the current game
const ctx = { pickWord: () => pickWord(topicIds, categories.lists, used) };

const screens = {};

function newDraft() {
  const last = store.getLastPlayers();
  return {
    players: last ? [...last.players] : ['', ''],
    guesserOn: !!(last && last.fullTimeGuesser),
    guesserName: (last && last.fullTimeGuesser) || '',
    wordMode: 'pick',
    categories: categories.index.map((c) => c.id),
    rounds: 3,
    touched: false,
  };
}

export function dispatch(action) {
  const prev = state;
  state = reduce(state, action, ctx);
  if (state === prev) return;
  if (action.type === 'score' && state.wordMode === 'pick' && state.turn.word && prev.turn.result === null) {
    markUsed(used, state.turn.word);
    store.saveUsed(used);
  }
  if (state.phase === 'turn-start' && prev.turn !== state.turn) onNewTurn();
  store.saveGame(state);
  render();
}

let onNewTurn = () => {};
export function setOnNewTurn(fn) { onNewTurn = fn; }

function startGame(settings) {
  store.saveLastPlayers({ players: settings.players, fullTimeGuesser: settings.fullTimeGuesser });
  topicIds = settings.categories;
  state = createGame(settings, ctx);
  setup = null;
  onNewTurn();
  store.saveGame(state);
  render();
}

export function newGame({ samePlayers = false } = {}) {
  const old = state;
  state = null;
  store.saveGame(null);
  if (samePlayers && old) {
    startGame({
      players: old.players.filter((p) => p.active).map((p) => p.name),
      fullTimeGuesser: old.guesserName,
      wordMode: old.wordMode,
      categories: old.categories,
      rounds: old.rounds,
    });
    return;
  }
  setup = { step: 'players', draft: newDraft() };
  render();
}

function renderSetup() {
  const { draft } = setup;
  const api = {
    categories,
    rerender: render,
    focusLast: () => {
      const inputs = app.querySelectorAll('.player-row .name-input');
      const last = inputs[inputs.length - 1];
      if (last) last.focus();
    },
    next: () => { setup.step = 'game'; render(); },
    back: () => { setup.step = 'players'; render(); },
    start: () => startGame(toSettings(draft)),
  };
  return setup.step === 'players' ? setupPlayers.render(draft, api) : setupGame.render(draft, api);
}

export const ui = { dispatch, newGame, categories: () => categories };

let lastKey = '';
export function render() {
  let el;
  if (!state) el = renderSetup();
  else {
    const screen = screens[state.phase];
    el = screen ? screen.render(state, ui) : h('div', { class: 'screen' }, logo(), h('p', { class: 'text' }, state.phase));
  }
  // Only animate when the screen actually changes.
  const key = state ? `${state.phase}:${state.round}:${state.turnIndex}` : `setup:${setup.step}`;
  if (key === lastKey) el.style.animation = 'none';
  lastKey = key;
  app.replaceChildren(el);
}

export function registerScreens(map) { Object.assign(screens, map); }

async function boot() {
  try {
    categories = await loadCategories();
  } catch {
    app.replaceChildren(h('div', { class: 'screen' }, logo(),
      h('p', { class: 'text' }, "Couldn't load the word lists. Check your internet connection and reopen the app.")));
    return;
  }
  const saved = store.getGame();
  if (saved && saved.v === 1 && saved.phase !== 'end') {
    state = saved;
    topicIds = saved.categories;
    state = reduce(state, { type: 'resume' }, ctx);
    store.saveGame(state);
  } else {
    setup = { step: 'players', draft: newDraft() };
  }
  render();
  if (location.hostname === 'localhost') {
    window.__debug = { get state() { return state; }, dispatch, newGame, store };
  }
}

boot();

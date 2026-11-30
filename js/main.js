// Controller: holds the game state, routes to screens, owns recordings.
import { createStore } from './storage.js';
import { loadCategories, pickWord, markUsed } from './game/words.js';
import { createGame, reduce } from './game/rules.js';
import { toSettings } from './game/setup.js';
import { h, logo, toast } from './ui/dom.js';
import { createGameAudio } from './ui/game-audio.js';
import { getAudioContext } from './audio/context.js';
import * as setupPlayers from './ui/screens/setup-players.js';
import * as setupGame from './ui/screens/setup-game.js';
import * as turnStart from './ui/screens/turn-start.js';
import * as sayWord from './ui/screens/say-word.js';
import * as copyIt from './ui/screens/copy-it.js';
import * as guess from './ui/screens/guess.js';
import * as reveal from './ui/screens/reveal.js';
import * as end from './ui/screens/end.js';
import * as micHelp from './ui/screens/mic-help.js';
import { openMenu } from './ui/screens/menu-sheet.js';
import { openEditPlayers } from './ui/screens/edit-players-sheet.js';
import { iosTip } from './ui/ios-tip.js';
import { registerUpdates, showUpdateIfReady } from './ui/updates.js';

const app = document.getElementById('app');
const store = createStore();
const used = store.getUsed();
let categories = { index: [], lists: {} };
let state = null; // the game, or null while setting up
let setup = null; // { step: 'players' | 'game', draft }
let overlay = null; // 'mic-help' while the microphone is blocked

let topicIds = []; // topics of the current game
const ctx = { pickWord: () => pickWord(topicIds, categories.lists, used) };

const screens = {
  'turn-start': turnStart,
  'say-word': sayWord,
  'copy-it': copyIt,
  guess,
  reveal,
  end,
};

// Dev only: ?tone on localhost records a test tone instead of the mic.
const devTone = location.hostname === 'localhost' && new URLSearchParams(location.search).has('tone');
async function toneStream() {
  const ac = await getAudioContext();
  const osc = ac.createOscillator();
  const dest = ac.createMediaStreamDestination();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(220, ac.currentTime);
  osc.frequency.linearRampToValueAtTime(660, ac.currentTime + 1.5);
  osc.connect(dest);
  osc.start();
  return dest.stream;
}
const audio = createGameAudio(devTone ? { getStream: toneStream } : {});
audio.onAutoStop((name, outcome, reason) => {
  if (name === 'copy' && outcome === 'ok') dispatch({ type: 'copyRecorded' });
  else render();
  if (outcome === 'ok' && reason === 'cap') toast("Time's up! Recording stopped.");
  if (outcome === 'empty') toast("We didn't hear anything, try again");
});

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

function save() { store.saveGame(state); }

function dispatch(action) {
  const prev = state;
  state = reduce(state, action, ctx);
  if (state === prev) return;
  if (action.type === 'score' && state.wordMode === 'pick' && prev.turn.result === null) {
    markUsed(used, state.turn.word);
    store.saveUsed(used);
  }
  if (state.phase === 'turn-start' && prev.turn !== state.turn) audio.clearAll();
  save();
  render();
}

function startGame(settings) {
  store.saveLastPlayers({ players: settings.players, fullTimeGuesser: settings.fullTimeGuesser });
  topicIds = settings.categories;
  state = createGame(settings, ctx);
  setup = null;
  audio.clearAll();
  save();
  render();
}

function newGame({ samePlayers = false } = {}) {
  const old = state;
  state = null;
  store.saveGame(null);
  audio.clearAll();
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

function topicName(word) {
  if (!word || word.category === 'own') return 'Your own word';
  const list = categories.lists[word.category];
  return list ? list.name : 'Mixed';
}

const ui = {
  dispatch,
  newGame,
  audio,
  getState: () => state,
  rerender: () => render(),
  categories: () => categories,
  topicName,
  topicTitle: (s) => (s.wordMode === 'own' ? 'You choose the word' : `Topic: ${topicName(s.turn.word)}`),
  micProblem: (err) => {
    overlay = 'mic-help';
    overlayCode = err && err.code;
    render();
  },
  openMenu: () => openMenu(state, ui),
  openEditPlayers: () => openEditPlayers(state, ui),
};
let overlayCode = null;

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
  if (setup.step === 'players') {
    const el = setupPlayers.render(draft, api);
    const tip = iosTip();
    if (tip) el.insertBefore(tip, el.children[1]);
    return el;
  }
  return setupGame.render(draft, api);
}

let lastKey = '';
function render() {
  let el;
  let key;
  if (overlay === 'mic-help') {
    el = micHelp.render(overlayCode, { retry: () => { overlay = null; render(); } });
    key = 'mic-help';
  } else if (!state) {
    el = renderSetup();
    key = `setup:${setup.step}`;
  } else {
    el = screens[state.phase].render(state, ui);
    key = `${state.phase}:${state.round}:${state.turnIndex}:${state.turn.playerId}`;
  }
  // Only animate when the screen actually changes.
  if (key === lastKey) el.style.animation = 'none';
  else window.scrollTo(0, 0);
  lastKey = key;
  app.replaceChildren(el);
  // Only offer an update between turns, never mid-recording.
  showUpdateIfReady(!state || state.phase === 'turn-start' || state.phase === 'end');
}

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
    try {
      topicIds = saved.categories.filter((id) => categories.lists[id]);
      if (saved.wordMode === 'pick' && topicIds.length === 0) throw new Error('topics gone');
      state = reduce(saved, { type: 'resume' }, ctx);
      save();
    } catch {
      // A saved game we can't continue (e.g. a topic was removed in an update).
      state = null;
      store.saveGame(null);
    }
  }
  if (!state) setup = { step: 'players', draft: newDraft() };
  render();
  registerUpdates();
  if (location.hostname === 'localhost') {
    window.__debug = { get state() { return state; }, dispatch, newGame, store, audio };
  }
}

boot();

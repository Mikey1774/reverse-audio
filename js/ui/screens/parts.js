// Bits shared by the in-game screens.
import { h } from '../dom.js';
import { turnLabel, standings } from '../../game/rules.js';

export function roundText(state) {
  const l = turnLabel(state);
  return l.suddenDeath ? '⚡ Sudden death!' : `Round ${l.round} of ${l.rounds} · Turn ${l.turn} of ${l.turns}`;
}

export function menuButton(ui) {
  return h('button', { class: 'icon-btn', 'aria-label': 'Menu', onclick: () => ui.openMenu() }, '☰');
}

/** Top bar with an optional back link on the left and the menu on the right. */
export function topbar(ui, { back } = {}) {
  return h('div', { class: 'topbar' },
    back ? h('button', { class: 'link', onclick: back }, '← Back') : h('span'),
    menuButton(ui));
}

export function wave(colour = '') {
  const heights = [14, 26, 42, 58, 34, 50, 22, 46, 60, 30, 16, 40, 54, 24, 12, 32, 48, 20];
  return h('div', { class: `wave ${colour}` }, heights.map((px, i) =>
    h('i', { style: { height: `${px}px`, animationDelay: `${(i % 6) * 0.08}s` } })));
}

/** Plays a sound while animating the nearest wave on screen. */
export async function playWithWave(play) {
  const w = document.querySelector('.wave');
  if (w) w.classList.add('playing');
  try { await play(); } finally { if (w) w.classList.remove('playing'); }
}

export function scoreboard(state) {
  return h('div', { class: 'scores' }, standings(state).map((p) =>
    h('div', { class: p.active ? 'score-row' : 'score-row out' },
      h('span', null, p.name),
      p.active ? null : h('span', { class: 'tag' }, 'left early'),
      h('span', { class: 'n' }, String(p.score)))));
}

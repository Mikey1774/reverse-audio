// Winner screen with podium and full scores.
import { h, buzz } from '../dom.js';
import { standings, playerById } from '../../game/rules.js';
import { scoreboard } from './parts.js';

const PODIUM = [
  { place: 2, colour: 'var(--teal)', height: '96px' },
  { place: 1, colour: 'var(--amber)', height: '130px' },
  { place: 3, colour: 'var(--violet)', height: '72px' },
];

export function render(state, ui) {
  const names = state.winners.map((id) => playerById(state, id).name);
  const headline = names.length === 1 ? `${names[0]} wins!` : `${names.join(' & ')} win!`;
  const ranked = standings(state);

  return h('div', { class: 'screen' },
    h('div', { class: 'trophy' }, '🏆'),
    h('h1', { class: 'title xl center' }, headline),
    h('p', { class: 'text center' }, names.length === 1 ? 'Best backwards talker in the house.' : "It's a draw. Well played!"),
    ranked.length >= 2
      ? h('div', { class: 'podium' }, PODIUM.map(({ place, colour, height }) => {
        const p = ranked[place - 1];
        if (!p) return null;
        return h('div', { class: 'step', style: { background: colour, height } },
          h('div', { class: 'place' }, String(place)),
          h('div', { class: 'nm' }, p.name));
      }))
      : null,
    scoreboard(state),
    h('div', { class: 'bottom' },
      h('button', { class: 'btn pink big', onclick: () => { buzz(); ui.newGame({ samePlayers: true }); } }, 'Play again (same players)'),
      h('button', { class: 'btn', onclick: () => ui.newGame() }, 'New game')));
}

// Start of a turn: who plays, who guesses, pass the phone.
import { h, buzz } from '../dom.js';
import { currentPlayer, guesserLabel, watchers } from '../../game/rules.js';
import { roundText, menuButton } from './parts.js';

export function render(state, ui) {
  const player = currentPlayer(state).name;
  const guesser = guesserLabel(state);
  const others = watchers(state).map((p) => p.name);
  const sudden = !!state.suddenDeath;

  return h('div', { class: sudden ? 'screen pass sudden' : 'screen pass' },
    h('div', { class: 'topbar' }, h('span', { class: 'chip', style: { background: 'rgba(0,0,0,.22)', color: '#fff' } }, roundText(state)), menuButton(ui)),
    h('h1', { class: 'title', style: { marginTop: '10px' } }, ui.topicTitle(state)),
    h('div', { class: 'lineup' },
      h('div', { class: 'lineup-row' }, h('span', { class: 'role' }, '🎙️'),
        h('div', null, h('div', { class: 'who' }, `${player}, it's your turn`), h('div', { class: 'what' }, 'Say it, hear it backwards, copy it'))),
      h('div', { class: 'lineup-row' }, h('span', { class: 'role' }, '🎧'),
        h('div', null, h('div', { class: 'who' }, guesser), h('div', { class: 'what' }, 'Guessing this turn'))),
      others.length
        ? h('div', { class: 'lineup-row' }, h('span', { class: 'role' }, '👀'),
          h('div', null, h('div', { class: 'who' }, others.join(', ')), h('div', { class: 'what' }, 'Everyone else, sit back and watch')))
        : null),
    h('div', { class: 'alert', style: { marginTop: '14px' } }, `🎧 ${guesser}, headphones ON now!`),
    h('div', { class: 'bottom' },
      h('div', { class: 'pass-to' }, 'Pass the phone to', h('b', null, player)),
      h('button', { class: 'btn glass big', onclick: () => { buzz(); ui.dispatch({ type: 'ready' }); } }, `I'm ${player}, let's go`),
      h('button', { class: 'link', style: { color: '#fff', opacity: '.85' }, onclick: () => ui.openEditPlayers() }, '✏️ Edit players')));
}

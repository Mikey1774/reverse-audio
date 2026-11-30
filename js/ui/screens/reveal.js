// The big reveal, then one tap to score.
import { h, buzz } from '../dom.js';
import { currentPlayer, guesserLabel } from '../../game/rules.js';
import { topbar, scoreboard } from './parts.js';

function isFinalTurn(state) {
  return !state.suddenDeath && state.round === state.rounds && state.turnIndex + 1 === state.order.length;
}

export function render(state, ui) {
  const { word, result } = state.turn;
  const player = currentPlayer(state).name;
  const score = (correct) => { buzz(); ui.dispatch({ type: 'score', correct }); };

  let pill = null;
  if (result !== null) {
    const text = result
      ? (state.suddenDeath ? `✓ ${player} scores in sudden death!` : `✓ +1 to ${player}`)
      : 'No point this time';
    pill = h('div', { class: result ? 'result-pill' : 'result-pill miss' },
      h('span', null, text),
      h('button', { onclick: () => score(!result) }, 'Change'));
  }

  return h('div', { class: 'screen' },
    topbar(ui),
    h('div', { class: 'word-card reveal-card' },
      h('div', { class: 'label' }, 'The word was'),
      h('div', { class: 'word' }, word.text),
      word.emoji ? h('div', { class: 'emoji' }, word.emoji) : null),
    h('p', { class: 'text center', style: { fontWeight: 700, fontSize: '18px' } }, `Did ${guesserLabel(state)} get it?`),
    h('div', { class: 'btn-row' },
      h('button', { class: result === true ? 'btn teal choice on' : 'btn teal', onclick: () => score(true) }, '✓ Yes'),
      h('button', { class: result === false ? 'btn choice on' : 'btn', onclick: () => score(false) }, '✗ Nope')),
    pill ? h('div', { style: { marginTop: '12px' } }, pill) : null,
    result !== null && !state.suddenDeath ? h('div', { style: { marginTop: '12px' } }, scoreboard(state)) : null,
    h('div', { class: 'bottom' },
      h('button', {
        class: 'btn pink big', disabled: result === null,
        onclick: () => { buzz(); ui.dispatch({ type: 'nextTurn' }); },
      }, isFinalTurn(state) ? 'Finish the game 🏆' : 'Next turn →')));
}

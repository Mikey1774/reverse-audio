// The guesser hears the copy flipped back the right way round. 3 plays.
import { h, buzz } from '../dom.js';
import { currentPlayer, guesserLabel } from '../../game/rules.js';
import { topbar, wave, playWithWave } from './parts.js';

export function render(state, ui) {
  const { plays } = state.turn;
  const left = 3 - plays;

  const play = () => {
    buzz();
    ui.dispatch({ type: 'guessPlayed' });
    playWithWave(ui.audio.playCopyReversed);
  };

  return h('div', { class: 'screen' },
    topbar(ui),
    h('span', { class: 'chip amber' }, `🎧 ${guesserLabel(state)}, headphones off!`),
    h('h1', { class: 'title', style: { marginTop: '14px' } }, `What did ${currentPlayer(state).name} say?`),
    h('p', { class: 'text' }, `Topic: ${ui.topicName(state.turn.word)}`),
    wave(),
    h('button', { class: 'btn amber big', disabled: left === 0, onclick: play },
      left === 0 ? 'No plays left' : `▶ Play (${plays + 1} of 3)`),
    h('div', { class: 'counter', 'aria-label': `${left} plays left` },
      [0, 1, 2].map((i) => h('span', { class: i < plays ? 'used' : '' }))),
    h('div', { class: 'bottom' },
      h('p', { class: 'text center' }, 'Say your guess out loud, then…'),
      h('button', { class: 'btn pink big', onclick: () => { buzz(); ui.dispatch({ type: 'reveal' }); } }, 'Tap to reveal the answer')));
}

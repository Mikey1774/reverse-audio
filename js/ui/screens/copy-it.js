// The player hears their word backwards and records a copy. One retry,
// and they never get to hear their copy.
import { h, buzz, toast } from '../dom.js';
import { guesserLabel } from '../../game/rules.js';
import { createHoldButton } from '../hold-button.js';
import { topbar, wave, playWithWave } from './parts.js';

export function render(state, ui) {
  const { tries, awaitingRetry } = state.turn.copy;
  const micOn = tries === 0 || awaitingRetry;
  const recorded = tries > 0 && !awaitingRetry;
  const guesser = guesserLabel(state);
  let micLabel;

  const mic = h('button', { class: 'mic sm', 'aria-label': 'Hold to record your copy' }, '🎙️');
  const hold = createHoldButton(mic, {
    onStart: () => {
      micLabel.textContent = 'Recording… let go to stop';
      ui.audio.recordCopy.start().catch(ui.micProblem);
    },
    onStop: async ({ tooShort }) => {
      if (tooShort) { await ui.audio.recordCopy.cancel(); ui.rerender(); return; }
      const result = await ui.audio.recordCopy.stop();
      if (result === 'ok') ui.dispatch({ type: 'copyRecorded' });
      else {
        if (result === 'empty') toast("We didn't hear anything, try again");
        ui.rerender();
      }
    },
    onTooShort: () => toast('Hold the button while you talk'),
  });
  hold.setEnabled(micOn);

  let status;
  if (tries === 0) status = 'Not recorded yet';
  else if (awaitingRetry) status = 'Last go! Hold the mic when you’re ready';
  else status = `Try ${tries} recorded · you can't listen back`;

  return h('div', { class: 'screen' },
    topbar(ui, tries === 0 ? { back: () => ui.dispatch({ type: 'back' }) } : {}),
    h('div', { class: 'step-label', style: { marginTop: '4px' } }, '1 · Listen (as often as you like)'),
    wave('violet'),
    h('button', { class: 'btn teal', onclick: () => playWithWave(ui.audio.playWordReversed) }, '▶ Play'),
    h('div', { class: 'step-label' }, '2 · Copy it'),
    h('p', { class: 'muted center', style: { margin: '0 0 4px' } }, 'Copy the sound, not the word. Get the tune and rhythm first!'),
    h('div', { class: 'mic-wrap' }, mic,
      h('div', { class: 'mic-label', ref: (e) => { micLabel = e; } },
        micOn ? 'Hold to record your copy' : (tries === 1 ? 'Use "Try again" to re-record' : 'That was your last go'))),
    h('div', { class: recorded ? 'status' : 'status off' }, h('span', { class: 'dot' }), status),
    h('div', { class: 'bottom' },
      h('div', { class: 'btn-row' },
        h('button', {
          class: 'btn teal', disabled: !recorded,
          onclick: () => { buzz(); ui.dispatch({ type: 'lockCopy' }); },
        }, '🔒 Lock it in'),
        tries < 2
          ? h('button', {
            class: 'btn', disabled: !recorded,
            onclick: () => { buzz(); ui.dispatch({ type: 'tryAgain' }); },
          }, '🎙️ Try again')
          : null),
      tries === 1 && !awaitingRetry
        ? h('div', { class: 'warn-box' }, '🙅 ', h('b', null, 'No take-backsies!'),
          ` Try again and whatever comes out next is what ${guesser} hears. Good luck.`)
        : null,
      tries === 0 ? h('p', { class: 'muted center', style: { margin: 0 } }, "One retry allowed. You can't listen back.") : null,
      tries === 2 ? h('p', { class: 'muted center', style: { margin: 0 } }, "That's your final copy. Lock it in!") : null));
}

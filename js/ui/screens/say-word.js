// The player says the secret word, can check it, then locks it in.
import { h, buzz, toast } from '../dom.js';
import { createHoldButton } from '../hold-button.js';
import { roundText, topbar } from './parts.js';

function ownWordEntry(state, ui) {
  let input;
  const submit = () => ui.dispatch({ type: 'setOwnWord', text: input.value });
  return h('div', { class: 'screen' },
    topbar(ui, { back: () => ui.dispatch({ type: 'back' }) }),
    h('span', { class: 'chip pink' }, roundText(state)),
    h('h1', { class: 'title', style: { marginTop: '14px' } }, 'Type your secret word. Only you can see this!'),
    h('input', {
      class: 'text-input', maxlength: 30, placeholder: 'e.g. Sausage', autocomplete: 'off', autocapitalize: 'words',
      enterkeyhint: 'done', ref: (e) => { input = e; setTimeout(() => e.focus(), 50); },
      onkeydown: (e) => { if (e.key === 'Enter') submit(); },
    }),
    h('p', { class: 'muted', style: { marginTop: '8px' } }, 'Up to 3 words.'),
    h('div', { class: 'bottom' }, h('button', { class: 'btn pink big', onclick: submit }, "That's my word →")));
}

export function render(state, ui) {
  if (!state.turn.word) return ownWordEntry(state, ui);
  const { word } = state.turn;
  const has = ui.audio.has('word');
  let micLabel;

  const mic = h('button', { class: 'mic', 'aria-label': 'Hold to record your word' }, '🎙️');
  createHoldButton(mic, {
    onStart: () => {
      micLabel.textContent = 'Recording… let go to stop';
      ui.audio.recordWord.start().catch(ui.micProblem);
    },
    onStop: async ({ tooShort }) => {
      if (tooShort) { await ui.audio.recordWord.cancel(); ui.rerender(); return; }
      const result = await ui.audio.recordWord.stop();
      if (result === 'empty') toast("We didn't hear anything, try again");
      ui.rerender();
    },
    onTooShort: () => toast('Hold the button while you talk'),
  });

  return h('div', { class: 'screen' },
    topbar(ui, { back: () => ui.dispatch({ type: 'back' }) }),
    h('span', { class: 'chip pink' }, roundText(state)),
    h('div', { class: 'word-card' },
      h('div', { class: 'label' }, `Your secret word · ${ui.topicName(word)}`),
      h('div', { class: 'word' }, word.text),
      word.emoji ? h('div', { class: 'emoji' }, word.emoji) : null),
    h('h1', { class: 'title center', style: { margin: '4px 0 0' } }, 'Say it clearly!'),
    h('div', { class: 'mic-wrap' }, mic,
      h('div', { class: 'mic-label', ref: (e) => { micLabel = e; } }, has ? 'Hold to record again' : 'Hold to record')),
    h('div', { class: has ? 'status' : 'status off' }, h('span', { class: 'dot' }),
      has ? `Recorded · ${ui.audio.seconds('word').toFixed(1)} seconds` : 'Not recorded yet'),
    h('div', { class: 'bottom' },
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn small', disabled: !has, onclick: () => ui.audio.playWord() }, '▶ Play back'),
        h('button', {
          class: 'btn small', disabled: !has,
          onclick: () => { ui.audio.clearWord(); ui.rerender(); toast('Hold the mic to record again'); },
        }, '↺ Re-record')),
      h('button', {
        class: 'btn teal big', disabled: !has,
        onclick: () => { buzz(); ui.dispatch({ type: 'lockWord' }); },
      }, '🔒 Lock it in')));
}

// Setup step 1: who's here, and is there a full-time guesser?
import { h, avatar, logo, buzz } from '../dom.js';
import { playersProblem } from '../../game/setup.js';

export function render(draft, api) {
  let nextBtn;
  let problemEl;
  const refresh = () => {
    const problem = playersProblem(draft);
    nextBtn.disabled = !!problem;
    problemEl.textContent = problem && draft.touched ? problem : '';
  };
  const edit = (fn) => { fn(); draft.touched = true; refresh(); };
  let guessNote;
  const noteText = () => (draft.guesserOn
    ? `${draft.guesserName.trim() || 'They'} wears the headphones every turn and doesn't score.`
    : 'The guesser will take turns round the players.');

  const guesserBox = h('div', { class: draft.guesserOn ? 'guesser-box on' : 'guesser-box' },
    h('div', { class: 'guesser-head' },
      h('div', { class: 'guesser-title' }, '🎧 Full-time guesser'),
      h('button', {
        class: 'switch', role: 'switch', 'aria-checked': String(draft.guesserOn), 'aria-label': 'Full-time guesser',
        onclick: () => { draft.guesserOn = !draft.guesserOn; buzz(); api.rerender(); },
      })),
    h('div', { class: 'guesser-body' },
      draft.guesserOn
        ? [
          h('div', { class: 'player-row', style: { margin: 0, background: 'rgba(0,0,0,.22)' } },
            avatar(draft.guesserName || '?', 3),
            h('input', {
              class: 'name-input', value: draft.guesserName, placeholder: "Guesser's name", maxlength: 16,
              autocomplete: 'off', enterkeyhint: 'done',
              oninput: (e) => edit(() => { draft.guesserName = e.target.value; guessNote.textContent = noteText(); }),
            })),
        ]
        : null,
      h('div', { class: 'note' }, h('span', { class: 'ic' }, draft.guesserOn ? '🎧' : '🔄'),
        h('span', { ref: (el) => { guessNote = el; } }, noteText()))));

  const rows = draft.players.map((name, i) =>
    h('div', { class: 'player-row' },
      avatar(name, i),
      h('input', {
        class: 'name-input', value: name, placeholder: `Player ${i + 1}`, maxlength: 16,
        autocomplete: 'off', enterkeyhint: 'next', 'aria-label': `Player ${i + 1} name`,
        oninput: (e) => edit(() => { draft.players[i] = e.target.value; }),
        onblur: () => api.rerender(), // refresh the avatar letter
      }),
      h('button', {
        class: 'remove', 'aria-label': `Remove player ${i + 1}`,
        onclick: () => { draft.players.splice(i, 1); draft.touched = true; api.rerender(); },
      }, '✕')));

  const el = h('div', { class: 'screen' },
    h('div', { class: 'topbar' }, logo()),
    h('div', { class: 'eyebrow' }, "Step 1 of 2 · Who's here?"),
    guesserBox,
    h('div', { class: 'section' }, 'Players'),
    rows,
    h('button', {
      class: 'add-row',
      onclick: () => { draft.players.push(''); api.rerender(); api.focusLast(); },
    }, '＋ Add a player'),
    h('div', { class: 'bottom' },
      h('p', { class: 'warning', ref: (e) => { problemEl = e; } }),
      h('button', {
        class: 'btn pink big', ref: (e) => { nextBtn = e; },
        onclick: () => { buzz(); api.next(); },
      }, 'Next: the game →')));
  refresh();
  return el;
}

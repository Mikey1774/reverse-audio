// Add or remove players mid-game. Removed players keep their score.
import { h, sheet, avatar } from '../dom.js';
import { canEditPlayers } from '../../game/rules.js';

export function openEditPlayers(state, ui) {
  const remove = new Set();
  const add = [];
  const body = h('div');
  let close;

  function draw() {
    const check = canEditPlayers(state, add.map((n) => n.trim()).filter(Boolean), [...remove]);
    const min = state.guesserName ? 1 : 2;
    const names = [...state.players.filter((p) => p.active && !remove.has(p.id)).map((p) => p.name), ...add, state.guesserName || '']
      .map((n) => n.trim().toLowerCase()).filter(Boolean);
    const dupes = new Set(names).size !== names.length;
    const problem = !check.ok
      ? (min === 1 ? 'You need at least 1 player' : 'You need at least 2 players')
      : (dupes ? 'Two people have the same name' : '');

    body.replaceChildren(h('div', null,
      h('h2', null, 'Edit players'),
      state.players.filter((p) => p.active).map((p, i) => h('div', { class: remove.has(p.id) ? 'player-row out' : 'player-row' },
        avatar(p.name, i),
        h('span', { class: 'name-input', style: { textDecoration: remove.has(p.id) ? 'line-through' : 'none' } }, p.name),
        h('button', {
          class: 'remove', 'aria-label': remove.has(p.id) ? `Keep ${p.name}` : `Remove ${p.name}`,
          onclick: () => { if (remove.has(p.id)) remove.delete(p.id); else remove.add(p.id); draw(); },
        }, remove.has(p.id) ? '↩' : '✕'))),
      add.map((name, i) => h('div', { class: 'player-row' },
        avatar(name || '+', 5),
        h('input', {
          class: 'name-input', value: name, placeholder: 'New player', maxlength: 16, autocomplete: 'off',
          oninput: (e) => { add[i] = e.target.value; refreshDone(); },
          onblur: draw,
        }),
        h('button', { class: 'remove', 'aria-label': 'Remove new player', onclick: () => { add.splice(i, 1); draw(); } }, '✕'))),
      h('button', { class: 'add-row', onclick: () => { add.push(''); draw(); focusLast(); } }, '＋ Add a player'),
      h('p', { class: 'muted' }, "Anyone you remove keeps their score on the final board."),
      h('div', { class: 'bottom' },
        h('p', { class: 'warning', id: 'edit-problem' }, problem),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn', onclick: () => close() }, 'Cancel'),
          h('button', {
            class: 'btn teal', id: 'edit-done', disabled: !!problem,
            onclick: () => {
              close();
              ui.dispatch({ type: 'editPlayers', add: add.map((n) => n.trim()).filter(Boolean), remove: [...remove] });
            },
          }, 'Done')))));
  }
  function refreshDone() {
    // Re-check without rebuilding (keeps the keyboard open while typing).
    const names = [...state.players.filter((p) => p.active && !remove.has(p.id)).map((p) => p.name), ...add, state.guesserName || '']
      .map((n) => n.trim().toLowerCase()).filter(Boolean);
    const ok = canEditPlayers(state, add.map((n) => n.trim()).filter(Boolean), [...remove]).ok;
    const dupes = new Set(names).size !== names.length;
    const min = state.guesserName ? 'You need at least 1 player' : 'You need at least 2 players';
    body.querySelector('#edit-done').disabled = !ok || dupes;
    body.querySelector('#edit-problem').textContent = !ok ? min : (dupes ? 'Two people have the same name' : '');
  }
  function focusLast() {
    const inputs = body.querySelectorAll('input.name-input');
    if (inputs.length) inputs[inputs.length - 1].focus();
  }
  draw();
  close = sheet(body);
}

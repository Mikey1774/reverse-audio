// In-game menu: scores, edit players, skip turn, end game.
import { h, sheet, buzz } from '../dom.js';

function scoresView(state, ui, close) {
  const body = h('div');
  const draw = () => {
    const s = ui.getState();
    body.replaceChildren(h('div', null,
      h('h2', null, 'Scores'),
      h('p', { class: 'muted', style: { marginTop: 0 } }, 'Fix a score if someone tapped the wrong button.'),
      s.players.map((p) => h('div', { class: p.active ? 'score-row' : 'score-row out', style: { marginBottom: '8px' } },
        h('span', null, p.name),
        p.active ? null : h('span', { class: 'tag' }, 'left early'),
        h('div', { class: 'adjust' },
          h('button', { 'aria-label': `Take a point from ${p.name}`, onclick: () => { buzz(); ui.dispatch({ type: 'adjustScore', playerId: p.id, delta: -1 }); draw(); } }, '−'),
          h('span', { class: 'n', style: { minWidth: '28px', textAlign: 'center' } }, String(p.score)),
          h('button', { 'aria-label': `Give a point to ${p.name}`, onclick: () => { buzz(); ui.dispatch({ type: 'adjustScore', playerId: p.id, delta: 1 }); draw(); } }, '+')))),
      h('button', { class: 'btn teal', style: { marginTop: '10px' }, onclick: close }, 'Done')));
  };
  draw();
  return body;
}

export function openMenu(state, ui) {
  const body = h('div');
  let close;
  const show = (content) => body.replaceChildren(content);

  const confirmEnd = () => show(h('div', null,
    h('h2', null, 'End the game now?'),
    h('p', { class: 'text' }, 'Scores so far decide the winner.'),
    h('div', { class: 'btn-row' },
      h('button', { class: 'btn', onclick: () => show(main()) }, 'Keep playing'),
      h('button', { class: 'btn pink', onclick: () => { close(); ui.dispatch({ type: 'endGame' }); } }, 'End game'))));

  const main = () => h('div', null,
    h('h2', null, 'Menu'),
    h('button', { class: 'menu-item', onclick: () => show(scoresView(state, ui, close)) }, '🏅 Scores'),
    h('button', { class: 'menu-item', onclick: () => { close(); ui.openEditPlayers(); } }, '✏️ Edit players'),
    h('button', { class: 'menu-item', onclick: () => { close(); ui.dispatch({ type: 'skipTurn' }); } }, '⏭️ Skip this turn (new word)'),
    h('button', { class: 'menu-item danger', onclick: confirmEnd }, '🏁 End game'),
    h('button', { class: 'btn', style: { marginTop: '6px' }, onclick: () => close() }, 'Close'));

  show(main());
  close = sheet(body);
}

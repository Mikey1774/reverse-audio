// Bottom sheet of tick boxes for choosing word topics.
import { h, sheet, buzz } from '../dom.js';

export function openTopics(selected, index, onDone) {
  const chosen = new Set(selected);
  let close;
  const body = h('div');

  const tick = (label, emoji, checked, onToggle) =>
    h('button', { class: 'tick-row', role: 'checkbox', 'aria-checked': String(checked), onclick: () => { buzz(); onToggle(); } },
      h('span', { class: 'em' }, emoji), label, h('span', { class: 'box' }, checked ? '✓' : ''));

  function draw() {
    const all = chosen.size === index.length;
    const group = (g, title) => [
      h('div', { class: 'step-label' }, title),
      index.filter((c) => c.group === g).map((c) => tick(c.name, c.emoji, chosen.has(c.id), () => {
        if (chosen.has(c.id)) chosen.delete(c.id); else chosen.add(c.id);
        draw();
      })),
    ];
    body.replaceChildren(h('div', null,
      h('h2', null, 'Choose topics'),
      tick('Mix it up (everything)', '🔀', all, () => {
        if (all) chosen.clear(); else index.forEach((c) => chosen.add(c.id));
        draw();
      }),
      group('everyday', 'Everyday'),
      group('fun', 'Fun'),
      h('div', { class: 'bottom', style: { position: 'sticky', bottom: 0, background: 'var(--bg)', paddingBottom: '4px' } },
        h('p', { class: 'warning' }, chosen.size === 0 ? 'Pick at least one topic' : ''),
        h('button', {
          class: 'btn teal big', disabled: chosen.size === 0,
          onclick: () => { onDone(index.map((c) => c.id).filter((id) => chosen.has(id))); close(); },
        }, 'Done'))));
  }
  draw();
  close = sheet(body);
}

// Setup step 2: words and number of rounds.
import { h, logo, buzz } from '../dom.js';
import { openTopics } from './topics-sheet.js';

function topicSummary(draft, index) {
  if (draft.categories.length === index.length) return 'Topics: Mix it up (everything)';
  const names = index.filter((c) => draft.categories.includes(c.id)).map((c) => c.name);
  if (names.length <= 2) return `Topics: ${names.join(' & ')}`;
  return `Topics: ${names.slice(0, 2).join(', ')} +${names.length - 2} more`;
}

export function render(draft, api) {
  const { index } = api.categories;
  const pick = draft.wordMode === 'pick';

  return h('div', { class: 'screen' },
    h('div', { class: 'topbar' }, h('button', { class: 'link', onclick: api.back }, '← Players'), logo()),
    h('div', { class: 'eyebrow' }, 'Step 2 of 2 · The game'),
    h('div', { class: 'section', style: { marginTop: '4px' } }, 'Words'),
    h('div', {
      class: pick ? 'option on' : 'option', role: 'radio', 'aria-checked': String(pick), tabindex: 0,
      onclick: () => { draft.wordMode = 'pick'; api.rerender(); },
    },
      h('h3', null, '🎲 Pick words for us'),
      h('p', null, topicSummary(draft, index)),
      pick ? h('button', {
        class: 'btn small teal',
        onclick: (e) => {
          e.stopPropagation();
          openTopics(draft.categories, index, (ids) => { draft.categories = ids; api.rerender(); });
        },
      }, 'Choose topics') : null),
    h('div', {
      class: pick ? 'option' : 'option on', role: 'radio', 'aria-checked': String(!pick), tabindex: 0,
      onclick: () => { draft.wordMode = 'own'; api.rerender(); },
    }, h('h3', null, "✍️ We'll choose our own")),
    h('div', { class: 'section' }, 'How many rounds?'),
    h('div', { class: 'stepper' },
      h('button', {
        'aria-label': 'Fewer rounds', disabled: draft.rounds <= 1,
        onclick: () => { draft.rounds -= 1; buzz(); api.rerender(); },
      }, '−'),
      h('div', { class: 'value' }, String(draft.rounds),
        h('small', null, 'one round = everyone has a turn')),
      h('button', {
        'aria-label': 'More rounds', disabled: draft.rounds >= 10,
        onclick: () => { draft.rounds += 1; buzz(); api.rerender(); },
      }, '+')),
    h('div', { class: 'bottom' },
      h('button', {
        class: 'btn pink big', disabled: pick && draft.categories.length === 0,
        onclick: () => { buzz(); api.start(); },
      }, 'Start the game! 🎉')));
}

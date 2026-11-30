// Shown when the microphone is blocked or missing.
import { h, logo } from '../dom.js';

export function render(code, { retry }) {
  const missing = code === 'mic-unavailable';
  return h('div', { class: 'screen' },
    h('div', { class: 'topbar' }, logo()),
    h('div', { style: { fontSize: '72px', textAlign: 'center', margin: '18px 0 6px' } }, '🎙️🚫'),
    h('h1', { class: 'title center' }, missing ? "We can't find a microphone" : 'We need your microphone to play'),
    missing
      ? h('p', { class: 'text center' }, 'Check nothing else is using the microphone, then try again.')
      : [
        h('div', { class: 'card' },
          h('div', { class: 'section', style: { marginTop: 0 } }, '🤖 Android'),
          h('p', { class: 'text' }, 'Tap the 🔒 or ⓘ next to the web address → Permissions → Microphone → Allow.'),
          h('p', { class: 'text', style: { margin: 0 } }, 'Installed app: long-press the app icon → App info → Permissions → Microphone → Allow.')),
        h('div', { class: 'card' },
          h('div', { class: 'section', style: { marginTop: 0 } }, '🍎 iPhone / iPad'),
          h('p', { class: 'text' }, 'Settings → Safari → Microphone → Allow.'),
          h('p', { class: 'text', style: { margin: 0 } }, 'When the app asks to use the microphone, tap Allow.')),
      ],
    h('div', { class: 'bottom' }, h('button', { class: 'btn pink big', onclick: retry }, 'Try again')));
}

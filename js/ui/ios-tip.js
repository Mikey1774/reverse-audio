// One-time tip for iPhones that can't override the silent switch.
import { h } from './dom.js';

const KEY = 'ra.iosTipSeen';

export function iosTip() {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios || navigator.audioSession) return null;
  try { if (localStorage.getItem(KEY)) return null; } catch { return null; }
  const el = h('div', { class: 'note', style: { marginTop: '8px', background: 'var(--card-2)' } },
    h('span', { class: 'ic' }, '🔔'),
    h('span', { style: { flex: 1 } }, 'Turn your ringer on (silent switch off) so you can hear the game.'),
    h('button', {
      class: 'remove', 'aria-label': 'Dismiss tip',
      onclick: () => { try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ } el.remove(); },
    }, '✕'));
  return el;
}

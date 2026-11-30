// Tiny element builder. Text always goes in via text nodes, never innerHTML.
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'value') el.value = v;
      else if (k === 'disabled') el.disabled = true;
      else if (k === 'ref') v(el);
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

const AVATAR_COLOURS = ['var(--pink)', 'var(--teal)', 'var(--violet)', 'var(--amber)', 'var(--lime)', 'var(--sky)'];

export function avatar(name, index) {
  const letter = (name || '?').trim().charAt(0).toUpperCase() || '?';
  return h('div', { class: 'av', style: { background: AVATAR_COLOURS[index % AVATAR_COLOURS.length] } }, letter);
}

export function logo() {
  return h('div', { class: 'logo' }, '🎙️ ', h('span', null, 'Reverse'), h('span', { class: 'mirror' }, 'Audio'));
}

export function buzz() {
  if (navigator.vibrate) navigator.vibrate(10);
}

let toastTimer = null;
export function toast(message, { onClick, sticky = false } = {}) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  clearTimeout(toastTimer);
  const el = h('div', { class: onClick ? 'toast action' : 'toast', role: 'status', onclick: onClick }, message);
  document.body.append(el);
  if (!sticky) toastTimer = setTimeout(() => el.remove(), 2600);
  return el;
}

/** Bottom sheet with a backdrop. Returns a close function. */
export function sheet(content, { onClose } = {}) {
  const close = () => { backdrop.remove(); if (onClose) onClose(); };
  const panel = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'grab' }), content);
  const backdrop = h('div', { class: 'backdrop', onclick: (e) => { if (e.target === backdrop) close(); } }, panel);
  document.body.append(backdrop);
  return close;
}

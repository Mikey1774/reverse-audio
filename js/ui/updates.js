// Registers the service worker and offers new versions with a tap.
// The offer only appears between turns, so it can't interrupt a recording.
import { toast } from './dom.js';

let waiting = null; // a downloaded new version
let shown = false;
let accepted = false;

/** Called on every render: shows the update offer when the screen is a calm one. */
export function showUpdateIfReady(calmScreen) {
  if (!waiting || !calmScreen) {
    if (shown && !calmScreen) { document.querySelectorAll('.toast').forEach((t) => t.remove()); shown = false; }
    return;
  }
  if (shown) return;
  shown = true;
  const el = toast('New version ready, tap to update', {
    sticky: true,
    onClick: () => { accepted = true; waiting.postMessage('skipWaiting'); },
  });
  el.classList.add('top');
}

export function registerUpdates() {
  if (!('serviceWorker' in navigator)) return;
  // While developing on this PC, skip the offline cache so edits show up
  // straight away. Add ?sw to the address to test offline mode locally.
  if (location.hostname === 'localhost' && !new URLSearchParams(location.search).has('sw')) {
    navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
    return;
  }
  let reloading = false;
  // The very first install also fires controllerchange; only reload for updates.
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || !(hadController || accepted)) return;
    reloading = true;
    location.reload();
  });

  const offer = (worker) => {
    waiting = worker;
    const calm = !document.querySelector('.mic');
    showUpdateIfReady(calm);
  };

  navigator.serviceWorker.register('./sw.js').then((reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        // Only offer an update when an older version is already running.
        if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
      });
    });
    reg.update().catch(() => { /* offline: keep the cached version */ });
  }).catch(() => { /* not supported here (e.g. plain http) */ });
}

// For checking the offer logic in a browser during development.
export const __test = { setWaiting: (w) => { waiting = w; shown = false; } };

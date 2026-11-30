// Registers the service worker and offers new versions with a tap.
import { toast } from './dom.js';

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
    if (reloading || !hadController) return;
    reloading = true;
    location.reload();
  });

  const offer = (worker) => {
    toast('New version ready, tap to update', {
      sticky: true,
      onClick: () => worker.postMessage('skipWaiting'),
    });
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

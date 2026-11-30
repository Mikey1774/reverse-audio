// Press-and-hold behaviour for the big mic buttons.
// onStop receives { tooShort } so an accidental tap can be thrown away.
export function createHoldButton(el, { onStart, onStop, onTooShort, minHoldMs = 300 }) {
  let enabled = true;
  let holding = false;
  let startedAt = 0;
  let busy = null; // the last onStop, still finishing

  el.style.touchAction = 'none';
  el.style.userSelect = 'none';
  el.style.webkitUserSelect = 'none';
  el.style.webkitTouchCallout = 'none';

  const release = () => {
    if (!holding) return;
    holding = false;
    el.classList.remove('holding');
    const tooShort = Date.now() - startedAt < minHoldMs;
    busy = Promise.resolve(onStop && onStop({ tooShort })).finally(() => { busy = null; });
    if (tooShort && onTooShort) busy.then(() => onTooShort());
  };

  el.addEventListener('pointerdown', (e) => {
    if (!enabled || holding || busy) return; // ignore taps while the last one is finishing
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    holding = true;
    startedAt = Date.now();
    el.classList.add('holding');
    if (onStart) onStart();
  });
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('lostpointercapture', release);
  el.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    setEnabled(b) {
      enabled = b;
      el.disabled = !b;
      if (!b) release();
    },
    isHolding: () => holding,
  };
}

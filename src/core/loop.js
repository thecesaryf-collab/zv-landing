/* Un único bucle rAF para toda la web. Solo corre mientras hay algo que mover:
   se despierta con scroll / resize / puntero y se duerme cuando todos los
   suscriptores devuelven false (nada pendiente de asentarse). */
const subs = [];
let running = false;
let last = 0;

export function onFrame(fn, order = 0) {
  subs.push({ fn, order });
  subs.sort((a, b) => a.order - b.order);
  wake();
}

function tick(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  let busy = false;
  for (const s of subs) if (s.fn(dt, now / 1000)) busy = true;
  if (busy) requestAnimationFrame(tick);
  else running = false;
}

export function wake() {
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(tick);
}

for (const ev of ['scroll', 'resize', 'pointermove', 'touchmove', 'orientationchange']) {
  window.addEventListener(ev, wake, { passive: true });
}

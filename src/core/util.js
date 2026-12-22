export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
/** Progreso normalizado de v dentro de [a, b] (0…1, recortado). */
export const range = (v, a, b) => clamp((v - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const ease = {
  in: (t) => t * t * t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  outBack: (t, s = 1.7) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
};
/** Amortiguación independiente del framerate. */
export const damp = (cur, target, k, dt) => lerp(cur, target, 1 - Math.exp(-k * dt));

export const mqMobile = window.matchMedia('(max-width: 760px)');
export const isMobile = () => mqMobile.matches;
export const isTouch = window.matchMedia('(hover: none)').matches;
export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

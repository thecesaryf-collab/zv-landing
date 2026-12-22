/* ACT — la escena inicial, fijada mientras dura su recorrido de scroll.
   Un único progreso P (0…1) coordina la capa trasera (título de dolor, que
   queda DETRÁS del ZV), el ZV 3D (lienzo, en medio) y la capa delantera
   (hero, bocadillos, solución y el título "Nuestros servicios", DELANTE).

   Guion (P):
   0.00–0.12  el hero se despide hacia arriba
   0.03–0.22  "Tu negocio pierde dinero…" sube por detrás del ZV y se para
   0.27–0.42  el título se desenfoca
   0.22–0.76  suben los bocadillos de dolor (por delante del ZV)
   0.50–0.82  el ZV se ilumina y sube al centro (src/gl/objects/zv.js)
   0.78–0.90  "Nosotros nos ocupamos." aparece bajo el ZV
   0.88–0.98  el ZV se funde y "Nuestros servicios" viaja a su sitio bajo la
              barra de navegación; ahí le toma el relevo la barra fija real. */
import { onFrame } from '../core/loop.js';
import { store } from '../core/store.js';
import { clamp, damp, ease, lerp, range, isMobile } from '../core/util.js';

export function initAct() {
  const act = document.querySelector('[data-act]');
  if (!act) return;
  const back = act.querySelector('[data-act-stage]');
  const hero = act.querySelector('[data-hero]');
  const title = act.querySelector('[data-pain-title]');
  const sharp = title.querySelector('.pain-title__sharp');
  const blur = title.querySelector('.pain-title__blur');
  const pills = [...act.querySelectorAll('.pain')];
  const solution = act.querySelector('[data-solution]');
  const ghost = act.querySelector('[data-svc-ghost]');
  const cue = act.querySelector('[data-cue]');
  const bar = document.querySelector('[data-svc-bar]');

  let P = -1;
  let lastKey = '';
  // medidas (solo en resize, nunca por frame)
  let top = 0, travel = 1, H = 1, W = 1, titleH = 0, pillH = [], pillW = [], solH = 0, barTop = 0;
  const measure = () => {
    H = back.clientHeight || window.innerHeight;
    W = document.documentElement.clientWidth;
    top = act.getBoundingClientRect().top + window.scrollY;
    travel = Math.max(1, act.offsetHeight - H);
    titleH = title.offsetHeight;
    pillH = pills.map((p) => p.offsetHeight);
    pillW = pills.map((p) => p.offsetWidth);
    solH = solution.offsetHeight;
    barTop = ghost.offsetTop;
    lastKey = '';
  };
  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  document.fonts?.ready.then(measure);

  // desplazamiento lateral de cada bocadillo (fracción del ancho útil)
  const SIDE = [-0.62, 0.58, -0.34, 0.7, -0.08];

  const set = (el, o, y, s = 1, x = 0) => {
    el.style.opacity = o <= 0.001 ? '0' : o >= 0.999 ? '1' : o.toFixed(3);
    el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)${s !== 1 ? ` scale(${s.toFixed(4)})` : ''}`;
    el.style.visibility = o <= 0.001 ? 'hidden' : '';
  };

  onFrame((dt) => {
    const raw = clamp((window.scrollY - top) / travel);
    // fuera del ACT y ya asentado: nada que hacer
    if (P >= 0 && Math.abs(P - raw) < 0.0002 && (raw === 0 || raw === 1) && lastKey === 'rest') return false;
    P = P < 0 ? raw : damp(P, raw, 9, dt);
    if (Math.abs(P - raw) < 0.0002) P = raw;
    store.actP = P;
    const m = isMobile();

    // hero
    const h = range(P, 0.0, 0.12);
    set(hero, 1 - ease.inOut(range(P, 0.02, 0.1)), -ease.in(h) * H * 0.22, 1 - h * 0.04);
    hero.style.pointerEvents = P > 0.06 ? 'none' : '';
    cue.style.opacity = (1 - range(P, 0, 0.035)).toFixed(3);

    // título de dolor: sube y se para algo por encima del centro
    const tr = ease.out(range(P, 0.06, 0.24));
    const yRest = H * (m ? 0.36 : 0.4) - titleH / 2;
    const tOut = range(P, 0.62, 0.72);
    set(title, 1 - tOut, lerp(H * 1.02, yRest, tr) - tOut * H * 0.04);
    const b = ease.inOut(range(P, 0.27, 0.42));
    sharp.style.opacity = (1 - b).toFixed(3);
    blur.style.opacity = b.toFixed(3);

    // bocadillos: cruzan la pantalla de abajo arriba, por delante del ZV
    const span = Math.min(W, 1180);
    for (let i = 0; i < pills.length; i++) {
      const s = 0.22 + i * 0.06;
      const t = range(P, s, s + 0.3);
      const el = pills[i];
      if (t <= 0 || t >= 1) { if (el.style.opacity !== '0') set(el, 0, H); continue; }
      const ph = pillH[i], pw = pillW[i];
      const y = lerp(H * 1.04, -ph - H * 0.1, t);
      const free = Math.max(0, (span - pw) / 2 - (m ? 14 : 40));
      const x = -pw / 2 + SIDE[i] * free * (m ? 0.9 : 1);
      const o = Math.min(range(t, 0, 0.12), 1 - range(t, 0.86, 1));
      set(el, o, y, 0.94 + 0.06 * ease.out(range(t, 0, 0.25)), x);
    }

    // solución
    const sIn = ease.out(range(P, 0.78, 0.88));
    const sOut = ease.inOut(range(P, 0.89, 0.94));
    const ySol = H * (m ? 0.62 : 0.66) - solH * 0.2;
    set(solution, sIn * (1 - sOut), ySol + (1 - sIn) * 50 - sOut * 40);

    // "Nuestros servicios": del centro a su sitio bajo la navegación
    const g = ease.inOut(range(P, 0.89, 0.98));
    const gIn = range(P, 0.89, 0.93);
    const live = Math.min(P, raw) >= 0.985;
    const yFrom = H * 0.46 - barTop;
    set(ghost, live ? 0 : gIn, lerp(yFrom, 0, g), lerp(1.35, 1, g));
    bar?.classList.toggle('is-live', live);

    // variables para los brillos del fondo y la versión sin WebGL
    const ign = ease.inOut(range(P, 0.5, 0.8)) * (1 - range(P, 0.9, 0.98));
    act.style.setProperty('--ignite', ign.toFixed(3));
    act.style.setProperty('--end', ease.inOut(range(P, 0.86, 0.99)).toFixed(3));
    act.style.setProperty('--rise', ease.inOut(range(P, 0.6, 0.82)).toFixed(3));

    const settled = Math.abs(P - raw) < 0.0002;
    lastKey = settled && (raw === 0 || raw === 1) ? 'rest' : '';
    return !settled;
  }, 10);
}

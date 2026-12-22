/* Secciones bajo el ACT: servicios ("Más información"), hoja de ruta
   (tarjetas apiladas), promesa (palabras que se encienden), equipo (el vídeo se
   abre a pantalla completa) y horizonte del contacto.
   Todo se calcula en el bucle compartido y solo para lo que está en pantalla. */
import { onFrame, wake } from '../core/loop.js';
import { clamp, ease, lerp, range, isMobile, reduced } from '../core/util.js';

/** Conjunto de elementos visibles (con margen), para no medir lo que no se ve. */
function watch(els, margin = '25% 0px') {
  const on = new Set();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? on.add(e.target) : on.delete(e.target);
    wake();
  }, { rootMargin: margin });
  els.forEach((el) => io.observe(el));
  return on;
}

/* ---------------------------------------------------------------- servicios */
export function initServices() {
  const stages = [...document.querySelectorAll('[data-gl-stage]')];
  const on = watch(stages, '0px');
  onFrame(() => {
    if (!on.size) return false;
    const vh = window.innerHeight;
    for (const st of on) {
      const r = st.getBoundingClientRect();
      const q = clamp((vh - r.top) / (vh + r.height));
      // cuando la escena ha subido ~60 % (empieza a irse por arriba)
      st.querySelector('.svc__more')?.classList.toggle('is-on', q > 0.6 && r.bottom > vh * 0.2);
    }
    return false;
  }, 20);
}

/* ---------------------------------------------------------------- hoja de ruta */
export function initRoadmap() {
  const list = document.querySelector('[data-steps]');
  if (!list) return;
  const steps = [...list.querySelectorAll('.step')];
  steps.forEach((s) => s.querySelectorAll('.step__sweep, .step__bar, .step__line').forEach((p) => p.setAttribute('pathLength', '1')));

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle('is-live', e.isIntersecting);
  }, { threshold: 0.25 });
  steps.forEach((s) => io.observe(s));

  const on = watch([list], '10% 0px');
  let stick = [];
  const measure = () => { stick = steps.map((s) => parseFloat(getComputedStyle(s).top) || 0); };
  measure();
  window.addEventListener('resize', measure);

  onFrame(() => {
    if (!on.size) return false;
    const vh = window.innerHeight;
    const tops = steps.map((s) => s.getBoundingClientRect().top);
    // t[j]: cuánto ha llegado la tarjeta j a su sitio (0 → 1)
    const t = tops.map((y, j) => (j === 0 ? 0 : clamp(1 - (y - stick[j]) / (vh * 0.7))));
    for (let i = 0; i < steps.length; i++) {
      let depth = 0;
      for (let j = i + 1; j < steps.length; j++) depth += t[j];
      const s = 1 - 0.05 * depth;
      steps[i].style.transform = depth > 0.001 ? `scale(${s.toFixed(4)})` : '';
      steps[i].style.setProperty('--shade', Math.min(0.72, depth * 0.34).toFixed(3));
    }
    return false;
  }, 20);
}

/* ---------------------------------------------------------------- promesa */
const GOLD_WORDS = new Set(['30', 'días,', 'escalar']);
export function initPromise() {
  const p = document.querySelector('[data-words]');
  if (!p) return;
  const words = p.textContent.trim().split(/\s+/);
  p.setAttribute('aria-label', p.textContent.trim());
  p.innerHTML = words.map((w) => `<span class="w${GOLD_WORDS.has(w) ? ' is-gold' : ''}" aria-hidden="true">${w}</span>`).join(' ');
  const spans = [...p.querySelectorAll('.w')];
  const on = watch([p], '0px');
  let lit = -1;
  onFrame(() => {
    if (!on.size) return false;
    const vh = window.innerHeight;
    const r = p.getBoundingClientRect();
    const k = range(vh - r.top, vh * 0.15, vh * 0.15 + Math.max(vh * 0.45, r.height * 1.1));
    const n = Math.round(k * spans.length);
    if (n !== lit) { lit = n; spans.forEach((s, i) => s.classList.toggle('is-on', i < n)); }
    return false;
  }, 20);
}

/* ---------------------------------------------------------------- equipo */
export function initTeam() {
  const sec = document.querySelector('[data-team]');
  if (!sec) return;
  const frame = sec.querySelector('[data-team-frame]');
  const copy = sec.querySelector('[data-team-copy]');
  const video = sec.querySelector('video');

  // vídeo: se carga al acercarse y solo se reproduce mientras se ve
  let loaded = false;
  new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        if (!loaded) {
          loaded = true;
          video.src = isMobile() ? video.dataset.srcSm : video.dataset.src;
          video.load();
        }
        if (!reduced) video.play().catch(() => {});
      } else if (loaded) video.pause();
    }
  }, { rootMargin: '60% 0px' }).observe(sec);

  const on = watch([sec], '0px');
  onFrame(() => {
    if (!on.size) return false;
    const vh = window.innerHeight;
    const r = sec.getBoundingClientRect();
    const scrolled = -r.top;                 // >0 cuando el escenario ya está fijado
    const run = Math.max(1, r.height - vh);
    const open = ease.inOut(range(scrolled, -vh * 0.35, run * 0.55));
    const m = isMobile();
    frame.style.setProperty('--ci-y', `${lerp(m ? 16 : 13, 0, open).toFixed(2)}%`);
    frame.style.setProperty('--ci-x', `${lerp(m ? 6 : 14, 0, open).toFixed(2)}%`);
    frame.style.setProperty('--ci-r', `${lerp(m ? 26 : 40, 0, open).toFixed(1)}px`);
    frame.style.setProperty('--vs', lerp(1.18, 1, open).toFixed(4));
    copy.style.setProperty('--co', ease.out(range(scrolled, run * 0.42, run * 0.72)).toFixed(3));
    return false;
  }, 20);
}

/* ---------------------------------------------------------------- contacto */
export function initHorizon() {
  const sec = document.querySelector('#contacto');
  const hz = document.querySelector('[data-horizon]');
  if (!sec || !hz) return;
  const on = watch([sec], '0px');
  onFrame(() => {
    if (!on.size) return false;
    const vh = window.innerHeight;
    const r = sec.getBoundingClientRect();
    const k = ease.out(range(vh - r.bottom, -vh * 0.5, vh * 0.1));
    hz.style.setProperty('--hy', `${lerp(160, 0, k).toFixed(1)}px`);
    return false;
  }, 20);
}

/* ---------------------------------------------------------------- apariciones */
export function initReveal() {
  const els = document.querySelectorAll('[data-reveal]');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  els.forEach((el) => io.observe(el));
}

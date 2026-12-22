/* Motor 3D único para toda la página.
   - UN canvas WebGL fijo a pantalla completa (un solo contexto, un solo mapa de
     entorno, shaders compilados una vez).
   - Cada objeto vive en su propia escena y se dibuja anclado a su "escenario"
     (un elemento del DOM): la cámara desplaza su punto principal al centro de
     ese elemento (setViewOffset), así el objeto acompaña al scroll nativo sin
     lag y con su perspectiva centrada.
   - Unidades del mundo = píxeles CSS en el plano z=0.
   - Solo dibuja cuando algo cambia; resolución adaptativa si un equipo va justo. */
import * as THREE from 'three';
import { onFrame, wake } from '../core/loop.js';
import { store } from '../core/store.js';
import { clamp, damp, ease, lerp, isMobile, isTouch } from '../core/util.js';
import { studioEnvironment } from './env.js';

const FOV = 24;

export function createEngine(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false,
  });
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const maxDpr = isMobile() ? 1.6 : 2;
  let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  renderer.setPixelRatio(dpr);

  const envMap = studioEnvironment(renderer);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10000);

  const ctx = { W: 1, H: 1, vh: 1, mobile: isMobile(), envMap, renderer, time: 0 };
  const stages = [];

  function resize() {
    const W = canvas.clientWidth || window.innerWidth;
    const H = canvas.clientHeight || window.innerHeight;
    if (W === ctx.W && H === ctx.H) return;
    ctx.W = W; ctx.H = H; ctx.mobile = isMobile();
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const D = (H / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.position.set(0, 0, D);
    camera.near = D * 0.1;
    camera.far = D * 6;
    camera.updateProjectionMatrix();
    ctx.D = D;
    for (const s of stages) s.obj.resize?.(ctx);
  }
  new ResizeObserver(() => { resize(); wake(); }).observe(canvas);
  resize();

  /** mode: 'scroll' (progreso según cruza la pantalla) · 'act' (store.actP)
   *  · 'intro' (se reproduce sola de range[0] a range[1] al verse, en dur s) · 'loop' */
  function add(el, obj, { mode = 'scroll', k = 7, range = [0.1, 0.6], dur = 4, scale = 1 } = {}) {
    obj.scene.environment = envMap;
    obj.scene.scale.setScalar(scale);   // escala global (p. ej. escenarios más pequeños)
    const st = { el, obj, mode, k, range, dur, q: -1, qt: 0, visible: false, t0: null };
    stages.push(st);
    obj.resize?.(ctx);
    wake();
    return st;
  }

  // Puntero suavizado (solo escritorio): da vida con un ligero paralaje.
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!isTouch) {
    window.addEventListener('pointermove', (e) => {
      ptr.tx = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }

  // Resolución adaptativa: si los frames con render pasan de ~22 ms, bajamos dpr.
  let slow = 0;
  let lastRender = 0;

  let shown = false;
  const show = (v) => {
    if (v === shown) return;
    shown = v;
    canvas.style.visibility = v ? 'visible' : 'hidden';
  };

  onFrame((dt, t) => {
    ctx.time = t;
    ctx.vh = window.innerHeight;
    const vh = ctx.vh;
    let busy = false;

    ptr.x = damp(ptr.x, ptr.tx, 4, dt);
    ptr.y = damp(ptr.y, ptr.ty, 4, dt);
    if (Math.abs(ptr.x - ptr.tx) + Math.abs(ptr.y - ptr.ty) > 0.002) busy = true;
    store.pointer.x = ptr.x; store.pointer.y = ptr.y;
    ctx.pointer = ptr;

    // 1) lecturas de layout (todas juntas, sin escrituras intercaladas)
    for (const s of stages) {
      const r = s.el.getBoundingClientRect();
      s.rect = r;
      const margin = s.obj.margin ?? 0.35;
      s.visible = r.bottom > -vh * margin && r.top < vh * (1 + margin) && r.width > 0;
      if (s.mode === 'scroll') s.qt = clamp((vh - r.top) / (vh + r.height));
      else if (s.mode === 'act') s.qt = store.actP;
      else if (s.mode === 'fixed') s.qt = s.fixedQ ?? 1;
      else if (s.mode === 'intro') {
        if (s.visible && s.t0 === null) s.t0 = t;
        const k = s.t0 === null ? 0 : clamp((t - s.t0) / s.dur);
        s.qt = lerp(s.range[0], s.range[1], ease.inOut(k));
        if (k < 1) busy = true;
      }
      else s.qt = 1;
    }

    // 2) animación
    let any = false;
    for (const s of stages) {
      if (!s.visible) continue;
      if (s.q < 0 || s.mode === 'act' || s.mode === 'fixed' || s.mode === 'intro') s.q = s.qt;
      else s.q = damp(s.q, s.qt, s.k, dt);
      if (Math.abs(s.q - s.qt) > 0.0004) busy = true;
      const live = s.obj.update(s.q, ctx, dt, s) !== false;
      if (s.obj.busy || s.mode === 'loop') busy = true;
      s.drawn = live;
      if (live) any = true;
    }

    show(any);
    if (!any) return busy;

    // 3) render
    const t0 = performance.now();
    renderer.clear();
    for (const s of stages) {
      if (!s.visible || !s.drawn) continue;
      const r = s.rect;
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      camera.setViewOffset(ctx.W, ctx.H, ctx.W / 2 - cx, ctx.H / 2 - cy, ctx.W, ctx.H);
      renderer.render(s.obj.scene, camera);
      renderer.clearDepth();
    }
    // medir coste (sin bloquear la GPU: tomamos el intervalo entre frames con render)
    if (lastRender && t0 - lastRender < 40) {
      const frame = t0 - lastRender;
      slow = frame > 24 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 45 && dpr > 1) {
        dpr = Math.max(1, dpr - 0.25);
        renderer.setPixelRatio(dpr);
        renderer.setSize(ctx.W, ctx.H, false);
        slow = 0;
      }
    }
    lastRender = t0;
    return busy;
  }, 100);

  return { renderer, camera, ctx, add, envMap, compile: (scene) => renderer.compile(scene, camera) };
}

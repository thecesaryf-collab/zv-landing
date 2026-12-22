/* Arranque del 3D: crea el motor, monta el ZV del ACT y carga cada objeto de
   servicio cuando su escenario se acerca a la pantalla (los cuatro comparten
   el mismo lienzo, contexto y mapa de entorno). */
import { createEngine } from './engine.js';
import { OBJECTS } from './objects/index.js';

export async function bootGL({ onReady = () => {} } = {}) {
  const canvas = document.querySelector('[data-gl]');
  let engine;
  try {
    engine = createEngine(canvas);
  } catch (err) {
    console.warn('[zv] WebGL no disponible:', err);
    document.documentElement.classList.add('no-gl');
    onReady();
    return null;
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.documentElement.classList.add('no-gl'); });

  const compile = (scene) => (engine.renderer.compileAsync
    ? engine.renderer.compileAsync(scene, engine.camera).catch(() => {})
    : Promise.resolve(engine.compile(scene)));

  const act = document.querySelector('[data-act-stage]');
  if (act) {
    const zv = OBJECTS.zv ? await OBJECTS.zv() : null;
    if (zv) {
      await compile(zv.scene);
      engine.add(act, zv, { mode: 'act' });
    }
  }
  onReady();

  // objetos de servicio (y de las páginas de detalle, en modo escaparate)
  const stages = [...document.querySelectorAll('[data-gl-stage]')];
  const load = async (el) => {
    const make = OBJECTS[el.dataset.glStage];
    if (!make || el.__gl) return;
    el.__gl = true;
    try {
      const obj = await make();
      obj.scene.environment = engine.envMap;
      await compile(obj.scene);
      const range = (el.dataset.glRange || '').split(',').map(Number).filter((v) => !Number.isNaN(v));
      engine.add(el, obj, {
        mode: el.dataset.glMode || 'scroll',
        ...(range.length === 2 ? { range } : {}),
        ...(el.dataset.glDur ? { dur: parseFloat(el.dataset.glDur) } : {}),
        ...(el.dataset.glScale ? { scale: parseFloat(el.dataset.glScale) } : {}),
      });
    } catch (err) {
      console.warn('[zv] no se pudo crear', el.dataset.glStage, err);
    }
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { io.unobserve(e.target); load(e.target); }
  }, { rootMargin: '160% 0px' });
  stages.forEach((el) => io.observe(el));

  // en reposo, adelanta el primero (las manos tardan en generarse)
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 600));
  if (stages[0]) idle(() => { io.unobserve(stages[0]); load(stages[0]); }, { timeout: 2500 });
  return engine;
}

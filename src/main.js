/* ZV Consulting — entrada principal. */
window.__zvBase = new URL('.', import.meta.url).href;   // para localizar el worker

import { initAct } from './dom/act.js';
import { initServices, initRoadmap, initPromise, initTeam, initHorizon, initReveal } from './dom/sections.js';
import { initNav, initRotator, initWhatsApp, initContactForm, preloader } from './dom/ui.js';

const ready = preloader();

initNav();
initRotator();
initAct();
initServices();
initRoadmap();
initPromise();
initTeam();
initHorizon();
initReveal();
initWhatsApp();
initContactForm();

// El 3D llega en un trozo aparte (three.js) para no retrasar el primer pintado.
import('./gl/boot.js')
  .then(({ bootGL }) => bootGL({ onReady: ready }))
  .catch((err) => {
    console.warn('[zv] 3D desactivado:', err);
    document.documentElement.classList.add('no-gl');
    ready();
  });

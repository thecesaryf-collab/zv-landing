/* Páginas de detalle de cada servicio: misma navegación, WhatsApp y formulario;
   el objeto 3D del servicio se reproduce solo al entrar (modo "intro"). */
window.__zvBase = new URL('.', import.meta.url).href;

import { initNav, initWhatsApp, initContactForm } from './dom/ui.js';
import { initReveal } from './dom/sections.js';

initNav();
initWhatsApp();
initReveal();
initContactForm();
requestAnimationFrame(() => document.documentElement.classList.add('is-loaded'));

import('./gl/boot.js')
  .then(({ bootGL }) => bootGL())
  .catch(() => document.documentElement.classList.add('no-gl'));

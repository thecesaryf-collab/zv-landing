/* Piezas de interfaz: navegación y menú móvil, rotador del hero, botón de
   WhatsApp, formulario de contacto y precarga. */
import { onFrame } from '../core/loop.js';
import { store } from '../core/store.js';
import { isMobile, mqMobile, reduced } from '../core/util.js';

/* ---------------------------------------------------------------- navegación */
export function initNav() {
  const burger = document.querySelector('[data-burger]');
  const menu = document.querySelector('[data-menu]');
  if (!burger || !menu) return;
  const set = (open) => {
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.body.classList.toggle('is-locked', open);
  };
  burger.addEventListener('click', () => set(!menu.classList.contains('is-open')));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => set(false)));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  mqMobile.addEventListener?.('change', () => set(false));
}

/* ---------------------------------------------------------------- rotador */
export function initRotator() {
  const box = document.querySelector('[data-rotator]');
  if (!box) return;
  const words = [...box.querySelectorAll('.hero__word')];
  let i = 0;
  const fit = () => { box.style.setProperty('--w', `${words[i].offsetWidth}px`); };
  fit();
  document.fonts?.ready.then(fit);
  window.addEventListener('resize', fit);
  if (reduced) return;
  setInterval(() => {
    if (document.hidden || store.actP > 0.15) return;   // no gira si no se ve
    const prev = words[i];
    i = (i + 1) % words.length;
    prev.classList.remove('is-active');
    prev.classList.add('is-leaving');
    words[i].classList.remove('is-leaving');
    words[i].classList.add('is-active');
    fit();
    setTimeout(() => prev.classList.remove('is-leaving'), 800);
  }, 2600);
}

/* ---------------------------------------------------------------- WhatsApp */
const PHONE = '34618313932';
export function initWhatsApp() {
  const wa = document.querySelector('[data-wa]');
  if (!wa) return;
  const phone = isMobile() || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (phone) {
    wa.setAttribute('href', `whatsapp://send?phone=${PHONE}`);
    wa.removeAttribute('target');
  } else {
    wa.setAttribute('href', `https://wa.me/${PHONE}`);
  }
  let shown = false;
  const activate = () => {
    shown = true;
    wa.classList.add('is-visible');
    setTimeout(() => wa.classList.add('is-open'), 900);
    setTimeout(() => wa.classList.remove('is-open'), 4600);
    if (!reduced) setTimeout(() => wa.classList.add('is-bouncing'), 1600);
  };
  wa.addEventListener('click', () => wa.classList.remove('is-bouncing'));
  if (!document.querySelector('[data-act]')) { activate(); return; }
  onFrame(() => {
    if (!shown && (store.actP > 0.1 || window.scrollY > window.innerHeight * 6)) activate();
    return false;
  }, 30);
}

/* ---------------------------------------------------------------- formulario */
// El endpoint no envía cabeceras CORS: se manda como petición "simple"
// (x-www-form-urlencoded) en modo no-cors; la respuesta es opaca, así que se
// confirma de forma optimista y solo se avisa si falla la red.
const WEBHOOK_URL = 'https://api.zvconsulting.es/webhook/CuestionarioWeb';
export function initContactForm() {
  const form = document.querySelector('[data-contact-form]');
  const note = document.querySelector('[data-form-note]');
  if (!form || !note) return;
  const btn = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const message = String(data.get('message') || '').trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!name || !emailOk || !message) {
      note.style.color = 'var(--gold)';
      note.textContent = !name
        ? 'Falta tu nombre para poder responderte.'
        : !emailOk
          ? 'Revisa el correo: necesitamos uno válido para contestarte.'
          : 'Cuéntanos algo sobre tu proyecto y te respondemos.';
      return;
    }
    note.style.color = 'var(--gold-lit)';
    note.textContent = 'Enviando tu consulta…';
    if (btn) btn.disabled = true;
    try {
      await fetch(WEBHOOK_URL, {
        method: 'POST',
        mode: 'no-cors',
        body: new URLSearchParams({
          name, email, message,
          source: form.dataset.source || 'web-contacto',
          pageUrl: location.href,
          submittedAt: new Date().toISOString(),
        }),
      });
      note.textContent = `Gracias, ${name.split(' ')[0]}. Hemos recibido tu consulta y te responderemos muy pronto.`;
      form.reset();
    } catch {
      note.style.color = 'var(--gold)';
      note.textContent = 'No hemos podido enviar el formulario. Inténtalo de nuevo en unos minutos o escríbenos por WhatsApp.';
    } finally {
      if (btn) btn.disabled = false;
    }
  });
}

/* ---------------------------------------------------------------- precarga */
export function preloader() {
  const el = document.querySelector('[data-preloader]');
  const t0 = performance.now();
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    const wait = Math.max(0, 450 - (performance.now() - t0));
    setTimeout(() => {
      el?.classList.add('is-done');
      document.documentElement.classList.add('is-loaded');
      setTimeout(() => el?.remove(), 1000);
    }, wait);
  };
  setTimeout(finish, 3200);   // pase lo que pase, nunca bloquea más de ~3 s
  return finish;
}

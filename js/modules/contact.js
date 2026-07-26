/* Contact section: gentle parallax on the glow backdrop + a client-side
   form handler that validates and gives clear, in-voice feedback. */
import { onFrame, lerp, prefersReducedMotion } from '../lib/util.js';

// Form submissions are POSTed here. The endpoint currently sends NO CORS headers,
// so we POST as a CORS-"simple" request (application/x-www-form-urlencoded via
// URLSearchParams) in no-cors mode: the browser skips the preflight and delivers
// the body regardless of CORS config. The response is opaque (can't be read), so
// we confirm optimistically; a rejection only happens on a real network failure.
const WEBHOOK_URL = 'https://api.zvconsulting.es/webhook/CuestionarioWeb';

export function initContact() {
  const section = document.querySelector('[data-contact]');
  const bg = document.querySelector('[data-contact-parallax]');
  const form = document.querySelector('[data-contact-form]');
  const note = document.querySelector('[data-form-note]');

  /* ---- parallax backdrop ---- */
  if (bg && section && !prefersReducedMotion) {
    let y = 0;
    onFrame(() => {
      const vh = window.innerHeight;
      const r = section.getBoundingClientRect();
      if (r.top > vh || r.bottom < 0) return;   // off-screen: don't force a layout every frame
      // -1 … 1 as the section crosses the viewport
      const p = (r.top + r.height / 2 - vh / 2) / vh;
      y = lerp(y, p * -60, 0.1);
      bg.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
    });
  }

  /* ---- form → webhook ---- */
  if (form) {
    const submitBtn = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = (data.get('name') || '').toString().trim();
      const email = (data.get('email') || '').toString().trim();
      const message = (data.get('message') || '').toString().trim();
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
      if (submitBtn) submitBtn.disabled = true;

      try {
        await fetch(WEBHOOK_URL, {
          method: 'POST',
          mode: 'no-cors',
          body: new URLSearchParams({
            name,
            email,
            message,
            source: 'web-contacto',
            pageUrl: location.href,
            submittedAt: new Date().toISOString(),
          }),
        });
        note.style.color = 'var(--gold-lit)';
        note.textContent = `Gracias, ${name.split(' ')[0]}. Hemos recibido tu consulta y te responderemos muy pronto.`;
        form.reset();
      } catch (err) {
        note.style.color = 'var(--gold)';
        note.textContent = 'No hemos podido enviar el formulario. Inténtalo de nuevo en unos minutos o escríbenos por WhatsApp.';
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
}

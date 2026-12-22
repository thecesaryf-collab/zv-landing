/* Texturas dibujadas con Canvas 2D (pantallas y grabados). Se redibujan solo
   cuando cambia su estado (cuantizado), nunca en cada frame. */
import * as THREE from 'three';

export function canvasTex(w, h, { srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  let last = null;
  return {
    canvas: c, g, tex,
    /** Redibuja solo si la clave de estado cambia. */
    draw(key, fn) {
      if (key === last) return false;
      last = key;
      fn(g, w, h);
      tex.needsUpdate = true;
      return true;
    },
  };
}

export const FONT = '"Hanken Grotesk", system-ui, -apple-system, "Segoe UI", sans-serif';
export const SERIF = '"Fraunces", Georgia, serif';

export function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Icono contactless (ondas). */
export function waves(g, x, y, s, color, lw = 0.09) {
  g.save();
  g.strokeStyle = color; g.lineWidth = s * lw; g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const r = s * (0.22 + i * 0.22);
    g.beginPath();
    g.arc(x - s * 0.35, y, r, -0.62, 0.62);
    g.stroke();
  }
  g.restore();
}

/** Logotipo ZV como Path2D (mismo trazado que el 3D). */
let zvPath2D = null;
export async function zvPath() {
  if (zvPath2D) return zvPath2D;
  const { ZV_PATH } = await import('../objects/zv-path.js');
  zvPath2D = new Path2D(ZV_PATH);
  return zvPath2D;
}
export function drawZV(g, path, x, y, w, color) {
  // viewBox 41 244 1039 593
  const s = w / 1039;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.translate(-41, -244);
  g.fillStyle = color;
  g.fill(path, 'evenodd');
  g.restore();
}

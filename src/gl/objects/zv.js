/* El monograma ZV en 3D: el trazado real del logo extruido con bisel, en oro.
   Coreografía (P = progreso del ACT):
   - dormido y oscuro, asomando por abajo (el título pasa por DETRÁS)
   - ~0.52–0.80 se enciende: el estudio gira y un brillo barre la superficie
   - ~0.60–0.82 sube al centro y se reduce
   - ~0.88–0.97 se funde hacia arriba para dar paso a "Nuestros servicios" */
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { ZV_PATH, ZV_VIEWBOX } from './zv-path.js';
import { gold } from '../materials.js';
import { ease, lerp, range, smooth } from '../../core/util.js';

/** Ramer–Douglas–Peucker sobre un contorno cerrado. */
function simplify(pts, eps) {
  const clean = pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 0.05);
  if (clean.length > 2 && clean[0].distanceTo(clean[clean.length - 1]) < 0.05) clean.pop();
  const keep = new Uint8Array(clean.length);
  const rdp = (a, b) => {
    const A = clean[a], B = clean[b];
    const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
    let best = -1, bi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((clean[i].x - A.x) * dy - (clean[i].y - A.y) * dx) / L;
      if (d > best) { best = d; bi = i; }
    }
    if (best > eps) { keep[bi] = 1; rdp(a, bi); rdp(bi, b); }
  };
  // partir el contorno cerrado por el punto más lejano al primero
  let far = 0, fd = 0;
  clean.forEach((p, i) => { const d = p.distanceTo(clean[0]); if (d > fd) { fd = d; far = i; } });
  keep[0] = keep[far] = 1;
  rdp(0, far);
  clean.push(clean[0]);
  rdp(far, clean.length - 1);
  clean.pop();
  return clean.filter((_, i) => keep[i]);
}

export function zvGeometry({ depth = 80, bevel = 7, bevelThickness = 12, segments = 6 } = {}) {
  const [x, y, w, h] = ZV_VIEWBOX;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}"><path d="${ZV_PATH}"/></svg>`;
  const data = new SVGLoader().parse(svg);
  // El trazado es un calco con micro-ondulaciones: el bisel las delataría como
  // "dientes". Se remuestrea y se simplifica (RDP) → rectas limpias, curvas suaves.
  const shapes = data.paths.flatMap((p) => SVGLoader.createShapes(p)).map((sh) => {
    const out = new THREE.Shape(simplify(sh.getPoints(6), 0.9));
    out.holes = sh.holes.map((h) => new THREE.Path(simplify(h.getPoints(6), 0.9)));
    return out;
  });
  let geo = new THREE.ExtrudeGeometry(shapes, {
    depth, bevelEnabled: true, bevelThickness, bevelSize: bevel, bevelSegments: segments, curveSegments: 1,
  });
  geo.rotateX(Math.PI);                       // SVG va con y hacia abajo (girar conserva el sentido de las caras)
  geo.computeBoundingBox();
  const c = new THREE.Vector3();
  geo.boundingBox.getCenter(c);
  geo.translate(-c.x, -c.y, -c.z);
  const s = 1 / (geo.boundingBox.max.x - geo.boundingBox.min.x);
  geo.scale(s, s, s);                          // ancho = 1
  geo = toCreasedNormals(geo, THREE.MathUtils.degToRad(35));
  // Las caras frontales/traseras se quedan perfectamente planas (espejo limpio).
  const n = geo.attributes.normal, p = geo.attributes.position;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), fn = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); d.fromBufferAttribute(p, i + 2);
    fn.subVectors(d, b).cross(a.clone().sub(b)).normalize();
    if (Math.abs(fn.z) > 0.999) for (let k = 0; k < 3; k++) n.setXYZ(i + k, 0, 0, Math.sign(fn.z));
  }
  return geo;
}

export function createZV() {
  const scene = new THREE.Scene();
  const mat = gold({ roughness: 0.16, amp: 0.14, scale: 5 });
  const mesh = new THREE.Mesh(zvGeometry(), mat);
  const pivot = new THREE.Group();
  pivot.add(mesh);
  scene.add(pivot);

  const key = new THREE.DirectionalLight(0xfff1dc, 0);
  key.position.set(-0.6, 0.9, 1);
  const rim = new THREE.DirectionalLight(0xffd59a, 1.2);
  rim.position.set(1, 0.4, -0.6);
  scene.add(key, rim);

  const dark = new THREE.Color().setRGB(0.32, 0.22, 0.12);
  const lit = mat.color.clone();

  return {
    scene,
    margin: 0.05,
    update(P, ctx, dt, st) {
      const vw = ctx.W;
      const vh = st.rect.height || ctx.vh;
      const m = ctx.mobile;
      const ptr = ctx.pointer || { x: 0, y: 0 };

      const w0 = m ? vw * 1.04 : Math.min(vw * 0.62, vh * 1.18);
      const w1 = m ? vw * 0.8 : Math.min(vw * 0.4, vh * 0.66);
      const yA = (m ? 0.66 : 0.62) * vh + 0.5 * 0.571 * w0;   // asoma: borde superior al ~62 %
      const yB = (m ? 0.37 : 0.40) * vh;

      const rise = ease.inOut(range(P, 0.6, 0.82));
      const ign = smooth(range(P, 0.5, 0.8));
      const out = ease.inOut(range(P, 0.88, 0.97));

      let w = lerp(w0, w1, rise) * (1 - 0.4 * out);
      let ys = lerp(yA, yB, rise) - out * 0.16 * vh;
      pivot.position.set(0, vh / 2 - ys, 0);
      pivot.scale.setScalar(w);
      pivot.rotation.x = lerp(-0.2, 0.05, rise) + ptr.y * 0.07;
      pivot.rotation.y = lerp(0.28, -0.1, rise) + ptr.x * 0.14;

      scene.environmentIntensity = lerp(0.22, 1.0, ign) * (1 - out * 0.5);
      scene.environmentRotation.y = lerp(-1.1, 0.35, ign) + ptr.x * 0.25;
      key.intensity = lerp(0, 1.4, ign);
      rim.intensity = lerp(1.6, 0.8, ign);
      mat.color.copy(dark).lerp(lit, ign);
      mat.roughness = lerp(0.3, 0.17, ign);

      const fade = 1 - out;
      mat.transparent = fade < 0.999;
      mat.opacity = fade;
      return fade > 0.005;
    },
  };
}

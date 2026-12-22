/* Manos doradas: piden la malla al worker (SDF → surface nets) y le añaden un
   antebrazo cilíndrico largo para que el brazo entre siempre desde fuera de
   pantalla. Si no hay Worker, se calcula aquí mismo. */
import * as THREE from 'three';
import { isMobile } from '../core/util.js';

let worker = null;
let seq = 0;
const pending = new Map();
const cache = new Map();

function getWorker() {
  if (worker !== null) return worker;
  try {
    const base = window.__zvBase || new URL('/js/', location.href).href;
    worker = new Worker(new URL('sdf-worker.js', base), { type: 'module' });
    worker.onmessage = (e) => { pending.get(e.data.id)?.(e.data); pending.delete(e.data.id); };
    worker.onerror = () => { worker = false; };
  } catch { worker = false; }
  return worker;
}

async function requestMesh(pose, over, cell) {
  const w = getWorker();
  if (w) {
    const id = ++seq;
    return new Promise((res) => { pending.set(id, res); w.postMessage({ id, pose, over, cell }); });
  }
  const [{ buildHand, makePose }, { meshSDF }] = await Promise.all([import('./sdf/hand.js'), import('./sdf/mesher.js')]);
  const h = buildHand(makePose(pose, over));
  return { ...meshSDF(h.sdf, h.bounds, cell), forearm: h.forearm };
}

/** Devuelve un THREE.Group con la mano (marco local de hand.js). */
export async function createHand(pose, over = {}, material) {
  const cell = isMobile() ? 0.03 : 0.022;
  const key = JSON.stringify([pose, over, cell]);
  if (!cache.has(key)) cache.set(key, requestMesh(pose, over, cell));
  const m = await cache.get(key);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(m.position, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3));
  geo.setIndex(new THREE.BufferAttribute(m.index, 1));
  geo.computeBoundingSphere();

  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, material));

  // antebrazo: continúa el corte plano del SDF hacia fuera (sección elíptica)
  const f = m.forearm;
  const L = 7;
  const cyl = new THREE.CylinderGeometry(f.r1 * 0.996, f.r1 * 1.22, L, 48, 8, true);
  cyl.translate(0, -L / 2, 0);                     // de y=0 hacia -y
  cyl.scale(1, 1, 1 / 1.42);
  const arm = new THREE.Mesh(cyl, material);
  // orientar el eje -Y del cilindro con la dirección del antebrazo (fdx, 0, fdz)
  const dir = new THREE.Vector3(f.dx, f.dy || 0, f.dz).normalize();
  // orientar el eje -Y del cilindro con el antebrazo y su eje "plano" (z) con la normal de la palma
  const zAxis = new THREE.Vector3(0, 0, 1).sub(dir.clone().multiplyScalar(dir.z)).normalize();
  const yAxis = dir.clone().negate();
  const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis);
  arm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
  arm.position.set(f.x + dir.x * (f.len - 0.004), dir.y * (f.len - 0.004), dir.z * (f.len - 0.004));
  g.add(arm);
  return g;
}

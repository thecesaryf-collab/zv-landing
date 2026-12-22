/* 03 · Creamos presencia — una mano de oro sube desde abajo sujetando un móvil
   de oro. En la pantalla, un perfil de redes (simulado) que cobra vida con el
   scroll: llegan notificaciones, suben los seguidores, se iluminan los "me gusta". */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createHand } from '../hands.js';
import { gold, enamel, screen, GOLD_PALE } from '../materials.js';
import { roundedRect } from './cards.js';
import { canvasTex, rr, FONT } from '../tex/canvas.js';
import { clamp, ease, lerp, range } from '../../core/util.js';

const PW = 0.62, PH = 1.3, PD = 0.075;
const SW = 0.575, SH = 1.255;

const NOTIFS = [
  { icon: 'heart', t: 'lucia.mf y 248 personas más', s: 'han indicado que les gusta tu reel' },
  { icon: 'user', t: '+128 seguidores nuevos', s: 'esta semana' },
  { icon: 'chat', t: 'Nuevo mensaje', s: '¿Tenéis hueco para una clase mañana?' },
  { icon: 'trend', t: 'Tu reel supera las 12.400 reproducciones', s: '▲ 212 % de alcance este mes' },
];

const imgs = [];
function loadFeed() {
  if (imgs.length) return;
  const base = new URL('/assets/media/', location.href);
  for (let i = 1; i <= 6; i++) {
    const im = new Image();
    im.decoding = 'async';
    im.src = new URL(`feed${i}-240.webp`, base).href;
    imgs.push(im);
  }
}

function icon(g, kind, x, y, s, col) {
  g.save(); g.translate(x, y); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = s * 0.11; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  if (kind === 'heart') {
    g.moveTo(0, s * 0.35);
    g.bezierCurveTo(-s * 0.6, -s * 0.05, -s * 0.35, -s * 0.55, 0, -s * 0.2);
    g.bezierCurveTo(s * 0.35, -s * 0.55, s * 0.6, -s * 0.05, 0, s * 0.35);
    g.fill();
  } else if (kind === 'user') {
    g.arc(0, -s * 0.15, s * 0.2, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(0, s * 0.45, s * 0.38, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  } else if (kind === 'chat') {
    g.arc(0, 0, s * 0.36, 0.6, Math.PI * 2 + 0.2); g.lineTo(s * 0.4, s * 0.42); g.closePath(); g.stroke();
  } else {
    g.moveTo(-s * 0.4, s * 0.25); g.lineTo(-s * 0.1, -s * 0.05); g.lineTo(s * 0.08, s * 0.12); g.lineTo(s * 0.4, -s * 0.25); g.stroke();
    g.beginPath(); g.moveTo(s * 0.18, -s * 0.27); g.lineTo(s * 0.42, -s * 0.27); g.lineTo(s * 0.42, -s * 0.03); g.stroke();
  }
  g.restore();
}

function drawProfile(g, w, h, q) {
  const k = w / 540;
  g.save(); g.scale(k, k); w = 540; h = h / k;
  g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, w, h);
  const cream = '#f5f5f7', mute = 'rgba(245,245,247,.62)';
  // barra de estado
  g.fillStyle = cream; g.font = `600 22px ${FONT}`; g.textAlign = 'left';
  g.fillText('9:41', 46, 52);
  g.fillRect(w - 98, 36, 42, 18);
  // cabecera
  g.font = `700 28px ${FONT}`; g.fillText('forjagym', 40, 126);
  g.fillStyle = '#3d95ef'; g.beginPath(); g.arc(176, 116, 11, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(171, 116); g.lineTo(175, 120); g.lineTo(182, 111); g.stroke();
  // avatar con anillo
  const ax = 96, ay = 230;
  const ring = g.createLinearGradient(ax - 60, ay + 60, ax + 60, ay - 60);
  ring.addColorStop(0, '#f9b233'); ring.addColorStop(0.5, '#e1306c'); ring.addColorStop(1, '#8a3ab9');
  g.fillStyle = ring; g.beginPath(); g.arc(ax, ay, 62, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#0b0b0c'; g.beginPath(); g.arc(ax, ay, 56, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e4572e'; g.beginPath(); g.arc(ax, ay, 51, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff'; g.font = `800 52px ${FONT}`; g.textAlign = 'center'; g.fillText('F', ax, ay + 18);
  // estadísticas
  const followers = Math.round(lerp(3180, 4926, ease.inOut(range(q, 0.36, 0.72))));
  const stats = [['248', 'publicaciones'], [followers.toLocaleString('es-ES'), 'seguidores'], ['180', 'seguidos']];
  stats.forEach(([n, l], i) => {
    const x = 250 + i * 106;
    g.fillStyle = cream; g.font = `700 28px ${FONT}`; g.fillText(n, x, 224);
    g.fillStyle = mute; g.font = `500 17px ${FONT}`; g.fillText(l, x, 252);
  });
  g.textAlign = 'left';
  g.fillStyle = cream; g.font = `700 22px ${FONT}`; g.fillText('Forja Gym', 40, 336);
  g.fillStyle = mute; g.font = `500 21px ${FONT}`;
  g.fillText('Entrenamiento con método en Gijón', 40, 366);
  g.fillText('🏋️ Clases reducidas · Prueba gratis', 40, 394);
  // botones
  g.fillStyle = '#d4af37'; rr(g, 40, 424, 222, 54, 14); g.fill();
  g.fillStyle = '#1a1406'; g.font = `700 22px ${FONT}`; g.textAlign = 'center'; g.fillText('Seguir', 151, 459);
  g.fillStyle = '#26262a'; rr(g, 276, 424, 222, 54, 14); g.fill();
  g.fillStyle = cream; g.fillText('Mensaje', 387, 459);
  // destacadas
  ['Clases', 'Equipo', 'Retos', 'Antes/Después'].forEach((t, i) => {
    const x = 82 + i * 126;
    g.strokeStyle = '#3a3a40'; g.lineWidth = 3; g.beginPath(); g.arc(x, 548, 40, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#1c1c20'; g.beginPath(); g.arc(x, 548, 35, 0, Math.PI * 2); g.fill();
    g.fillStyle = mute; g.font = `500 16px ${FONT}`; g.fillText(t, x, 614);
  });
  // rejilla de publicaciones
  const gy = 650, cell = (w - 4) / 3;
  for (let i = 0; i < 9; i++) {
    const x = (i % 3) * (cell + 2), y = gy + Math.floor(i / 3) * (cell + 2);
    const im = imgs[i % 6];
    if (im && im.complete && im.naturalWidth) g.drawImage(im, x, y, cell, cell);
    else { g.fillStyle = `hsl(${20 + i * 9},18%,${16 + (i % 3) * 4}%)`; g.fillRect(x, y, cell, cell); }
  }
  // "me gusta" que estalla sobre la primera publicación
  const like = range(q, 0.44, 0.54);
  if (like > 0 && like < 1) {
    g.globalAlpha = Math.sin(like * Math.PI);
    icon(g, 'heart', cell / 2, gy + cell / 2, 90 * (0.7 + ease.outBack(Math.min(1, like * 2)) * 0.5), '#fff');
    g.globalAlpha = 1;
  }

  // notificaciones que caen desde arriba
  let stackY = 80;
  const shown = NOTIFS.map((n, i) => ({ n, t: range(q, 0.4 + i * 0.07, 0.44 + i * 0.07) })).filter((o) => o.t > 0);
  if (shown.length) {
    const bg = g.createLinearGradient(0, 60, 0, 60 + Math.min(3, shown.length) * 104 + 60);
    bg.addColorStop(0, 'rgba(11,11,12,.92)'); bg.addColorStop(0.8, 'rgba(11,11,12,.85)'); bg.addColorStop(1, 'rgba(11,11,12,0)');
    g.globalAlpha = clamp(shown[0].t * 2);
    g.fillStyle = bg; g.fillRect(0, 60, w, Math.min(3, shown.length) * 104 + 60);
  }
  shown.slice(-3).reverse().forEach(({ n, t }, j) => {
    const e = ease.outBack(t, 1.2);
    const y = stackY + j * 104 - (1 - e) * 120;
    g.globalAlpha = clamp(t * 2);
    g.fillStyle = 'rgba(38,38,44,.96)'; rr(g, 22, y, w - 44, 92, 22); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = n.icon === 'heart' ? '#ff3b5c' : '#d4af37';
    rr(g, 40, y + 18, 56, 56, 16); g.fill();
    icon(g, n.icon, 68, y + 46, 34, '#fff');
    g.textAlign = 'left';
    g.fillStyle = cream; g.font = `700 20px ${FONT}`; g.fillText(n.t, 112, y + 40);
    g.fillStyle = mute; g.font = `500 18px ${FONT}`; g.fillText(n.s, 112, y + 68);
    g.fillStyle = mute; g.font = `500 15px ${FONT}`; g.textAlign = 'right'; g.fillText('ahora', w - 40, y + 38);
  });
  g.globalAlpha = 1;
  g.restore();
}

export async function createPhone() {
  loadFeed();
  const scene = new THREE.Scene();
  const handMat = gold({ roughness: 0.25, amp: 0.16, scale: 4 });
  const hand = await createHand('grip', {
    mirror: true, dev: 0.95, wrist: 0.15,
    device: { far: 0.69, front: 0.14 + PD },
    thumb: [[-0.3, 0.27, 0.07], [-0.1, 0.46, 0.17], [0.0, 0.6, 0.25], [0.1, 0.7, 0.265]],
  }, handMat);

  // teléfono
  const phone = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(PW, PH, PD, 8, 0.03), gold({ roughness: 0.15, amp: 0.08, scale: 7 }));
  phone.add(body);
  const bezel = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(PW - 0.025, PH - 0.025, 0.075), 12), enamel({ roughness: 0.15, color: 0x050505 }));
  bezel.position.z = PD / 2 + 0.0005;
  phone.add(bezel);
  const res = 540;
  const tex = canvasTex(res, Math.round(res * SH / SW));
  const sg = new THREE.ShapeGeometry(roundedRect(SW, SH, 0.065), 12);
  const uv = sg.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / SW + 0.5, uv.getY(i) / SH + 0.5);
  const scr = new THREE.Mesh(sg, screen(tex.tex));
  scr.position.z = PD / 2 + 0.001;
  phone.add(scr);
  const island = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(0.16, 0.042, 0.021), 8), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  island.position.set(0, SH / 2 - 0.05, PD / 2 + 0.002);
  phone.add(island);
  // botones laterales
  const btnMat = gold({ roughness: 0.22, color: GOLD_PALE });
  [[PW / 2 + 0.006, 0.3, 0.13], [-PW / 2 - 0.006, 0.36, 0.08], [-PW / 2 - 0.006, 0.22, 0.12]].forEach(([x, y, l]) => {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.016, l, 0.03, 2, 0.006), btnMat);
    b.position.set(x, y, 0);
    phone.add(b);
  });

  const R = new THREE.Group();
  const Rflip = new THREE.Group();
  Rflip.rotation.z = Math.PI;
  phone.position.set(0.38, -0.2, 0.14 + PD / 2);
  phone.rotation.z = Math.PI;
  Rflip.add(hand, phone);
  R.add(Rflip);
  scene.add(R);

  const key = new THREE.DirectionalLight(0xfff1dc, 1.5); key.position.set(-0.5, 0.9, 1);
  const rim = new THREE.DirectionalLight(0xffd59a, 1.3); rim.position.set(1, 0.3, -0.7);
  scene.add(key, rim);

  return {
    scene,
    update(q, ctx) {
      const W = ctx.W, m = ctx.mobile;
      const U = m ? W * 0.52 : Math.min(W * 0.26, ctx.vh * 0.5);
      R.scale.setScalar(U);
      const ptr = ctx.pointer || { x: 0, y: 0 };
      const up = ease.outQuart(range(q, 0.04, 0.42));
      const vhU = ctx.vh / U;
      // el centro del móvil (≈ -0.38, 0.2 en el rig) queda en el centro del escenario
      R.position.set((0.38 + lerp(0.5, 0, up)) * U, (lerp(-vhU - 1.6, -0.2, up)) * U, 0);
      R.rotation.set(lerp(0.45, 0.08, up) + ptr.y * 0.05, lerp(0.7, 0.28, up) + ptr.x * 0.08, lerp(-0.35, -0.08, up));
      const key = Math.round(q * 260);
      tex.draw(key + (imgs.every((i) => i.complete) ? 'i' : ''), (g, w, h) => drawProfile(g, w, h, q));
      return true;
    },
  };
}

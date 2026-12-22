/* 01 · Captamos clientes — dos manos de oro entran desde los lados de la
   pantalla: una con una tarjeta, otra con un datáfono. Se acercan con el scroll
   hasta que la tarjeta toca la pantalla del datáfono: ondas contactless y
   "Pago aceptado". Todo ligado al scroll (q 0…1 mientras el escenario cruza). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createHand } from '../hands.js';
import { gold, enamel, screen, GOLD_PALE } from '../materials.js';
import { zvGeometry } from './zv.js';
import { canvasTex, rr, waves, FONT, zvPath, drawZV } from '../tex/canvas.js';
import { clamp, ease, lerp, range } from '../../core/util.js';

export function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/* ---------------------------------------------------------------- tarjeta */
async function makeCard() {
  const W = 0.76, H = 0.48;
  const face = canvasTex(1024, 646, { srgb: false });
  const path = await zvPath();
  face.draw('card', (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    // grabado fino de guilloché (líneas finas concéntricas)
    g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(w * 0.92, h * 1.05, 120 + i * 22, 80 + i * 16, 0, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = '#5a5a5a';
    g.font = `600 64px ${FONT}`;
    g.letterSpacing = '6px';
    g.fillText('5412  7534  9821  2026', 80, 430);
    g.font = `500 34px ${FONT}`;
    g.fillStyle = '#6d6d6d';
    g.fillText('ZV CONSULTING', 80, 560);
    g.font = `500 24px ${FONT}`;
    g.fillText('VÁLIDA HASTA  12/30', 560, 560);
    waves(g, 340, 260, 66, '#6d6d6d', 0.1);
    drawZV(g, path, 800, 60, 150, '#5f5f5f');
  });
  face.tex.repeat.set(1 / W, 1 / H);
  face.tex.offset.set(0.5, 0.5);

  const mat = gold({ roughness: 0.17, amp: 0.1, scale: 9 });
  mat.map = face.tex;          // multiplica el oro: el grabado queda más oscuro
  mat.bumpMap = face.tex;
  mat.bumpScale = -1.2;

  const geo = new THREE.ExtrudeGeometry(roundedRect(W, H, 0.032), {
    depth: 0.01, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 8,
  });
  geo.translate(0, 0, -0.005);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, mat));

  // chip (pieza aparte, oro más pálido y mate)
  const chipTex = canvasTex(128, 100, { srgb: false });
  chipTex.draw('chip', (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#333'; c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, h * 0.35); c.lineTo(w * 0.32, h * 0.35); c.moveTo(0, h * 0.65); c.lineTo(w * 0.32, h * 0.65);
    c.moveTo(w, h * 0.35); c.lineTo(w * 0.68, h * 0.35); c.moveTo(w, h * 0.65); c.lineTo(w * 0.68, h * 0.65);
    c.moveTo(w * 0.32, 0); c.lineTo(w * 0.32, h); c.moveTo(w * 0.68, 0); c.lineTo(w * 0.68, h);
    c.stroke();
  });
  const chipMat = gold({ roughness: 0.3, amp: 0.05, color: GOLD_PALE });
  chipMat.bumpMap = chipTex.tex; chipMat.bumpScale = -0.8; chipMat.map = chipTex.tex;
  chipTex.tex.colorSpace = THREE.NoColorSpace;
  const chip = new THREE.Mesh(new RoundedBoxGeometry(0.105, 0.082, 0.006, 2, 0.002), chipMat);
  chip.position.set(-0.25, 0.04, 0.01);
  g.add(chip);
  return g;
}

/* --------------------------------------------------------------- datáfono */
const TW = 0.62, TH = 1.3, TD = 0.22;

function drawTerminal(g, w, h, state) {
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#15110c'); bg.addColorStop(1, '#070605');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  if (state === 0) {
    g.fillStyle = 'rgba(244,236,220,.6)'; g.font = `500 26px ${FONT}`;
    g.fillText('Importe', w / 2, 62);
    g.fillStyle = '#f4ecdc'; g.font = `700 64px ${FONT}`;
    g.fillText('49,90 €', w / 2, 132);
    waves(g, w / 2 + 10, 196, 30, '#e8c070', 0.12);
    g.fillStyle = 'rgba(244,236,220,.7)'; g.font = `500 22px ${FONT}`;
    g.fillText('Acerque la tarjeta', w / 2, 262);
  } else if (state === 1) {
    g.fillStyle = '#f4ecdc'; g.font = `600 30px ${FONT}`;
    g.fillText('Procesando…', w / 2, 150);
    g.fillStyle = '#e8c070';
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w / 2 - 30 + i * 30, 196, 8, 0, Math.PI * 2); g.fill(); }
  } else {
    g.fillStyle = '#3ecf7a';
    g.beginPath(); g.arc(w / 2, 118, 52, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#06210f'; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(w / 2 - 24, 120); g.lineTo(w / 2 - 6, 138); g.lineTo(w / 2 + 26, 100); g.stroke();
    g.fillStyle = '#f4ecdc'; g.font = `700 34px ${FONT}`;
    g.fillText('Pago aceptado', w / 2, 222);
    g.fillStyle = 'rgba(244,236,220,.6)'; g.font = `500 22px ${FONT}`;
    g.fillText('49,90 €  ·  Gracias', w / 2, 260);
  }
}

function makeTerminal() {
  const g = new THREE.Group();
  const body = gold({ roughness: 0.22, amp: 0.12, scale: 5 });
  const shell = new THREE.Mesh(new RoundedBoxGeometry(TW, TH, TD, 6, 0.07), body);
  g.add(shell);
  // empuñadura trasera
  const grip = new THREE.Mesh(new RoundedBoxGeometry(TW * 0.9, TH * 0.42, TD * 0.5, 5, 0.08), body);
  grip.position.set(0, -TH * 0.26, -TD * 0.42);
  g.add(grip);

  // pantalla con marco esmaltado
  const scr = canvasTex(400, 300);
  const frame = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.4, 0.02, 3, 0.008), enamel({ roughness: 0.2 }));
  frame.position.set(0, 0.34, TD / 2 - 0.004);
  g.add(frame);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.47, 0.3525), screen(scr.tex));
  panel.position.set(0, 0.34, TD / 2 + 0.0065);
  g.add(panel);

  // teclado: 12 teclas + 3 de función (instanciadas = 1 llamada de dibujo)
  const keyMat = gold({ roughness: 0.28, amp: 0.08, color: GOLD_PALE });
  const keyGeo = new RoundedBoxGeometry(0.135, 0.075, 0.03, 2, 0.014);
  const keys = new THREE.InstancedMesh(keyGeo, keyMat, 15);
  const m = new THREE.Matrix4();
  let n = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
    m.makeTranslation((c - 1) * 0.165, 0.03 - r * 0.105, TD / 2 + 0.01);
    keys.setMatrixAt(n++, m);
  }
  g.add(keys);
  // serigrafía de las teclas (un plano transparente justo sobre ellas)
  const PW = 0.5, PH = 0.525, PCY = -0.18;
  const lab = canvasTex(400, 420);
  const toC = (X, Y, w, h) => [(X / PW + 0.5) * w, (0.5 - (Y - PCY) / PH) * h];
  lab.draw('k', (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = 'rgba(52,32,12,.88)'; c.font = `700 34px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].forEach((t, i) => {
      const [x, y] = toC(((i % 3) - 1) * 0.165, 0.03 - Math.floor(i / 3) * 0.105, w, h);
      c.fillText(t, x, y + 2);
    });
    ['#c8302c', '#e5b62c', '#2f9e56'].forEach((col, i) => {
      const [x, y] = toC((i - 1) * 0.165, 0.03 - 4 * 0.105, w, h);
      c.fillStyle = col; rr(c, x - 26, y - 9, 52, 18, 9); c.fill();
    });
  });
  const labels = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: lab.tex, transparent: true, depthWrite: false }));
  labels.position.set(0, PCY, TD / 2 + 0.0255);
  g.add(labels);

  // ranura de impresora arriba
  const slot = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.02, 0.06, 2, 0.008), enamel());
  slot.position.set(0, TH / 2 - 0.006, -0.02);
  g.add(slot);
  return { group: g, screenTex: scr };
}

/* ---------------------------------------------------------------- escena */
export async function createCards() {
  const scene = new THREE.Scene();
  const handMat = gold({ roughness: 0.25, amp: 0.16, scale: 4 });

  const [cardHand, termHand, card] = await Promise.all([
    createHand('card', {}, handMat),
    createHand('grip', { mirror: true, device: { far: 0.69, front: 0.14 + TD } , thumb: [[-0.3, 0.27, 0.07], [-0.1, 0.48, 0.22], [0.0, 0.64, 0.36], [0.1, 0.74, 0.43]] }, handMat),
    makeCard(),
  ]);
  const term = makeTerminal();

  // Rig izquierdo: mano (dorso a cámara) + tarjeta entre los dedos
  const L = new THREE.Group();
  const Lflip = new THREE.Group();
  Lflip.rotation.x = Math.PI;
  card.position.set(0.9, 0.02, 0.128);
  card.rotation.x = Math.PI;
  Lflip.add(cardHand, card);
  L.add(Lflip);

  // Rig derecho: mano (espejo) agarrando el datáfono por detrás
  const R = new THREE.Group();
  const Rflip = new THREE.Group();
  Rflip.rotation.z = Math.PI;
  term.group.position.set(0.38, -0.25, 0.14 + TD / 2);
  term.group.rotation.z = Math.PI;
  Rflip.add(termHand, term.group);
  R.add(Rflip);

  // ondas contactless
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const rings = [0, 1, 2].map(() => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.215, 64), ringMat.clone());
    scene.add(r);
    return r;
  });

  const rig = new THREE.Group();
  rig.add(L, R);
  scene.add(rig);

  const key = new THREE.DirectionalLight(0xfff1dc, 1.6); key.position.set(-0.4, 0.8, 1);
  const rim = new THREE.DirectionalLight(0xffd59a, 1.4); rim.position.set(1, 0.6, -0.8);
  scene.add(key, rim);
  scene.environmentIntensity = 1.0;

  const tmp = new THREE.Vector3();
  return {
    scene,
    update(q, ctx) {
      const W = ctx.W, m = ctx.mobile;
      const U = m ? W * 0.3 : Math.min(W * 0.2, ctx.vh * 0.34);
      rig.scale.setScalar(U);
      const edge = W / 2 / U;                       // borde de pantalla en unidades de mano

      const inT = ease.outQuart(range(q, 0.1, 0.46));
      const tap = range(q, 0.44, 0.5);
      const dip = Math.sin(tap * Math.PI) * 0.06;
      const back = ease.inOut(range(q, 0.5, 0.6));       // tras el pago, la tarjeta se retira y deja ver la pantalla
      const ptr = ctx.pointer || { x: 0, y: 0 };

      // posiciones finales (unidades de mano, respecto al centro del escenario)
      const Rx = m ? 0.7 : 0.95, Ry = m ? -0.6 : -0.55;
      R.position.set(lerp(edge + 1.9, Rx, inT), Ry + (1 - inT) * -0.25, 0);
      R.rotation.set(0, lerp(-0.35, -0.12, inT) + ptr.x * 0.06, lerp(-0.22, 0.04, inT));

      const Lx = (m ? -0.98 : -1.08) - back * 0.42, Ly = (m ? 0.1 : 0.16) + back * 0.12;
      L.position.set(lerp(-edge - 2.2, Lx, inT), Ly + (1 - inT) * 0.3 - dip, 0.55 + dip * 2);
      L.rotation.set(lerp(0.25, 0.12, inT) + ptr.y * 0.04, lerp(0.5, 0.16, inT) + ptr.x * 0.06, lerp(0.18, -0.1, inT));

      // pantalla del datáfono
      const st = q < 0.46 ? 0 : q < 0.5 ? 1 : 2;
      term.screenTex.draw(st, (g, w, h) => drawTerminal(g, w, h, st));

      // ondas desde el punto de contacto (centro de la pantalla del datáfono)
      rig.updateMatrixWorld(true);
      term.group.localToWorld(tmp.set(0, 0.34, TD / 2 + 0.03));
      rings.forEach((r, i) => {
        const t = range(q, 0.47 + i * 0.035, 0.6 + i * 0.035);
        r.position.copy(tmp);
        r.position.z += 0.25 * U;
        r.scale.setScalar(U * (0.6 + t * 2.2));
        r.material.opacity = t > 0 && t < 1 ? Math.sin(t * Math.PI) * 0.4 : 0;
      });
      return true;
    },
  };
}

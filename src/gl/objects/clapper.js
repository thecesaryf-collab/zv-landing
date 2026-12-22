/* 02 · Diseñamos imagen — una claqueta de oro sube desde abajo, abre el brazo
   y da el golpe ("clac"): sacudida, destello y chispas. Ligada al scroll. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gold, GOLD_PALE } from '../materials.js';
import { canvasTex, FONT } from '../tex/canvas.js';
import { ease, lerp, range } from '../../core/util.js';

const BW = 1.6, BH = 1.18, BD = 0.07;   // tablero
const AH = 0.17, AD = 0.075;            // brazos

function stripes(flip) {
  const t = canvasTex(1024, 128, { srgb: false });
  t.draw('s', (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#111';
    const n = 7, sw = w / n;
    for (let i = -1; i < n + 1; i++) {
      const x = i * sw;
      g.beginPath();
      if (flip) { g.moveTo(x, 0); g.lineTo(x + sw * 0.5, 0); g.lineTo(x + sw * 0.5 + h * 0.9, h); g.lineTo(x + h * 0.9, h); }
      else { g.moveTo(x + h * 0.9, 0); g.lineTo(x + sw * 0.5 + h * 0.9, 0); g.lineTo(x + sw * 0.5, h); g.lineTo(x, h); }
      g.closePath(); g.fill();
    }
  });
  return t.tex;
}

function boardTex() {
  const t = canvasTex(1024, 760, { srgb: false });
  t.draw('b', (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#555'; g.lineWidth = 6;
    const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const M = 46;
    g.strokeRect(M, M, w - 2 * M, h - 2 * M);
    line(M, 230, w - M, 230); line(M, 430, w - M, 430); line(M, 590, w - M, 590);
    line(w / 3, 230, w / 3, 430); line((2 * w) / 3, 230, (2 * w) / 3, 430); line(w / 2, 430, w / 2, 590);
    g.fillStyle = '#5c5c5c';
    g.font = `600 30px ${FONT}`;
    const lab = (s, x, y) => g.fillText(s, x, y);
    lab('PRODUCCIÓN', M + 24, M + 46);
    lab('ESCENA', M + 24, 274); lab('TOMA', w / 3 + 24, 274); lab('ROLLO', (2 * w) / 3 + 24, 274);
    lab('DIRECCIÓN', M + 24, 472); lab('CÁMARA', w / 2 + 24, 472);
    lab('FECHA', M + 24, 632);
    g.fillStyle = '#3c3c3c';
    g.font = `700 96px ${FONT}`;
    g.fillText('ZV CONSULTING', M + 24, 182);
    g.font = `700 110px ${FONT}`;
    g.fillText('01', M + 60, 400); g.fillText('03', w / 3 + 60, 400); g.fillText('A', (2 * w) / 3 + 60, 400);
    g.font = `600 52px ${FONT}`;
    g.fillText('Tu marca', M + 60, 560); g.fillText('4K · 50p', w / 2 + 60, 560);
    g.fillText('2026', M + 220, 650);
  });
  return t.tex;
}

export function createClapper() {
  const scene = new THREE.Scene();
  const rig = new THREE.Group();
  scene.add(rig);

  const tilt = new THREE.Group();          // inclinación general
  rig.add(tilt);

  // tablero con campos grabados
  const bt = boardTex();
  const boardMat = gold({ roughness: 0.2, amp: 0.14, scale: 4 });
  boardMat.map = bt; boardMat.bumpMap = bt; boardMat.bumpScale = -1.4;
  const board = new THREE.Mesh(new RoundedBoxGeometry(BW, BH, BD, 4, 0.03), boardMat);
  tilt.add(board);

  // barra fija (sobre el tablero) y brazo articulado
  const barMat = gold({ roughness: 0.16, amp: 0.08, scale: 6 });
  barMat.map = stripes(false);
  const bar = new THREE.Mesh(new RoundedBoxGeometry(BW, AH, AD, 3, 0.02), barMat);
  bar.position.set(0, BH / 2 + AH / 2 + 0.005, 0.005);
  tilt.add(bar);

  const hinge = new THREE.Group();          // pivote en el extremo izquierdo
  hinge.position.set(-BW / 2 + 0.03, BH / 2 + AH + 0.012, 0.005);
  tilt.add(hinge);
  const armMat = gold({ roughness: 0.16, amp: 0.08, scale: 6 });
  armMat.map = stripes(true);
  const arm = new THREE.Mesh(new RoundedBoxGeometry(BW, AH, AD, 3, 0.02), armMat);
  arm.position.set(BW / 2 - 0.03, AH / 2, 0);
  hinge.add(arm);

  // bisagra: cilindro + tornillos
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, AD + 0.05, 24), gold({ roughness: 0.3, color: GOLD_PALE }));
  pin.rotation.x = Math.PI / 2;
  pin.position.copy(hinge.position);
  tilt.add(pin);

  // chispas del golpe
  const N = 46;
  const dirs = new Float32Array(N * 3);
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = (Math.random() - 0.5) * Math.PI * 1.1 + Math.PI / 2;
    const sp = 0.8 + Math.random() * 1.6;
    dirs[i * 3] = Math.cos(a) * sp * (0.6 + Math.random());
    dirs[i * 3 + 1] = Math.sin(a) * sp;
    dirs[i * 3 + 2] = (Math.random() - 0.3) * 0.8;
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sparkMat = new THREE.PointsMaterial({
    color: 0xffd9a0, size: 7, sizeAttenuation: false, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, map: dotTex(),
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  tilt.add(sparks);

  const key = new THREE.DirectionalLight(0xfff1dc, 1.4); key.position.set(-0.5, 1, 1);
  const flash = new THREE.PointLight(0xffe2b0, 0, 0, 0);
  flash.position.set(0.4, 1.2, 1.2);
  scene.add(key, flash);

  return {
    scene,
    update(q, ctx) {
      const W = ctx.W, m = ctx.mobile;
      const U = m ? W * 0.5 : Math.min(W * 0.27, ctx.vh * 0.42);
      rig.scale.setScalar(U);
      const ptr = ctx.pointer || { x: 0, y: 0 };

      const up = ease.outQuart(range(q, 0.04, 0.4));
      const open = ease.inOut(range(q, 0.3, 0.46));
      const snap = ease.in(range(q, 0.5, 0.53));
      const bounce = range(q, 0.53, 0.6);
      const hit = range(q, 0.53, 0.68);

      const vhU = ctx.vh / U;
      rig.position.y = lerp(-vhU * 0.95 - 1.2, 0, up) * U;
      tilt.rotation.set(lerp(0.5, 0.08, up) + ptr.y * 0.05, lerp(-0.6, -0.2, up) + ptr.x * 0.1, lerp(-0.35, -0.12, up));

      let ang = 0.4 * open * (1 - snap);
      if (bounce > 0 && bounce < 1) ang += Math.sin(bounce * Math.PI) * 0.07 * (1 - bounce);
      hinge.rotation.z = ang;

      // golpe: sacudida + destello + chispas
      const shake = hit > 0 && hit < 1 ? Math.sin(hit * 40) * (1 - hit) * 0.02 : 0;
      tilt.position.set(shake, -Math.abs(shake) * 0.6, 0);
      flash.intensity = hit > 0 && hit < 1 ? Math.pow(1 - hit, 2) * 6 : 0;
      const sp = hit > 0 && hit < 1 ? ease.out(hit) : 0;
      const ox = BW / 2 - 0.1, oy = BH / 2 + AH;
      for (let i = 0; i < N; i++) {
        pos[i * 3] = ox + dirs[i * 3] * sp * 0.9;
        pos[i * 3 + 1] = oy + dirs[i * 3 + 1] * sp * 0.9 - sp * sp * 0.6;
        pos[i * 3 + 2] = 0.1 + dirs[i * 3 + 2] * sp;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      sparkMat.opacity = hit > 0 && hit < 1 ? (1 - hit) * 0.95 : 0;
      sparkMat.size = (m ? 7 : 11) * (1 - hit * 0.5);
      return true;
    },
  };
}

function dotTex() {
  const t = canvasTex(64, 64);
  t.draw('d', (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,220,150,.8)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  return t.tex;
}

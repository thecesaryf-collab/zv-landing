/* 04 · Digitalizamos procesos — un portátil de oro sube cerrado (ZV en relieve
   en la tapa), se abre y la pantalla arranca un CRM a medida de ZV: KPIs que
   cuentan, una gráfica que se dibuja, un cliente que pasa a "Cerrado" y una
   automatización que avisa. Todo al ritmo del scroll. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gold, enamel, screen, GOLD_PALE } from '../materials.js';
import { zvGeometry } from './zv.js';
import { canvasTex, rr, FONT, zvPath, drawZV } from '../tex/canvas.js';
import { clamp, ease, lerp, range } from '../../core/util.js';

const BW = 3.0, BD = 2.05, BT = 0.1, LT = 0.06, LD = 2.0;

function drawCRM(g, w, h, q, path) {
  const k = w / 1280;
  g.save(); g.scale(k, k); w = 1280; h = 800;
  const boot = range(q, 0.44, 0.5), ui = range(q, 0.5, 0.56);
  g.fillStyle = '#0c0b0a'; g.fillRect(0, 0, w, h);
  if (ui < 1) {
    // arranque: logo ZV
    g.globalAlpha = Math.sin(boot * Math.PI * 0.999) * (1 - ui) + (boot >= 1 ? 1 - ui : 0) * 0;
    g.globalAlpha = clamp(boot * 1.6) * (1 - ui);
    drawZV(g, path, w / 2 - 110, h / 2 - 80, 220, '#d4af37');
    g.fillStyle = 'rgba(245,240,230,.5)'; g.font = `500 22px ${FONT}`; g.textAlign = 'center';
    g.fillText('ZV CRM', w / 2, h / 2 + 90);
    g.globalAlpha = 1;
  }
  if (ui > 0) {
    g.globalAlpha = ui;
    const gold = '#d4af37', cream = '#f5f0e6', mute = 'rgba(245,240,230,.55)', panel = '#17150f', line = 'rgba(255,255,255,.07)';
    // barra lateral
    g.fillStyle = '#100f0c'; g.fillRect(0, 0, 92, h);
    drawZV(g, path, 22, 28, 48, gold);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i === 0 ? 'rgba(212,175,55,.16)' : 'transparent';
      rr(g, 20, 110 + i * 70, 52, 52, 14); g.fill();
      g.fillStyle = i === 0 ? gold : 'rgba(245,240,230,.35)';
      rr(g, 36, 126 + i * 70, 20, 20, 5); g.fill();
    }
    // cabecera
    g.textAlign = 'left';
    g.fillStyle = cream; g.font = `700 34px ${FONT}`; g.fillText('Buenos días, Laura', 128, 70);
    g.fillStyle = mute; g.font = `500 19px ${FONT}`; g.fillText('Tu negocio, hoy · todo en un solo panel', 128, 102);
    g.fillStyle = 'rgba(62,207,122,.14)'; rr(g, w - 330, 44, 290, 44, 22); g.fill();
    g.fillStyle = '#3ecf7a'; g.beginPath(); g.arc(w - 306, 66, 6, 0, 7); g.fill();
    g.font = `600 18px ${FONT}`; g.fillText('Automatizaciones activas', w - 290, 72);

    // KPIs que cuentan
    const kp = ease.out(range(q, 0.54, 0.7));
    const kpis = [
      ['Nuevos contactos', Math.round(48 * kp), '+12 %'],
      ['Citas esta semana', Math.round(23 * kp), '+8 %'],
      ['Ventas del mes', `${Math.round(18420 * kp).toLocaleString('es-ES')} €`, '+21 %'],
      ['Tasa de cierre', `${Math.round(32 * kp)} %`, '+4 pts'],
    ];
    kpis.forEach(([l, v, d], i) => {
      const x = 128 + i * 282;
      g.fillStyle = panel; rr(g, x, 132, 262, 132, 20); g.fill();
      g.strokeStyle = line; g.lineWidth = 2; g.stroke();
      g.fillStyle = mute; g.font = `500 18px ${FONT}`; g.fillText(l, x + 22, 170);
      g.fillStyle = cream; g.font = `700 40px ${FONT}`; g.fillText(String(v), x + 22, 222);
      g.fillStyle = '#3ecf7a'; g.font = `600 17px ${FONT}`; g.fillText('▲ ' + d, x + 22, 250);
    });

    // gráfica de ingresos que se dibuja
    const cx = 128, cy = 290, cw = 690, ch = 300;
    g.fillStyle = panel; rr(g, cx, cy, cw, ch, 20); g.fill(); g.strokeStyle = line; g.stroke();
    g.fillStyle = cream; g.font = `700 22px ${FONT}`; g.fillText('Ingresos', cx + 24, cy + 40);
    g.fillStyle = mute; g.font = `500 16px ${FONT}`; g.fillText('últimos 6 meses', cx + 128, cy + 40);
    const pts = [0.2, 0.28, 0.25, 0.42, 0.4, 0.55, 0.52, 0.68, 0.74, 0.9];
    const draw = ease.inOut(range(q, 0.56, 0.76));
    const X = (i) => cx + 30 + (i / (pts.length - 1)) * (cw - 60);
    const Y = (v) => cy + ch - 34 - v * (ch - 100);
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx + 24, cy + 90 + i * 55); g.lineTo(cx + cw - 24, cy + 90 + i * 55); g.stroke(); }
    const n = draw * (pts.length - 1);
    const grad = g.createLinearGradient(0, cy + 60, 0, cy + ch);
    grad.addColorStop(0, 'rgba(212,175,55,.32)'); grad.addColorStop(1, 'rgba(212,175,55,0)');
    g.beginPath(); g.moveTo(X(0), Y(pts[0]));
    for (let i = 1; i <= Math.floor(n); i++) g.lineTo(X(i), Y(pts[i]));
    const fi = Math.floor(n), fr = n - fi;
    let ex = X(fi), ey = Y(pts[fi]);
    if (fi < pts.length - 1) { ex = lerp(X(fi), X(fi + 1), fr); ey = lerp(Y(pts[fi]), Y(pts[fi + 1]), fr); g.lineTo(ex, ey); }
    g.lineTo(ex, cy + ch - 20); g.lineTo(X(0), cy + ch - 20); g.closePath(); g.fillStyle = grad; g.fill();
    g.beginPath(); g.moveTo(X(0), Y(pts[0]));
    for (let i = 1; i <= fi; i++) g.lineTo(X(i), Y(pts[i]));
    g.lineTo(ex, ey);
    g.strokeStyle = gold; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke();
    if (draw > 0) { g.fillStyle = gold; g.beginPath(); g.arc(ex, ey, 8, 0, 7); g.fill(); }

    // agenda de hoy
    const ax = 840, aw = 312;
    g.fillStyle = panel; rr(g, ax, cy, aw, ch, 20); g.fill(); g.strokeStyle = line; g.stroke();
    g.fillStyle = cream; g.font = `700 22px ${FONT}`; g.fillText('Hoy', ax + 24, cy + 40);
    [['09:30', 'Javier Ruiz'], ['10:45', 'Marta Gómez'], ['12:00', 'Sergio Álvarez'], ['16:30', 'Paula Iglesias']].forEach(([t, nm], i) => {
      const yy = cy + 86 + i * 52;
      const on = range(q, 0.58 + i * 0.025, 0.6 + i * 0.025);
      g.globalAlpha = ui * (0.3 + on * 0.7);
      g.fillStyle = gold; g.font = `600 18px ${FONT}`; g.fillText(t, ax + 24, yy);
      g.fillStyle = cream; g.font = `500 19px ${FONT}`; g.fillText(nm, ax + 96, yy);
      g.fillStyle = 'rgba(62,207,122,.9)'; g.beginPath(); g.arc(ax + aw - 30, yy - 6, 6, 0, 7); g.fill();
    });
    g.globalAlpha = ui;

    // embudo: una oportunidad pasa a "Cerrado"
    const by = 612, bh = 160;
    const cols = ['Nuevos', 'Contactados', 'Propuesta', 'Cerrados'];
    cols.forEach((c, i) => {
      const x = 128 + i * 258;
      g.fillStyle = panel; rr(g, x, by, 244, bh, 18); g.fill(); g.strokeStyle = line; g.stroke();
      g.fillStyle = mute; g.font = `600 16px ${FONT}`; g.fillText(c.toUpperCase(), x + 18, by + 30);
    });
    const mv = ease.inOut(range(q, 0.68, 0.8));
    const dx = lerp(128 + 2 * 258 + 16, 128 + 3 * 258 + 16, mv);
    g.fillStyle = mv >= 1 ? 'rgba(62,207,122,.16)' : '#24211a';
    rr(g, dx, by + 48, 212, 90, 14); g.fill();
    if (mv >= 1) { g.strokeStyle = 'rgba(62,207,122,.6)'; g.lineWidth = 2; g.stroke(); }
    g.fillStyle = cream; g.font = `700 19px ${FONT}`; g.fillText('Carlos Fernández', dx + 16, by + 82);
    g.fillStyle = mv >= 1 ? '#3ecf7a' : gold; g.font = `700 18px ${FONT}`; g.fillText('Plan anual · 540 €', dx + 16, by + 114);
    g.fillStyle = '#24211a';
    rr(g, 128 + 16, by + 48, 212, 90, 14); g.fill();
    rr(g, 128 + 258 + 16, by + 48, 212, 90, 14); g.fill();
    g.fillStyle = 'rgba(245,240,230,.4)'; g.font = `600 17px ${FONT}`;
    g.fillText('Lucía Menéndez', 128 + 32, by + 82); g.fillText('Andrea Prieto', 128 + 258 + 32, by + 82);

    // aviso de automatización
    const toast = range(q, 0.74, 0.78);
    if (toast > 0) {
      const ty = lerp(h + 10, h - 96, ease.outBack(toast, 1.1));
      g.globalAlpha = ui * toast;
      g.fillStyle = 'rgba(30,28,22,.98)'; rr(g, w - 480, ty, 440, 72, 18); g.fill();
      g.strokeStyle = 'rgba(212,175,55,.35)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = gold; g.beginPath(); g.arc(w - 444, ty + 36, 16, 0, 7); g.fill();
      g.fillStyle = '#16130a'; g.font = `800 20px ${FONT}`; g.textAlign = 'center'; g.fillText('✓', w - 444, ty + 43);
      g.textAlign = 'left'; g.fillStyle = cream; g.font = `600 18px ${FONT}`;
      g.fillText('WhatsApp de bienvenida enviado', w - 414, ty + 32);
      g.fillStyle = mute; g.font = `500 16px ${FONT}`; g.fillText('Automático · hace un momento', w - 414, ty + 56);
    }
    g.globalAlpha = 1;
  }
  g.restore();
}

export async function createLaptop() {
  const path = await zvPath();
  const scene = new THREE.Scene();
  const rig = new THREE.Group();
  scene.add(rig);
  const tilt = new THREE.Group();
  rig.add(tilt);

  const shellMat = gold({ roughness: 0.2, amp: 0.06, scale: 3 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(BW, BT, BD, 5, 0.045), shellMat);
  tilt.add(base);

  // teclado (instanciado) + reposamuñecas
  const keyMat = gold({ roughness: 0.3, amp: 0.06, color: GOLD_PALE });
  const well = new THREE.Mesh(new RoundedBoxGeometry(2.62, 0.02, 1.02, 2, 0.008), enamel({ roughness: 0.4, color: 0x1a140c }));
  well.position.set(0, BT / 2 - 0.005, -0.38);
  tilt.add(well);
  const rows = [14, 14, 14, 13, 12, 11];
  const keyGeo = new RoundedBoxGeometry(1, 1, 1, 2, 0.12);
  const total = rows.reduce((a, b) => a + b, 0);
  const keys = new THREE.InstancedMesh(keyGeo, keyMat, total);
  const m4 = new THREE.Matrix4(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), quat = new THREE.Quaternion();
  let n = 0;
  rows.forEach((cnt, r) => {
    const kw = 2.52 / cnt;
    for (let c = 0; c < cnt; c++) {
      let w = kw - 0.03;
      let x = -1.26 + kw * (c + 0.5);
      if (r === 5 && c === 5) w = kw * 3;
      pos.set(x, BT / 2 + 0.012, -0.84 + r * 0.165);
      sc.set(r === 5 && c > 5 ? (kw - 0.03) : w, 0.022, r === 0 ? 0.09 : 0.14);
      m4.compose(pos, quat, sc);
      keys.setMatrixAt(n++, m4);
    }
  });
  keys.count = n;
  tilt.add(keys);
  const pad = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.01, 0.66, 2, 0.004), gold({ roughness: 0.42, amp: 0.05, color: GOLD_PALE }));
  pad.position.set(0, BT / 2 + 0.001, 0.56);
  tilt.add(pad);

  // tapa (pivote en la bisagra)
  const hinge = new THREE.Group();
  hinge.position.set(0, BT / 2 + 0.004, -BD / 2 + 0.03);
  tilt.add(hinge);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(BW, LT, LD, 5, 0.028), shellMat);
  lid.position.set(0, LT / 2, LD / 2);
  hinge.add(lid);
  // pantalla (en la cara interior de la tapa) + marco negro
  const bez = new THREE.Mesh(new THREE.PlaneGeometry(BW - 0.08, LD - 0.08), enamel({ roughness: 0.12, color: 0x050505 }));
  bez.rotation.x = Math.PI / 2;
  bez.position.set(0, -0.0015, LD / 2);
  hinge.add(bez);
  const tex = canvasTex(1280, 800);
  const scrMat = screen(tex.tex);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.72, 1.7), scrMat);
  scr.rotation.x = Math.PI / 2;
  scr.position.set(0, -0.003, LD / 2 + 0.06);
  hinge.add(scr);
  // ZV en relieve en el exterior de la tapa
  const logo = new THREE.Mesh(zvGeometry({ depth: 40, bevel: 5, bevelThickness: 8, segments: 3 }), gold({ roughness: 0.12, amp: 0.05, color: GOLD_PALE }));
  logo.scale.set(0.62, 0.62, 0.1);
  logo.rotation.x = -Math.PI / 2;
  logo.position.set(0, LT + 0.004, LD / 2);
  hinge.add(logo);

  const key = new THREE.DirectionalLight(0xfff1dc, 1.5); key.position.set(-0.5, 1, 0.8);
  const rim = new THREE.DirectionalLight(0xffd59a, 1.2); rim.position.set(1, 0.5, -0.8);
  scene.add(key, rim);

  return {
    scene,
    update(q, ctx) {
      const W = ctx.W, m = ctx.mobile;
      const U = m ? W * 0.29 : Math.min(W * 0.2, ctx.vh * 0.34);
      rig.scale.setScalar(U);
      const ptr = ctx.pointer || { x: 0, y: 0 };
      const up = ease.outQuart(range(q, 0.04, 0.38));
      const open = ease.inOut(range(q, 0.32, 0.52));
      const vhU = ctx.vh / U;
      rig.position.y = lerp(-vhU * 0.9 - 1.5, -0.35 - open * 0.25, up) * U;
      tilt.rotation.set(lerp(1.05, 0.34, open) + ptr.y * 0.04, lerp(0.5, 0, up) + ptr.x * 0.08 - 0.08, lerp(-0.12, 0, up));
      hinge.rotation.x = -open * 1.86;
      // el foco cenital se refleja de lleno en la tapa/teclado según la inclinación:
      // giramos el entorno con la apertura para que el oro no se queme a blanco
      scene.environmentRotation.x = lerp(0.9, 0.12, ease.inOut(range(open, 0.15, 0.9)));
      const on = range(q, 0.44, 0.5);
      scrMat.emissiveIntensity = on;
      const key = Math.round(q * 300);
      tex.draw(key, (g, w, h) => drawCRM(g, w, h, q, path));
      return true;
    },
  };
}

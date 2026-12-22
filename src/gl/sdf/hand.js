/* Mano escultórica definida como función de distancia (SDF).
   Marco local de la mano: dedos hacia +X, palma mirando a +Z (el dorso a -Z),
   pulgar en el lado +Y. Unidades: ancho de palma ≈ 0.78 (1 u ≈ 11 cm).
   Palma = caja redondeada ahusada + almohadillas; dedos = cadenas de cápsulas
   cónicas (falanges) con flexión por articulación; nudillos y tendones en el
   dorso; antebrazo elíptico. Uniones suaves (smin) para que parezca tallada. */

// Longitudes (proximal, media, distal) y radio base: índice, corazón, anular, meñique
const FINGERS = [
  { y: 0.29, x: 0.43, len: [0.36, 0.21, 0.17], r: 0.091 },
  { y: 0.097, x: 0.46, len: [0.40, 0.24, 0.18], r: 0.094 },
  { y: -0.097, x: 0.44, len: [0.37, 0.23, 0.17], r: 0.088 },
  { y: -0.28, x: 0.39, len: [0.29, 0.17, 0.15], r: 0.078 },
];

export const POSES = {
  /* Sujeta una tarjeta en pinza: dedos casi rectos apoyados sobre la tarjeta,
     pulgar por el otro lado. */
  card: {
    fingers: [
      { flex: [0.1, 0.16, 0.1], spread: 0.08 },
      { flex: [0.08, 0.14, 0.1], spread: 0.02 },
      { flex: [0.16, 0.24, 0.14], spread: -0.05 },
      { flex: [0.26, 0.34, 0.2], spread: -0.12 },
    ],
    thumb: [[-0.3, 0.27, 0.08], [-0.02, 0.44, 0.2], [0.24, 0.44, 0.26], [0.44, 0.38, 0.26]],
    thumbR: [0.16, 0.12, 0.104, 0.084],
    forearm: 1.5,
    wrist: 0,
  },
  /* Agarra un dispositivo (móvil / datáfono) delante de la palma: las falanges
     proximales por la espalda del aparato, las medias rodean el canto lejano y
     las puntas asoman por el frente; el pulgar abraza el canto cercano. */
  grip: {
    fingers: [
      { flex: [0.1, 1.45, 0.7], spread: 0.06 },
      { flex: [0.06, 1.5, 0.7], spread: 0.0 },
      { flex: [0.1, 1.5, 0.7], spread: -0.05 },
      { flex: [0.18, 1.5, 0.7], spread: -0.1 },
    ],
    thumb: [[-0.3, 0.27, 0.07], [-0.08, 0.5, 0.18], [0.04, 0.66, 0.3], [0.17, 0.76, 0.32]],
    thumbR: [0.16, 0.12, 0.104, 0.084],
    forearm: 1.5,
    wrist: 0,
  },
};

/* Para el agarre, la flexión ideal depende del grosor del aparato: el que llama
   puede sobrescribir cualquier campo del pose. */
export function makePose(name, over = {}) {
  const pose = { ...structuredClone(POSES[name]), ...over };
  if (over.device) fitGrip(pose, over.device);
  return pose;
}

/* Ajusta la flexión de cada dedo para que rodee el canto lejano de un aparato
   (far = x del canto, front = z de la cara frontal) y la yema se apoye en el frente. */
function fitGrip(pose, { far, front }) {
  FINGERS.forEach((F, i) => {
    const P = pose.fingers[i];
    const rs = [F.r, F.r * 0.95, F.r * 0.87, F.r * 0.74];
    let best = 1e9, sol = P.flex;
    for (let a = 0; a <= 0.9; a += 0.02) for (let b = 0.5; b <= 1.9; b += 0.02) for (let c = 0.3; c <= 1.4; c += 0.04) {
      const ch = chain(F, P.spread, [a, b, c]);
      const e = (ch.pip[0] - (far + rs[1] * 1.05)) ** 2
        + (ch.tip[2] - (front + rs[3] * 0.8)) ** 2 * 1.5
        + 0.25 * (ch.tip[0] - (far - 0.07)) ** 2
        + 0.02 * (c - 0.8) ** 2;
      if (e < best) { best = e; sol = [a, b, c]; }
    }
    P.flex = sol;
  });
}

function chain(F, spread, flex) {
  let px = F.x, py = F.y, pz = 0;
  let dx = Math.cos(spread), dy = Math.sin(spread), dz = 0, nx = 0, ny = 0, nz = 1;
  const pts = [];
  for (let j = 0; j < 3; j++) {
    const ca = Math.cos(flex[j]), sa = Math.sin(flex[j]);
    const ndx = dx * ca + nx * sa, ndy = dy * ca + ny * sa, ndz = dz * ca + nz * sa;
    nx = nx * ca - dx * sa; ny = ny * ca - dy * sa; nz = nz * ca - dz * sa;
    dx = ndx; dy = ndy; dz = ndz;
    px += dx * F.len[j]; py += dy * F.len[j]; pz += dz * F.len[j];
    pts.push([px, py, pz]);
  }
  return { pip: pts[0], dip: pts[1], tip: pts[2] };
}

/** Suavizado de Chaikin de una polilínea [x,y,z,r] (conserva extremos). */
function chaikin(p) {
  const o = [p[0]];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i], b = p[i + 1];
    o.push(a.map((v, k) => v * 0.75 + b[k] * 0.25), a.map((v, k) => v * 0.25 + b[k] * 0.75));
  }
  o.push(p[p.length - 1]);
  return o;
}

export function buildHand(pose) {
  const caps = [];   // [ax,ay,az,bx,by,bz,ra,rb,group]
  const fingersOf = [];
  const nails = [];

  // ---- dedos: cadena de falanges → tubo suavizado (Chaikin) → sin "anillos"
  FINGERS.forEach((F, i) => {
    const P = pose.fingers[i];
    let px = F.x, py = F.y, pz = 0;
    let dx = Math.cos(P.spread), dy = Math.sin(P.spread), dz = 0;
    let nx = 0, ny = 0, nz = 1;               // normal de la palma, la flexión gira hacia aquí
    const rs = [F.r, F.r * 0.95, F.r * 0.87, F.r * 0.74];
    const pts = [[px - dx * 0.06, py - dy * 0.06, pz, F.r * 1.02], [px, py, pz, rs[0]]];
    for (let j = 0; j < 3; j++) {
      const a = P.flex[j];
      const ca = Math.cos(a), sa = Math.sin(a);
      const ndx = dx * ca + nx * sa, ndy = dy * ca + ny * sa, ndz = dz * ca + nz * sa;
      nx = nx * ca - dx * sa; ny = ny * ca - dy * sa; nz = nz * ca - dz * sa;
      dx = ndx; dy = ndy; dz = ndz;
      const L = F.len[j];
      if (j === 2) {
        // uña: placa ligeramente elevada en el dorso de la falange distal
        const o = -rs[3] * 0.58;
        nails.push([px + dx * L * 0.32 + nx * o, py + dy * L * 0.32 + ny * o, pz + dz * L * 0.32 + nz * o,
                    px + dx * L * 0.86 + nx * o, py + dy * L * 0.86 + ny * o, pz + dz * L * 0.86 + nz * o, rs[3] * 0.5, rs[3] * 0.46]);
      }
      px += dx * L; py += dy * L; pz += dz * L;
      pts.push([px, py, pz, rs[j + 1]]);
    }
    const start = caps.length;
    const sm = chaikin(chaikin(pts));
    for (let k = 0; k < sm.length - 1; k++) {
      const A = sm[k], B = sm[k + 1];
      caps.push([A[0], A[1], A[2], B[0], B[1], B[2], A[3], B[3], 0]);
    }
    fingersOf.push([start, caps.length]);
  });

  // ---- pulgar
  const T = pose.thumb, TR = pose.thumbR;
  const thumbStart = caps.length;
  const tp = chaikin(chaikin(T.map((p, j) => [...p, TR[j]])));
  for (let k = 0; k < tp.length - 1; k++) caps.push([...tp[k].slice(0, 3), ...tp[k + 1].slice(0, 3), tp[k][3], tp[k + 1][3], 1]);
  const thumbEnd = caps.length;

  // ---- detalle del dorso: nudillos (esferas) y tendones (cápsulas finas)
  const details = [];
  FINGERS.forEach((F) => {
    details.push([F.x - 0.08, F.y, -0.05, F.x - 0.08, F.y, -0.05, 0.072, 0.072]);
    details.push([-0.4, F.y * 0.5, -0.085, F.x - 0.1, F.y * 0.95, -0.09, 0.026, 0.03]);
  });
  // metacarpianos: la palma se construye con cuatro huesos fundidos (forma orgánica)
  const metas = FINGERS.map((F) => [-0.36, F.y * 0.66, 0.0, F.x - 0.05, F.y, -0.005, 0.125, 0.104]);
  // almohadillas: tenar (base del pulgar) e hipotenar
  const pads = [
    [-0.36, 0.2, 0.05, -0.04, 0.28, 0.06, 0.15, 0.11],
    [-0.38, -0.24, 0.04, 0.16, -0.29, 0.03, 0.11, 0.08],
  ];

  const fl = pose.forearm;
  const wb = pose.wrist || 0;                  // flexión de muñeca (alrededor de Y)
  const dv = pose.dev || 0;                    // desviación de muñeca en el plano de la palma (alrededor de Z, hacia -Y)
  let fdx = -Math.cos(dv) * Math.cos(wb), fdy = -Math.sin(dv), fdz = Math.cos(dv) * Math.sin(wb);
  { const L = Math.hypot(fdx, fdy, fdz); fdx /= L; fdy /= L; fdz /= L; }

  const mir = pose.mirror ? -1 : 1;
  const fbox = fingersOf.map(([s0, s1]) => {
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let k = s0; k < s1; k++) {
      const c = caps[k], r = Math.max(c[6], c[7]);
      for (const o of [0, 3]) for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], c[o + a] - r); b[a + 3] = Math.max(b[a + 3], c[o + a] + r); }
    }
    return b;
  });

  // Cono redondeado exacto (Íñigo Quílez): sin pliegues en las uniones.
  const pre = (c) => {
    const bx = c[3] - c[0], by = c[4] - c[1], bz = c[5] - c[2];
    const l2 = bx * bx + by * by + bz * bz || 1e-9;
    const rr = c[6] - c[7];
    c.k = { bx, by, bz, l2, rr, a2: l2 - rr * rr, il2: 1 / l2 };
    return c;
  };
  const capD = (c, px, py, pz) => {
    const { bx, by, bz, l2, rr, a2, il2 } = c.k || pre(c).k;
    const ax = px - c[0], ay = py - c[1], az = pz - c[2];
    const y = ax * bx + ay * by + az * bz;
    const z = y - l2;
    const qx = ax * l2 - bx * y, qy = ay * l2 - by * y, qz = az * l2 - bz * y;
    const x2 = qx * qx + qy * qy + qz * qz;
    const y2 = y * y * l2, z2 = z * z * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - c[7];
    if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - c[6];
    return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - c[6];
  };
  const smin = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };

  function sdf(x, y, z) {
    y *= mir;
    // palma: metacarpianos + una placa interior que rellena los surcos
    let palm = capD(metas[0], x, y, z);
    for (let k = 1; k < 4; k++) palm = smin(palm, capD(metas[k], x, y, z), 0.2);
    for (const p of pads) palm = smin(palm, capD(p, x, y, z), 0.12);
    for (const d of details) palm = smin(palm, capD(d, x, y, z), 0.09);

    // antebrazo: sección elíptica (más ancho que grueso), se ensancha hacia el codo
    const ax = x + 0.4, ay = y, az = z;
    const along = ax * fdx + ay * fdy + az * fdz;
    let t = along / fl;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = ax - fdx * fl * t, ey = ay - fdy * fl * t, ez = (az - fdz * fl * t) * 1.42;
    const fr = 0.3 + 0.07 * t;
    let fore = Math.sqrt(ex * ex + ey * ey + ez * ez) - fr;
    fore = Math.max(fore, along - fl);          // corte plano al final (lo continúa un cilindro aparte)

    let d = smin(palm, fore, 0.16);

    // dedos
    let fingers = 1e9;
    for (let f = 0; f < fingersOf.length; f++) {
      const [s0, s1] = fingersOf[f], bb = fbox[f];
      // fuera de la caja del dedo: distancia a la caja (cota inferior, barata)
      const ox = Math.max(bb[0] - x, x - bb[3], 0), oy = Math.max(bb[1] - y, y - bb[4], 0), oz = Math.max(bb[2] - z, z - bb[5], 0);
      const ob = Math.sqrt(ox * ox + oy * oy + oz * oz);
      if (ob > 0.12) { fingers = Math.min(fingers, ob); continue; }
      let df = 1e9;
      for (let k = s0; k < s1; k++) df = Math.min(df, capD(caps[k], x, y, z));
      fingers = Math.min(fingers, df);
    }
    d = smin(d, fingers, 0.1);
    for (const n of nails) d = smin(d, capD(n, x, y, z), 0.012);

    let th = capD(caps[thumbStart], x, y, z);
    for (let k = thumbStart + 1; k < thumbEnd; k++) th = Math.min(th, capD(caps[k], x, y, z));
    d = smin(d, th, 0.18);
    return d;
  }

  // caja envolvente (en el espacio sin espejo; el espejo invierte Y)
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  const grow = (x, y, z, r) => {
    min[0] = Math.min(min[0], x - r); min[1] = Math.min(min[1], y - r); min[2] = Math.min(min[2], z - r);
    max[0] = Math.max(max[0], x + r); max[1] = Math.max(max[1], y + r); max[2] = Math.max(max[2], z + r);
  };
  for (const c of caps) { grow(c[0], c[1], c[2], c[6]); grow(c[3], c[4], c[5], c[7]); }
  grow(-0.44, 0.4, 0.12, 0.1); grow(-0.44, -0.4, -0.12, 0.1); grow(0.44, 0.4, 0.12, 0.1); grow(0.44, -0.4, -0.12, 0.1);
  grow(-0.4 + fdx * fl, fdy * fl, fdz * fl, 0.4);
  const m = 0.05;
  const bounds = { min: min.map((v) => v - m), max: max.map((v) => v + m) };
  if (mir < 0) { const a = bounds.min[1]; bounds.min[1] = -bounds.max[1]; bounds.max[1] = -a; }

  return { sdf, bounds, forearm: { x: -0.4, len: fl, dx: fdx, dy: fdy * mir, dz: fdz, r0: 0.3, r1: 0.37 } };
}

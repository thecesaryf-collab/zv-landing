/* Naive Surface Nets: SDF → malla suave e indexada.
   1) muestrea el campo en una rejilla
   2) un vértice por celda que cruza la superficie (media de los cruces de arista)
   3) un quad por cada arista de la rejilla con cambio de signo
   4) proyecta cada vértice sobre la superficie (Newton) y toma la normal del gradiente. */
export function meshSDF(sdf, bounds, cell) {
  const [x0, y0, z0] = bounds.min;
  const nx = Math.ceil((bounds.max[0] - x0) / cell) + 1;
  const ny = Math.ceil((bounds.max[1] - y0) / cell) + 1;
  const nz = Math.ceil((bounds.max[2] - z0) / cell) + 1;
  const F = new Float32Array(nx * ny * nz);
  const id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) {
    const z = z0 + k * cell;
    for (let j = 0; j < ny; j++) {
      const y = y0 + j * cell;
      let o = nx * (j + ny * k);
      for (let i = 0; i < nx; i++) F[o++] = sdf(x0 + i * cell, y, z);
    }
  }

  const cx = nx - 1, cy = ny - 1, cz = nz - 1;
  const cellV = new Int32Array(cx * cy * cz).fill(-1);
  const cid = (i, j, k) => i + cx * (j + cy * k);
  const pos = [];
  const corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const v = new Float32Array(8);
  let nv = 0;
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) {
      const d = corner[c];
      v[c] = F[id(i + d[0], j + d[1], k + d[2])];
      if (v[c] < 0) mask |= 1 << c;
    }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of edges) {
      if ((v[a] < 0) === (v[b] < 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      const A = corner[a], B = corner[b];
      sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; n++;
    }
    pos.push(x0 + (i + sx / n) * cell, y0 + (j + sy / n) * cell, z0 + (k + sz / n) * cell);
    cellV[cid(i, j, k)] = nv++;
  }

  const idx = [];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
  };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const f0 = F[id(i, j, k)] < 0;
    if (i < nx - 1 && j > 0 && k > 0 && j < cy && k < cz && f0 !== (F[id(i + 1, j, k)] < 0)) {
      quad(cellV[cid(i, j - 1, k - 1)], cellV[cid(i, j, k - 1)], cellV[cid(i, j, k)], cellV[cid(i, j - 1, k)], !f0);
    }
    if (j < ny - 1 && i > 0 && k > 0 && i < cx && k < cz && f0 !== (F[id(i, j + 1, k)] < 0)) {
      quad(cellV[cid(i - 1, j, k - 1)], cellV[cid(i - 1, j, k)], cellV[cid(i, j, k)], cellV[cid(i, j, k - 1)], !f0);
    }
    if (k < nz - 1 && i > 0 && j > 0 && i < cx && j < cy && f0 !== (F[id(i, j, k + 1)] < 0)) {
      quad(cellV[cid(i - 1, j - 1, k)], cellV[cid(i, j - 1, k)], cellV[cid(i, j, k)], cellV[cid(i - 1, j, k)], !f0);
    }
  }

  // proyección a la superficie + normales del gradiente
  const P = new Float32Array(pos);
  const N = new Float32Array(P.length);
  const e = cell * 0.3;
  for (let q = 0; q < P.length; q += 3) {
    let x = P[q], y = P[q + 1], z = P[q + 2];
    let gx = 0, gy = 0, gz = 1;
    for (let it = 0; it < 3; it++) {
      const d = sdf(x, y, z);
      gx = sdf(x + e, y, z) - sdf(x - e, y, z);
      gy = sdf(x, y + e, z) - sdf(x, y - e, z);
      gz = sdf(x, y, z + e) - sdf(x, y, z - e);
      const g2 = (gx * gx + gy * gy + gz * gz) / (4 * e * e);
      if (g2 < 1e-8) break;
      const s = d / g2 / (2 * e);
      // paso limitado a media celda para no saltar entre superficies cercanas
      let sx = gx * s, sy = gy * s, sz = gz * s;
      const L = Math.hypot(sx, sy, sz), lim = cell * 0.5;
      if (L > lim) { sx *= lim / L; sy *= lim / L; sz *= lim / L; }
      x -= sx; y -= sy; z -= sz;
      if (Math.abs(d) < cell * 0.01) break;
    }
    P[q] = x; P[q + 1] = y; P[q + 2] = z;
    gx = sdf(x + e, y, z) - sdf(x - e, y, z);
    gy = sdf(x, y + e, z) - sdf(x, y - e, z);
    gz = sdf(x, y, z + e) - sdf(x, y, z - e);
    const L = Math.hypot(gx, gy, gz) || 1;
    N[q] = gx / L; N[q + 1] = gy / L; N[q + 2] = gz / L;
  }
  const I = nv > 65535 ? new Uint32Array(idx) : new Uint16Array(idx);
  return { position: P, normal: N, index: I };
}

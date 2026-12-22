/* Estudio fotográfico virtual. El oro es un espejo: su aspecto depende por
   completo de lo que refleja. Una sala oscura con softboxes grandes y tiras de
   luz da los brillos definidos de un render de producto (sin coste por frame:
   se hornea una vez a un mapa PMREM). */
import * as THREE from 'three';

function panel(w, h, intensity, tint = [1, 0.93, 0.82]) {
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
  m.color.setRGB(tint[0] * intensity, tint[1] * intensity, tint[2] * intensity);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

function disc(r, intensity, tint = [1, 0.95, 0.85]) {
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
  m.color.setRGB(tint[0] * intensity, tint[1] * intensity, tint[2] * intensity);
  return new THREE.Mesh(new THREE.CircleGeometry(r, 32), m);
}

export function studioEnvironment(renderer) {
  const scene = new THREE.Scene();

  // Sala: degradado vertical muy oscuro y cálido (suelo casi negro).
  const geo = new THREE.SphereGeometry(60, 48, 24);
  const col = [];
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 60;               // -1 … 1
    const k = y > 0 ? 0.05 + 0.07 * y : 0.03 + 0.02 * y;
    col.push(k * 1.0, k * 0.82, k * 0.62);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true, toneMapped: false })));

  const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); mesh.lookAt(0, 0, 0); scene.add(mesh); return mesh; };

  // Softbox cenital grande → brillo amplio en caras superiores.
  add(panel(34, 14, 4.2), 0, 22, 4);
  // Key lateral izquierda (alta y estrecha) → reflejo vertical nítido.
  add(panel(7, 26, 11), -24, 6, 12);
  // Rim derecha trasera → filo de luz en los bordes.
  add(panel(3.2, 30, 16, [1, 0.88, 0.7]), 24, 4, -10);
  // Tira trasera alta → bordes superiores encendidos.
  add(panel(40, 2.2, 9), 0, 12, -28);
  // Gran degradado detrás de la cámara (claro arriba → oscuro abajo): las caras
  // planas que miran al frente reflejan un degradado de oro, no un plano uniforme.
  {
    const g = new THREE.PlaneGeometry(46, 30, 1, 60);
    const c = [];
    const gp = g.attributes.position;
    for (let i = 0; i < gp.count; i++) {
      const t = (gp.getY(i) + 15) / 30;              // 0 abajo … 1 arriba
      // claro arriba, banda oscura de "horizonte" y un rebote cálido abajo
      const top = Math.pow(Math.max(0, (t - 0.5) / 0.5), 1.6) * 2.4;
      const band = 0.04;
      const low = 0.45 * Math.max(0, 1 - Math.abs(t - 0.22) / 0.2);
      const k = t > 0.5 ? band + top : t > 0.42 ? band : band + low;
      c.push(k, k * 0.86, k * 0.66);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true, toneMapped: false })), 0, 2, 34);
  }
  // Tira frontal superior → línea de luz en las caras que miran a cámara.
  add(panel(30, 1.6, 7), 0, 9, 30);
  // Puntos calientes pequeños → destellos.
  add(disc(1.4, 40), -14, 16, 18);
  add(disc(1.0, 34), 18, 10, 20);
  add(disc(1.6, 22, [1, 0.8, 0.55]), 6, -14, 22);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.02);
  pmrem.dispose();
  scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return rt.texture;
}

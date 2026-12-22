import * as THREE from 'three';
import { createHand } from '../hands.js';
import { gold } from '../materials.js';

export async function createDebugHand() {
  const qs = new URLSearchParams(location.search);
  const scene = new THREE.Scene();
  const mat = gold({ roughness: 0.24, amp: 0.12, scale: 4 });
  const hand = await createHand(qs.get('pose') || 'card', qs.get('over') ? JSON.parse(qs.get('over')) : {}, mat);
  const pivot = new THREE.Group();
  pivot.add(hand);
  hand.position.x = -0.1;
  scene.add(pivot);
  const key = new THREE.DirectionalLight(0xfff1dc, 1.5); key.position.set(-0.5, 1, 1);
  scene.add(key);
  const ry = parseFloat(qs.get('ry') || '0'), rx = parseFloat(qs.get('rx') || '0'), rz = parseFloat(qs.get('rz') || '0');
  return {
    scene,
    update(q, ctx) {
      pivot.scale.setScalar(Math.min(ctx.W, ctx.H) * 0.55);
      pivot.rotation.set(rx, ry + (q - 0.5) * Math.PI * 2, rz);
    },
  };
}

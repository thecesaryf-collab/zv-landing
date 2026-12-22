/* Genera las mallas de las manos fuera del hilo principal (el scroll no se entera). */
import { buildHand, makePose } from './hand.js';
import { meshSDF } from './mesher.js';

self.onmessage = (e) => {
  const { id, pose, over, cell } = e.data;
  const hand = buildHand(makePose(pose, over));
  const m = meshSDF(hand.sdf, hand.bounds, cell);
  self.postMessage({ id, ...m, forearm: hand.forearm }, [m.position.buffer, m.normal.buffer, m.index.buffer]);
};

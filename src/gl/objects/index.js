/* Registro de objetos 3D (carga perezosa de cada uno). */
export const OBJECTS = {
  zv: async () => (await import('./zv.js')).createZV(),
  cards: async () => (await import('./cards.js')).createCards(),
  clapper: async () => (await import('./clapper.js')).createClapper(),
  phone: async () => (await import('./phone.js')).createPhone(),
  laptop: async () => (await import('./laptop.js')).createLaptop(),
  hand: async () => (await import('./debug-hand.js')).createDebugHand(),
};

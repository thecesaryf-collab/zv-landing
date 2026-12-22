/* Estado compartido entre la capa DOM y el motor 3D. */
export const store = {
  actP: 0,          // progreso suavizado del ACT (hero → dolor → solución), 0…1
  pointer: { x: 0, y: 0 },   // puntero normalizado (-1…1), solo escritorio
  glReady: false,
};

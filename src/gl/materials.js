/* Materiales: oro con imperfecciones de metal fundido. Un ruido 3D en espacio
   de objeto modula la rugosidad y el tono, así el oro no parece CG perfecto
   sino una pieza real, pulida a mano. Barato: dos octavas de value noise. */
import * as THREE from 'three';

const NOISE = /* glsl */ `
varying vec3 vObjP;
uniform float uNoiseAmp;
uniform float uNoiseScale;
float zvHash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float zvNoise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(zvHash(i + vec3(0,0,0)), zvHash(i + vec3(1,0,0)), f.x),
                 mix(zvHash(i + vec3(0,1,0)), zvHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(zvHash(i + vec3(0,0,1)), zvHash(i + vec3(1,0,1)), f.x),
                 mix(zvHash(i + vec3(0,1,1)), zvHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float zvFbm(vec3 p){ return 0.65 * zvNoise(p) + 0.35 * zvNoise(p * 2.7 + 11.3); }
`;

export function withCastNoise(mat, { amp = 0.35, scale = 6 } = {}) {
  mat.userData.noise = { uNoiseAmp: { value: amp }, uNoiseScale: { value: scale } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, mat.userData.noise);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObjP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjP = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + NOISE)
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float zvN = zvFbm(vObjP * uNoiseScale);
        roughnessFactor = clamp(roughnessFactor * (1.0 + uNoiseAmp * (zvN - 0.5) * 2.2), 0.05, 1.0);
        diffuseColor.rgb *= 1.0 - uNoiseAmp * 0.28 * (1.0 - zvN);`
      );
  };
  mat.customProgramCacheKey = () => 'zv-cast';
  return mat;
}

/* Oro físico (F0 del oro en lineal ≈ 1.00, 0.77, 0.34), un poco más cálido. */
export const GOLD = new THREE.Color().setRGB(1.0, 0.68, 0.26);
export const GOLD_PALE = new THREE.Color().setRGB(1.0, 0.8, 0.45);

export function gold({ roughness = 0.2, amp = 0.3, scale = 6, color = GOLD, env = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: color.clone(), metalness: 1, roughness, envMapIntensity: env });
  return withCastNoise(m, { amp, scale });
}

/** Esmalte negro brillante (bandas de la claqueta, teclas, marcos). */
export function enamel({ roughness = 0.28, color = 0x0b0908 } = {}) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.25, roughness, envMapIntensity: 0.9 });
}

/** Pantalla: UI emisiva bajo un cristal que sigue reflejando el estudio. */
export function screen(texture) {
  return new THREE.MeshStandardMaterial({
    color: 0x050505, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 1,
    metalness: 0.1, roughness: 0.12, envMapIntensity: 0.55,
  });
}

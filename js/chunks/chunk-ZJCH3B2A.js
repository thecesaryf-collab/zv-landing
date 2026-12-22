import{M as r,q as i}from"./chunk-2VZXW7TR.js";var c=`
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
`;function v(e,{amp:o=.35,scale:a=6}={}){return e.userData.noise={uNoiseAmp:{value:o},uNoiseScale:{value:a}},e.onBeforeCompile=n=>{Object.assign(n.uniforms,e.userData.noise),n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vObjP;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vObjP = position;`),n.fragmentShader=n.fragmentShader.replace("#include <common>",`#include <common>
`+c).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
        float zvN = zvFbm(vObjP * uNoiseScale);
        roughnessFactor = clamp(roughnessFactor * (1.0 + uNoiseAmp * (zvN - 0.5) * 2.2), 0.05, 1.0);
        diffuseColor.rgb *= 1.0 - uNoiseAmp * 0.28 * (1.0 - zvN);`)},e.customProgramCacheKey=()=>"zv-cast",e}var f=new i().setRGB(1,.68,.26),m=new i().setRGB(1,.8,.45);function u({roughness:e=.2,amp:o=.3,scale:a=6,color:n=f,env:s=1}={}){let t=new r({color:n.clone(),metalness:1,roughness:e,envMapIntensity:s});return v(t,{amp:o,scale:a})}function p({roughness:e=.28,color:o=723208}={}){return new r({color:o,metalness:.25,roughness:e,envMapIntensity:.9})}function x(e){return new r({color:328965,emissive:16777215,emissiveMap:e,emissiveIntensity:1,metalness:.1,roughness:.12,envMapIntensity:.55})}export{m as a,u as b,p as c,x as d};

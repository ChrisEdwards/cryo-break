import * as THREE from 'three';

/** Uniforms driving a robot's energy-armor layer (shared by its armor + frame materials). */
export interface EnergyUniforms {
  uETime: { value: number }; uEColor: { value: THREE.Color }; uEHit: { value: number }; uEPower: { value: number };
}
export const energyUniforms = (): EnergyUniforms => ({
  uETime: { value: Math.random() * 50 }, uEColor: { value: new THREE.Color(0x6fb8ff) }, uEHit: { value: 0 }, uEPower: { value: 1 },
});

const FRAG_COMMON = /* glsl */ `
uniform float uETime, uEHit, uEPower, uEAmt;
uniform vec3 uEColor;
varying vec3 vELocal, vENrm;
float eH21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
`;

// Hex lattice projected along the dominant object-space axis, lit by fresnel, a rising scan band,
// random cell flicker and a hit flare. Sticks to the robot because it lives in object space.
const FRAG_BODY = /* glsl */ `
{
  vec3 en = abs(normalize(vENrm));
  vec2 ep = (en.x > en.y && en.x > en.z) ? vELocal.zy : (en.y > en.z ? vELocal.xz : vELocal.xy);
  vec2 hp = ep / 0.1;
  const vec2 hr = vec2(1.0, 1.7320508);
  vec2 hh = hr * 0.5;
  vec2 ha = mod(hp, hr) - hh, hb = mod(hp - hh, hr) - hh;
  vec2 gv = dot(ha, ha) < dot(hb, hb) ? ha : hb;
  vec2 hid = hp - gv;
  vec2 hq = abs(gv);
  float hedge = 0.5 - max(dot(hq, vec2(0.5, 0.8660254)), hq.x);
  float hline = 1.0 - smoothstep(0.0, 0.07, hedge);
  float fres = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.6);
  float band = fract(vELocal.y * 0.45 - uETime * 0.4);
  float sweep = smoothstep(0.0, 0.06, band) * (1.0 - smoothstep(0.06, 0.16, band));
  float cell = eH21(hid + floor(uETime * 5.0) * 0.731);
  float flick = step(0.965, cell) * (0.5 + 0.5 * sin(uETime * 40.0 + cell * 30.0));
  float shimmer = 0.75 + 0.25 * sin(uETime * 3.0 + eH21(hid) * 6.2831);
  float e = fres * (0.45 + 1.4 * hline) * shimmer + hline * (0.28 * shimmer + sweep * 1.6 + flick * 1.2) + fres * sweep * 0.8;
  e *= uEPower * uEAmt;
  e += uEHit * (0.35 + hline * 2.2 + fres * 1.5) * uEAmt;
  totalEmissiveRadiance += uEColor * e;
}
`;

/**
 * Adds an energy-armor layer to a (possibly already frostified) material clone. Shares `u` so one
 * robot's armor and frame pulse together. `amt` scales the effect (frame parts get less).
 */
export function energize(m: THREE.MeshStandardMaterial, u: EnergyUniforms, amt: number) {
  const prev = m.onBeforeCompile.bind(m);
  const uEAmt = { value: amt };
  m.userData.uEAmt = uEAmt; // retunable per robot after the fact
  m.onBeforeCompile = (shader, renderer) => {
    prev(shader, renderer);
    Object.assign(shader.uniforms, u, { uEAmt });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vELocal, vENrm;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvELocal = position; vENrm = objectNormal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_COMMON)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + FRAG_BODY);
  };
  const prevKey = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => prevKey() + '+energy-v1';
  m.needsUpdate = true;
  return m;
}

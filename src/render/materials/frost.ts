import * as THREE from 'three';
import { rimeDetail } from './ice-detail';

const COMMON_FRAG = /* glsl */ `
uniform float uFrost;
#ifdef FROST_MELT
uniform vec3 uMeltCentre;
uniform float uMeltRadius;
#endif
varying vec3 vFrostWorld;
#ifdef FROST_CRYSTAL
uniform sampler2D uFrostRime;
#endif
float fHash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float fNoise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(fHash(i), fHash(i + vec3(1,0,0)), f.x), mix(fHash(i + vec3(0,1,0)), fHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(fHash(i + vec3(0,0,1)), fHash(i + vec3(1,0,1)), f.x), mix(fHash(i + vec3(0,1,1)), fHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fFbm(vec3 p){ return fNoise(p) * 0.6 + fNoise(p * 2.3 + 7.1) * 0.4; }
`;

const FROST_FRAG = /* glsl */ `
float frostAmt = 0.0, fNear = 1.0;
float uFrostHere = uFrost;
#ifdef FROST_MELT
// a melt front expanding from a heat source: a ragged edge of noise, frost holding on longest in the crevices
uFrostHere *= smoothstep(-0.35, 0.9, distance(vFrostWorld, uMeltCentre) - uMeltRadius + (fFbm(vFrostWorld * 3.1) - 0.5) * 1.2);
#endif
if (uFrostHere > 0.0001) {
  vec3 fvd = normalize(vViewPosition);
  float frostN = fFbm(vFrostWorld * 5.0) * 0.65 + fFbm(vFrostWorld * 21.0) * 0.35;
  float rimF = pow(1.0 - clamp(dot(normalize(normal), fvd), 0.0, 1.0), 2.5);
  float front = 1.0 - uFrostHere * 1.4;
  frostAmt = smoothstep(front, front + 0.22, frostN * 0.72 + rimF * 0.28);
  frostAmt = clamp(frostAmt + rimF * uFrostHere * 0.35, 0.0, 1.0);
  float fPx = length(fwidth(vFrostWorld));
#ifdef FROST_CRYSTAL
  // Needles from the shared rime pattern, laid flat on whichever way the surface faces: holds up at arm's length, where
  // the cheap noise below shows its cells.
  vec3 fw = abs(normalize(cross(dFdx(vFrostWorld), dFdy(vFrostWorld))));
  vec2 fu = fw.y > max(fw.x, fw.z) ? vFrostWorld.xz : fw.x > fw.z ? vFrostWorld.zy : vFrostWorld.xy;
  vec4 fr = texture2D(uFrostRime, fu * 2.6), fs = texture2D(uFrostRime, fu * 0.9 + 0.37);
  frostAmt = clamp(frostAmt * (0.72 + 0.5 * fr.b) + (fs.a - 0.5) * 0.25 * frostAmt, 0.0, 1.0);
  normal = normalize(normal + vec3((fr.rg - 0.5) * 0.9 + (fs.rg - 0.5) * 0.5, 0.0) * frostAmt);
  frostN = mix(frostN, fr.b, 0.6);
#else
  // crystalline micro-relief
  vec3 fp = vFrostWorld * 90.0;
  float fb = fNoise(fp);
  vec3 fg = vec3(fNoise(fp + vec3(0.7,0,0)) - fb, fNoise(fp + vec3(0,0.7,0)) - fb, fNoise(fp + vec3(0,0,0.7)) - fb);
  // the relief and glints must never be finer than a pixel or they shimmer as noise (a starfield on far surfaces):
  // fade them by the world size of this pixel, which also catches grazing angles a distance fade misses
  fNear = 1.0 - smoothstep(0.006, 0.016, fPx);
  normal = normalize(normal + (viewMatrix * vec4(fg, 0.0)).xyz * 0.9 * frostAmt * fNear);
#endif
  vec3 frostCol = mix(vec3(0.74, 0.88, 1.0), vec3(1.0), frostN * frostN);
  diffuseColor.rgb = mix(diffuseColor.rgb, frostCol, frostAmt * 0.92);
  roughnessFactor = mix(roughnessFactor, clamp(0.22 + 0.3 * frostN, 0.0, 1.0), frostAmt * 0.85);
  metalnessFactor = mix(metalnessFactor, 0.0, frostAmt);
}
`;

const SPARKLE_FRAG = /* glsl */ `
if (frostAmt > 0.0) {
  // ice crystals ~2.5 cm across, a few in each hand's width, glinting only when they span several pixels
  vec3 sc = floor(vFrostWorld * 40.0);
  vec3 sdir = normalize(vec3(fHash(sc), fHash(sc + 3.1), fHash(sc + 7.7)) - 0.5);
  float sFade = 1.0 - smoothstep(0.004, 0.009, length(fwidth(vFrostWorld)));
  #ifdef FROST_CRYSTAL
  sFade = 0.0; // the glints are 2.5 cm squares up close
#endif
  float spark = pow(max(dot(sdir, normalize(vViewPosition)), 0.0), 40.0) * step(0.9, fHash(sc + 11.3));
  totalEmissiveRadiance += vec3(0.75, 0.93, 1.0) * spark * frostAmt * 1.6 * sFade;
}
`;

/** A melt front: frost is gone within `radius` metres of `centre` (world space), with a ragged metre-wide edge. */
export interface FrostMelt { centre: { value: THREE.Vector3 }; radius: { value: number } }

/**
 * Returns a clone of `mat` with an animatable frost layer. Drive it with
 * `clone.userData.uFrost.value` in [0,1]: a noise-based growth front (world space) that
 * whitens toward pale blue frost, strongest on silhouettes, with view-dependent sparkle.
 * The clone shares the original's textures. With `melt`, the frost also thaws outward from a point.
 * `crystal` draws real needles, for things the player stands beside.
 */
export function frostify(mat: THREE.MeshStandardMaterial, shared?: { value: number }, melt?: FrostMelt, crystal = false): THREE.MeshStandardMaterial {
  const m = mat.clone();
  const uFrost = shared ?? { value: 0 };
  m.userData.uFrost = uFrost;
  if (melt) m.defines = { ...m.defines, FROST_MELT: '' };
  if (crystal) m.defines = { ...m.defines, FROST_CRYSTAL: '' };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uFrost = uFrost;
    if (crystal) shader.uniforms.uFrostRime = { value: rimeDetail() };
    if (melt) { shader.uniforms.uMeltCentre = melt.centre; shader.uniforms.uMeltRadius = melt.radius; }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFrostWorld;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
vec4 frostP = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
frostP = instanceMatrix * frostP;
#endif
vFrostWorld = (modelMatrix * frostP).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + COMMON_FRAG)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FROST_FRAG)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + SPARKLE_FRAG);
  };
  m.customProgramCacheKey = () => `cryo-frost-v2${melt ? '-melt' : ''}${crystal ? '-crystal' : ''}`;
  m.needsUpdate = true;
  return m;
}

/**
 * Shared frost levels for whole sets of level surfaces (materials named 'x~f' and 'x~c'). hall: frost that a level
 * script can thaw (the Foundry's furnace hall melts as the furnace lights); cold: frost that stays.
 * Levels set these when they start (they persist across level loads with the shared material set).
 */
export const FROST = { hall: { value: 0 }, cold: { value: 0 } };

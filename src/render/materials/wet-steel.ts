// Steel that is still wet. `wetten` lays a film over any lit material: it darkens what soaks, turns the rest glossy, runs
// rivulets down walls, and hangs drops on them. `wetSteel` is a ready-made surface: the coated bore of a water main, or
// the stainless of a tank, with the tide lines the water left.
import * as THREE from 'three';
import { rippleDetail } from './ice-detail';

export interface WetOptions {
  /** How much of the surface is wet, 0..1, and how much more below `tide` (world height). */
  wet?: number; tide?: number; below?: number;
  /** Rivulets running down it, 0..1, and hanging drops, 0..1. */
  runs?: number; drops?: number;
  /** How much the wet darkens what is under it: paint 0.25, bare steel 0.4, concrete 0.7. */
  soak?: number;
  /** A wall that curves round an axis: patterns then follow the wall instead of the compass. `r: 0` for a room full of
   *  things at different distances from it. */
  round?: { x: number; z: number; r: number };
}
const time = { value: 0 };
/** For other shaders that show the same running water. */
export const wetClock = time;
/** Once a frame, from anything on show. The rivulets of every wet surface share it. */
export const flowWet = (dt: number) => { time.value += dt; };

const COORDS = /* glsl */ `
vec2 wetWall(vec3 at, vec3 n) {
  #ifdef WET_ROUND
    // Without a radius of its own a surface takes the one it lies at, to the half metre, so fittings at any distance
    // from the axis keep round drops. The turn where the angle wraps is put where the main carries its cable run.
    vec2 from = at.xz - uWetRound.xy, turned = vec2(from.x * -0.656 + from.y * 0.755, from.x * -0.755 + from.y * -0.656);
    float r = uWetRound.z > 0.0 ? uWetRound.z : max(0.5, floor(length(from) * 2.0 + 0.5) * 0.5);
    return vec2(atan(turned.y, turned.x) * r, at.y);
  #else
    return vec2(dot(at.xz, normalize(vec2(n.z, -n.x) + 1e-5)), at.y);
  #endif
}
vec2 wetHash(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
`;

export function wetten(material: THREE.MeshStandardMaterial, { wet = 0.7, tide = 0, below = 0, runs = 0.6, drops = 0.6, soak = 0.35, round }: WetOptions = {}) {
  const uniforms = {
    uWet: { value: new THREE.Vector4(wet, runs, drops, soak) }, uWetTide: { value: new THREE.Vector2(tide, below) },
    uWetRound: { value: new THREE.Vector3(round?.x ?? 0, round?.z ?? 0, round?.r ?? 1) }, uWetTime: time,
  };
  material.userData.wet = uniforms.uWet.value;
  material.defines = { ...material.defines, ...(round ? { WET_ROUND: 1 } : {}) };
  const before = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer);
    Object.assign(shader.uniforms, uniforms, { uWetNoise: { value: rippleDetail() } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWetW, vWetN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wetAt = vec4(transformed, 1.0); vec3 wetN = objectNormal;
        #ifdef USE_INSTANCING
          wetAt = instanceMatrix * wetAt; wetN = mat3(instanceMatrix) * wetN;
        #endif
        vWetW = (modelMatrix * wetAt).xyz; vWetN = mat3(modelMatrix) * wetN;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        varying vec3 vWetW, vWetN; uniform sampler2D uWetNoise; uniform vec4 uWet; uniform vec2 uWetTide; uniform vec3 uWetRound; uniform float uWetTime;
        ${COORDS}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (!(dot(normal, normal) > 0.1)) normal = normalize(vViewPosition);
        vec3 wetFace = (dot(vWetN, vWetN) > 1e-6 ? normalize(vWetN) : vec3(0.0, 1.0, 0.0)) * faceDirection; float wetWallness = 1.0 - smoothstep(0.55, 0.85, abs(wetFace.y));
        #ifdef WET_ROUND
          // Built of flat facets: light the wall as the cylinder it stands for. Not with r 0: rails and ribs have shapes of their own.
          if (wetWallness > 0.5 && uWetRound.z > 0.0) {
            vec3 axis = normalize(vec3(vWetW.x - uWetRound.x, 0.0, vWetW.z - uWetRound.y)); axis *= sign(dot(axis, wetFace));
            normal = normalize(normal + (viewMatrix * vec4(axis - wetFace, 0.0)).xyz); wetFace = axis;
          }
        #endif
        vec2 wetP = mix(vWetW.xz, wetWall(vWetW, wetFace), step(0.5, wetWallness));
        float wetPx = length(fwidth(vWetW)), wetNear = 1.0 - smoothstep(0.0022, 0.0065, wetPx), wetMid = 1.0 - smoothstep(0.02, 0.09, wetPx);
        // Sheets of film, drawn out downwards on a wall.
        vec2 wetDown = vec2(1.0, mix(1.0, 0.16, wetWallness));
        float wetSheet = texture2D(uWetNoise, wetP * wetDown / 2.3 + 0.13).a * 0.6 + texture2D(uWetNoise, wetP * wetDown / 0.71).a * 0.4;
        float film = clamp((uWet.x + uWetTide.y * (1.0 - smoothstep(uWetTide.x - 0.1, uWetTide.x + 0.25 + 0.3 * wetSheet, vWetW.y))) * 1.35 - 0.35 + (wetSheet - 0.5) * 1.5, 0.0, 1.0);
        vec2 wetTilt = vec2(0.0); float wetGlint = 0.0;
        // Rivulets: each keeps to its own lane, wanders, thins and swells, and carries bright beads down.
        if (wetWallness > 0.5 && uWet.y > 0.0 && wetMid > 0.0) for (int i = 0; i < 2; i++) {
          float cell = i == 0 ? 0.31 : 0.13, lane = floor(wetP.x / cell); vec2 h = wetHash(vec2(lane, float(i) * 7.0 + 3.0));
          if (h.x > uWet.y * 0.62) continue;
          float x = (fract(wetP.x / cell) - 0.5 - (h.y - 0.5) * 0.4 - 0.11 * sin(wetP.y * (2.1 + h.x * 3.0) + h.y * 40.0) - 0.05 * sin(wetP.y * 9.0 + h.x * 20.0)) * cell;
          float body = texture2D(uWetNoise, vec2(h.y * 7.0, wetP.y * 0.23 + uWetTime * (0.05 + 0.07 * h.y))).a;
          float bead = texture2D(uWetNoise, vec2(h.x * 5.0 + 0.3, wetP.y * 0.9 + uWetTime * (0.22 + 0.2 * h.x))).a;
          float wide = cell * (0.028 + 0.075 * smoothstep(0.35, 0.75, body) + 0.05 * smoothstep(0.62, 0.8, bead)), on = 1.0 - smoothstep(0.75, 1.0, abs(x) / wide);
          on *= smoothstep(0.22, 0.4, body);
          wetTilt.x += x / wide * on * 0.75; wetTilt.y += (bead - 0.5) * on * 1.1;
          film = max(film, on); wetGlint = max(wetGlint, on);
        }
        // Drops: lenses that cling, smaller ones between.
        if (uWet.z > 0.0 && wetNear > 0.0) for (int i = 0; i < 2; i++) {
          float cell = i == 0 ? 0.034 : 0.013; vec2 q = wetP / cell, id = floor(q), h = wetHash(id + float(i) * 31.0);
          if (h.x > uWet.z * 0.55) continue;
          vec2 k = wetHash(id + 91.0), off = fract(q) - 0.5 - (k - 0.5) * 0.45;
          off.y *= mix(1.0, 0.72, wetWallness);
          float r = 0.10 + 0.17 * h.y, d = length(off) / r;
          if (d < 1.0) { wetTilt = off / r * 0.85 * wetNear; film = max(film, wetNear); wetGlint = 0.6; }
        }
        // The film itself is never quite flat, and on a wall it is combed out downwards: a lamp in it is a soft brush of
        // light, not a disc.
        float comb = texture2D(uWetNoise, vec2(wetP.x / 0.34, wetP.y / 5.0)).a - 0.5 + (texture2D(uWetNoise, vec2(wetP.x / 0.09, wetP.y / 2.1)).a - 0.5) * 0.7 * wetMid;
        vec2 wetWave = (texture2D(uWetNoise, wetP * wetDown / 0.9 + vec2(0.0, uWetTime * 0.02)).rg - 0.5) * vec2(0.05, 0.12) + (texture2D(uWetNoise, wetP / 0.37).rg - 0.5) * 0.04
          + vec2(comb * 0.22 * wetWallness, 0.0);
        wetTilt = (wetTilt * wetMid + wetWave) * film;
        vec3 wetT = wetWallness > 0.5 ? normalize(vec3(wetFace.z, 0.0, -wetFace.x)) : vec3(1.0, 0.0, 0.0), wetB = wetWallness > 0.5 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
        normal = normalize(normal + (viewMatrix * vec4(wetT * wetTilt.x + wetB * wetTilt.y, 0.0)).xyz);
        diffuseColor.rgb *= mix(1.0, 1.0 - uWet.w, film) * (1.0 + 0.35 * wetGlint);
        roughnessFactor = mix(roughnessFactor, mix(0.13, 0.21, wetWallness) + 0.12 * (1.0 - wetSheet) - 0.10 * wetGlint * wetWallness, film);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        // Under a lamp a yard away the film would burn out: it is bright, not a light.
        reflectedLight.directSpecular *= 1.0 / (1.0 + max(max(reflectedLight.directSpecular.r, reflectedLight.directSpecular.g), reflectedLight.directSpecular.b) / 1.4);`);
  };
  material.customProgramCacheKey = () => `${key()}+wet-${!!round}`;
  material.needsUpdate = true;
  return material;
}

const photos = new Map<string, THREE.Texture>();
function photo(name: 'lining' | 'steel') {
  let t = photos.get(name);
  if (!t) {
    t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/wet/${name}.avif`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    photos.set(name, t);
  }
  return t;
}

/** `kind` is the photograph. `tint` multiplies it; `tile` is the metres one repeat covers. */
export function wetSteel(kind: 'lining' | 'steel', { tint = 0xffffff, tile = 2, scum = [], ...wet }: WetOptions & { tint?: THREE.ColorRepresentation; tile?: number; /** World heights where water stood long enough to leave a chalk line, at most 4 */ scum?: number[] } = {}) {
  const material = new THREE.MeshStandardMaterial({ color: tint, roughness: kind === 'steel' ? 0.42 : 0.5, metalness: kind === 'steel' ? 0.55 : 0, name: `wet-${kind}` });
  if (wet.round) material.defines = { WET_ROUND: 1 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWetPhoto = { value: photo(kind) };
    shader.uniforms.uWetScum = { value: Array.from({ length: 4 }, (_, i) => scum[i] ?? -999) };
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 steelN = dot(vWetN, vWetN) > 1e-6 ? normalize(vWetN) : vec3(0.0, 1.0, 0.0); vec2 steelP = (abs(steelN.y) > 0.7 ? vWetW.xz : wetWall(vWetW, steelN)) / ${tile.toFixed(3)};
      vec3 steelA = texture2D(uWetPhoto, steelP).rgb, steelB = texture2D(uWetPhoto, steelP * 0.37 + 0.31).rgb;
      diffuseColor.rgb *= mix(steelA, vec3(dot(steelA, vec3(0.3, 0.5, 0.2))), 0.45) * (0.95 + 2.2 * dot(steelB, vec3(0.33)));
      // Chalk where the water stood: a hard ragged top edge, then lime and rust that ran down from it.
      float chalk = 0.0, rust = 0.0; vec2 scumP = wetWall(vWetW, steelN);
      if (abs(steelN.y) < 0.5) for (int i = 0; i < 4; i++) {
        float rag = texture2D(uWetNoise, vec2(scumP.x / 3.1, 0.17 * float(i))).a - 0.5, fine = texture2D(uWetNoise, vec2(scumP.x / 0.42, scumP.y / 1.7)).a, d = uWetScum[i] + rag * 0.07 - scumP.y;
        float top = smoothstep(-0.012, 0.012, d), run = 0.10 + 0.9 * pow(fine, 3.0);
        chalk = max(chalk, top * exp(-max(d, 0.0) / (0.045 + 0.10 * run)) * (0.35 + 0.65 * fine)); rust = max(rust, top * exp(-max(d, 0.0) / (0.9 * run)) * smoothstep(0.52, 0.8, fine) * 0.5);
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.085, 0.035), rust); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.46, 0.42), chalk * 0.75);
      roughnessFactor = clamp(roughnessFactor + chalk * 0.3 + (dot(steelA, vec3(0.33)) - 0.45) * 0.5, 0.15, 1.0);`)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\nuniform sampler2D uWetPhoto; uniform float uWetScum[4];');
  };
  material.customProgramCacheKey = () => `wet-steel-${kind}-${tile}`;
  return wetten(material, wet);
}

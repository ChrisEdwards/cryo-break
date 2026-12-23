// The ring kit's material with water still on it. Same paints and vertex data as ring.ts, so any kit part can wear it
// (levels/kit/round.ts, `soaked`), with what wet-steel.ts adds (film, rivulets, hanging drops) and three
// things you only see on a surface that has been under water or that you climb past at arm's length: the mineral crust a
// waterline leaves, the stain below it, and paint with orange peel in it and chips through to primer and steel.
import type * as THREE from 'three';
import { RING, ringMaterial } from './ring';
import { paintIndex } from './ring-paints';
import { wetten, type WetOptions } from './wet-steel';

/** Holes in the paint `holed`: metres between centres, and their radius. */
const HOLES = { pitch: 0.088, r: 0.019, thick: 0.012 };

export interface RingWetOptions extends WetOptions {
  /** World heights where water stood long enough to leave a line, up to four. The surface below the highest is stained. */
  lines?: number[];
  /** Strength of the crust, 0..1. */
  crust?: number;
  /** Chips through enamel, 0..1. */
  chips?: number;
}

export function ringWet({ lines = [], crust = 0.8, chips = 0, ...wet }: RingWetOptions = {}) {
  const m = ringMaterial(), ring = m.onBeforeCompile, own = {
    uWetLines: { value: [0, 1, 2, 3].map((i) => lines[i] ?? -9999) as unknown as THREE.Vector4 }, uWetSkin: { value: [crust, chips, Math.max(-9999, ...lines)] as unknown as THREE.Vector3 },
  };
  // Order in the shader: the ring's paint, then these marks, then the water over both.
  m.onBeforeCompile = () => {};
  m.customProgramCacheKey = () => RING;
  wetten(m, wet);
  const water = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    Object.assign(shader.uniforms, own);
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        uniform float uWetLines[4]; uniform float uWetSkin[3];`)
      .replace('#include <roughnessmap_fragment>', `{
        // Perforated sheet: a true hole you see through up close, with the plate's thickness in it. Too far off to resolve,
        // it becomes the shade of sheet and holes averaged.
        if (int(vRing.r * 255.0 + 0.5) == ${paintIndex.holed}) {
          vec2 hx = dFdx(vRingUv), hy = dFdy(vRingUv), cell = vRingUv / ${HOLES.pitch.toFixed(4)};
          cell.x += 0.5 * mod(floor(cell.y), 2.0);
          float holePx = max(length(hx), length(hy)), solid = smoothstep(0.014, 0.026, holePx);
          vec2 q = (fract(cell) - 0.5) * ${HOLES.pitch.toFixed(4)};
          // How far the back of the hole has slid from the front, along the sheet, for this line of sight.
          vec3 wx = dFdx(vWetW), wy = dFdy(vWetW), eye = normalize(vWetW - cameraPosition), face = normalize(cross(wx, wy));
          float det = hx.x * hy.y - hx.y * hy.x; vec3 U = (wx * hy.y - wy * hx.y) / det, V = (wy * hx.x - wx * hy.x) / det;
          vec2 slide = vec2(dot(eye, U), dot(eye, V)) / max(abs(dot(eye, face)), 0.12) * ${HOLES.thick.toFixed(4)};
          float front = length(q), back = length(q + slide), edge = max(holePx, 0.0006), r = ${HOLES.r.toFixed(4)};
          if (front < r && back < r && solid < 0.5) discard;
          diffuseColor.rgb *= 1.7; // bare bright sheet: the palest thing in the tank, so cover reads from the door
          float bore = 1.0 - smoothstep(r - edge, r + edge * 0.5, front), rim = smoothstep(r + 0.0035, r + 0.001, front) * (1.0 - bore);
          diffuseColor.rgb *= mix(1.0, 0.14, bore * (1.0 - solid)) * (1.0 - 0.22 * solid) * (1.0 + 0.35 * rim * (1.0 - solid));
          diffuseColor.rgb *= 1.0 - 0.6 * bore * solid * (1.0 - smoothstep(0.03, 0.05, holePx));
        }
        vec3 skinN = normalize(vRingN + 1e-5); float skinWall = 1.0 - smoothstep(0.55, 0.85, abs(skinN.y)), skinPx = length(fwidth(vWetW));
        vec2 skinP = mix(vWetW.xz, wetWall(vWetW, skinN), step(0.5, skinWall));
        bool enamel = uRingPaint[int(vRing.r * 255.0 + 0.5) * 2].w < 0.5;
        float skinNear = 1.0 - smoothstep(0.0009, 0.0032, skinPx);
        if (enamel && skinNear > 0.0) ringN = normalize(ringN + vec3((texture2D(uWetNoise, skinP / 0.19).rg - 0.5) * 0.16 * skinNear, 0.0));
        if (enamel && uWetSkin[1] > 0.0 && skinPx < 0.02) {
          // Chips: rare islands of one noise, their edges broken by a finer one. A lip of primer, then steel that has started to rust.
          #define CHIP(p) (texture2D(uWetNoise, (p) / 2.3 + 0.41).a * 0.62 + texture2D(uWetNoise, (p) / 0.31).a * 0.38 + vRing.b * 0.06)
          float cut = 0.80 - 0.09 * uWetSkin[1], c0 = CHIP(skinP), soft = max(0.004, skinPx * 2.5), gone = smoothstep(cut, cut + soft, c0), bare = smoothstep(cut + 0.012, cut + 0.012 + soft, c0);
          if (gone > 0.0) {
            vec2 lean = vec2(CHIP(skinP + vec2(0.003, 0.0)), CHIP(skinP + vec2(0.0, 0.003))) - c0;
            float rust = texture2D(uWetNoise, skinP / 0.13).a;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.052, 0.038), gone);
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.17, 0.165, 0.155), vec3(0.22, 0.085, 0.03), smoothstep(0.42, 0.62, rust)), bare);
            ringRough = mix(ringRough, 0.62, gone); ringMetal = mix(ringMetal, 0.35, bare);
            ringN = normalize(ringN + vec3(lean * 14.0 * gone * (1.0 - bare * 0.7), 0.0));
          }
        }
        if (skinWall > 0.5 && uWetSkin[2] > -9000.0) {
          float crusty = 0.0, wander = (texture2D(uWetNoise, vec2(skinP.x / 3.1, 0.21)).a - 0.5) * 0.09 + (texture2D(uWetNoise, vec2(skinP.x / 0.47, 0.67)).a - 0.5) * 0.016;
          // Runs hang from the line in bunches: each a few fingers wide, no two as long, thinning to a stain.
          float lean = (texture2D(uWetNoise, vec2(skinP.x / 1.9, skinP.y / 1.1)).r - 0.5) * 0.05;
          float drip = texture2D(uWetNoise, vec2((skinP.x + lean) / 0.83, 0.3)).a * 0.45 + texture2D(uWetNoise, vec2((skinP.x + lean * 0.6) / 0.27, 0.71)).a * 0.55, grit = texture2D(uWetNoise, skinP / 0.21).a, thick = texture2D(uWetNoise, vec2(skinP.x / 5.3, 0.83)).a;
          for (int i = 0; i < 4; i++) {
            float up = skinP.y - uWetLines[i] - wander * (1.0 + 0.4 * float(i));
            if (up > 0.05 || up < -0.75) continue;
            float top = 1.0 - smoothstep(0.0, 0.012, up), run = smoothstep(0.46, 0.68, drip), band = 0.02 + 0.07 * thick, hang = 0.08 + 0.75 * run * thick;
            float line = smoothstep(-band, -band * 0.2, up) * smoothstep(0.2, 0.55, grit * 0.6 + thick * 0.45);
            crusty = max(crusty, top * max(line, run * exp(up / hang * 2.6) * smoothstep(-0.75, -0.5, up) * (0.45 + 0.6 * grit)));
          }
          float under = 1.0 - smoothstep(-0.02, 0.05, skinP.y - uWetSkin[2] - wander);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.83, 0.79), under * (0.6 + 0.4 * drip));
          // Years of water running down one place: broad dark streaks, floor to roof, that show from across the room.
          float sweep = texture2D(uWetNoise, vec2(skinP.x / 1.45, skinP.y * 0.035 + 0.11)).a * 0.6 + texture2D(uWetNoise, vec2(skinP.x / 0.39, skinP.y * 0.09)).a * 0.4;
          diffuseColor.rgb *= 1.0 - 0.42 * smoothstep(0.42, 0.68, sweep) * min(1.0, uWetSkin[0]);
          crusty *= uWetSkin[0];
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.37, 0.32) * (0.75 + 0.5 * grit), crusty * 0.8);
          ringRough = mix(ringRough, 0.88, crusty); ringMetal *= 1.0 - crusty;
          ringN = normalize(ringN + vec3((texture2D(uWetNoise, skinP / 0.09).rg - 0.5) * 0.9 * crusty * skinNear, 0.0));
        }
      }
      #include <roughnessmap_fragment>`);
    water(shader, renderer);
    ring(shader, renderer);
  };
  m.customProgramCacheKey = () => `ring-wet-${!!wet.round}`;
  return m;
}

// The long smears that lamps leave on a wet floor. A mirror gives each lamp's image; a film of water is all tiny slopes,
// so the image is drawn out toward you, many times taller than it is wide, and broken where the film is. Real specular
// can't do it here: most lamps in a room are lenses without a light, and a pooled one is spread by the floor's roughness.
// This lays the smears over the floor in one additive pass, from a list of lamps.
import * as THREE from 'three';
import { WATER_ORDER } from '../scene-snapshot';
import { rippleDetail } from './ice-detail';

export interface Streak { pos: THREE.Vector3Like; color: THREE.ColorRepresentation; /** 1 is a small wall lamp. */ strength: number; /** Metres across. */ width?: number }
const MAX = 20;
export function wetStreaks(plan: THREE.BufferGeometry, { lamps, block, floor, rills = 0, fray = 1 }: { lamps: Streak[]; /** A round pillar that hides lamps behind it. */ block: { x: number; z: number; r: number }; /** Height the lamps mirror in. */ floor: number; /** How much the film breaks the smears up: 1 is a patchy, half-dry floor, 0 an even film. */ fray?: number; /** Threads of water still running in to the pillar's foot, 0..1. */ rills?: number }) {
  if (lamps.length > MAX) throw new Error(`wetStreaks: ${lamps.length} lamps, at most ${MAX}`);
  const at = Array.from({ length: MAX }, (_, i) => { const l = lamps[i]; return new THREE.Vector4(l?.pos.x ?? 0, l?.pos.y ?? 0, l?.pos.z ?? 0, l ? (l.width ?? 0.35) / 2 : 0); });
  const color = Array.from({ length: MAX }, (_, i) => new THREE.Color(lamps[i]?.color ?? 0).multiplyScalar(lamps[i]?.strength ?? 0));
  const material = new THREE.ShaderMaterial({
    name: 'wet-streaks', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uAt: { value: at }, uColor: { value: color }, uBlock: { value: new THREE.Vector4(block.x, block.z, block.r, floor) }, uNoise: { value: null }, uTime: { value: 0 }, uLevel: { value: -9999 }, uStir: { value: 0 }, uRills: { value: rills }, uFray: { value: fray } },
    vertexShader: 'varying vec3 vW; uniform float uLevel; void main() { vec4 w = modelMatrix * vec4(position, 1.0); w.y = max(w.y, uLevel) + 0.007; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `
      varying vec3 vW; uniform vec4 uAt[${MAX}]; uniform vec3 uColor[${MAX}]; uniform vec4 uBlock; uniform sampler2D uNoise; uniform float uFray, uTime, uStir, uRills, uLevel;
      void main() {
        vec2 eye = cameraPosition.xz, here = vW.xz - eye; float far = length(here), up = cameraPosition.y - uBlock.w; vec2 dir = here / max(far, 0.01), side = vec2(-dir.y, dir.x);
        // Slopes in the film: coarse ones bend the smear, fine ones fray it.
        vec4 a = texture2D(uNoise, vW.xz / 1.7 + uTime * vec2(0.012, 0.009)), b = texture2D(uNoise, vW.xz / 0.43 - uTime * vec2(0.02, 0.013));
        float bend = ((a.r - 0.5) * 0.24 + (b.r - 0.5) * 0.16) * mix(0.5, 1.0, uFray), film = smoothstep(0.25, 0.62, a.a * 0.55 + b.a * 0.45), grain = 0.55 + 0.9 * b.a;
        vec3 sum = vec3(0.0);
        // Threads of water finding their way to the drain: they split, wander and pulse, and take the light twice.
        float rill = 0.0;
        if (uRills > 0.0) {
          vec2 c = vW.xz - uBlock.xy; float r = length(c), turn = atan(c.y, c.x);
          for (int i = 0; i < 2; i++) {
            // Each keeps to its own lane, so two never join up into a loop.
            float n = i == 0 ? 17.0 : 41.0, k = float(i) * 0.37, at = turn / 6.28318 * n, id = floor(at), h = fract(sin(mod(id, n) * 12.99 + k * 71.0) * 43758.5);
            float wander = (texture2D(uNoise, vec2(h * 5.0, r / 13.0)).r - 0.5) * 0.75 + (texture2D(uNoise, vec2(h * 9.0 + 0.4, r / 3.7)).r - 0.5) * 0.09;
            float x = (fract(at) - 0.5 - clamp(wander, -0.45, 0.45)) / n * 6.28318 * r;
            if (h > (i == 0 ? 0.62 : 0.4)) continue;
            float wide = (0.010 + 0.022 * h) * (1.0 + 0.6 * texture2D(uNoise, vec2(h * 7.0, r * 0.35 + uTime * 0.35)).a), px = fwidth(r) + 0.003;
            float start = 5.0 + 7.5 * fract(h * 17.0);
            rill = max(rill, (1.0 - smoothstep(wide * 0.5, wide + px, abs(x))) * (1.0 - smoothstep(start - 1.5, start, r)) * smoothstep(0.2, 0.6, texture2D(uNoise, vec2(h * 3.0, r * 0.22 + uTime * 0.25)).a) * wide / (wide + px));
          }
          rill *= uRills * step(uLevel, uBlock.w);
        }
        for (int i = 0; i < ${MAX}; i++) {
          if (uAt[i].w == 0.0) continue;
          vec2 to = uAt[i].xz - eye; float d = length(to), h = max(uAt[i].y - uBlock.w, 0.02);
          vec2 way = to / d; float along = dot(here, way), off = dot(here, vec2(-way.y, way.x));
          if (along < 0.2 || along > d) continue;
          // Where a mirror would show it, then how steep the film must be to show it here instead.
          float mirror = d * up / (up + h), pitch = up / max(along, 0.05) - h / max(d - along, 0.05);
          float wide = uAt[i].w * (0.55 + 0.45 * along / d) + 0.035 * along * 0.35, spread = 0.10 + 0.22 * uStir;
          float s = exp(-pow((off + bend * wide * 2.0) / wide, 2.0) * 1.4) * (exp(-pitch * pitch / (spread * spread)) * 0.55 + exp(-abs(pitch) / 0.32) * 0.45);
          // Glancing light is mirrored more; straight down hardly at all.
          float graze = 1.0 - up / length(vec2(up, along)); s *= 0.06 + 0.94 * graze * graze * graze;
          // Anything standing between hides it.
          vec2 ray = uAt[i].xz - vW.xz, c = uBlock.xy - vW.xz; float t = clamp(dot(c, ray) / dot(ray, ray), 0.0, 1.0);
          s *= smoothstep(uBlock.z - 0.05, uBlock.z + 0.15, length(c - ray * t));
          sum += uColor[i] * s;
        }
        gl_FragColor = vec4(sum * (mix(1.0, film * grain, uFray) + 2.2 * rill) + rill * vec3(0.016, 0.022, 0.021), 1.0);
      }`,
  });
  // Textures need a DOM, and tests build levels without one.
  material.onBeforeCompile = (shader) => { shader.uniforms.uNoise!.value = rippleDetail(); };
  const mesh = new THREE.Mesh(plan, material);
  mesh.name = 'Wet streaks'; mesh.renderOrder = WATER_ORDER + 5; mesh.frustumCulled = false; mesh.castShadow = false; mesh.userData.noShadow = true;
  return {
    mesh,
    /** A lamp's strength now, as a share of what it was given. */
    set(i: number, k: number) { color[i]!.set(lamps[i]!.color).multiplyScalar(lamps[i]!.strength * k); },
    /** `level` is the height of any water standing on the floor. */
    update(dt: number, stir = 0, level = -9999) {
      material.uniforms.uLevel!.value = level;
      material.uniforms.uTime!.value += dt; material.uniforms.uStir!.value = stir;
    },
  };
}

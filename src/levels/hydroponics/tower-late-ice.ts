// The ice the second visit brings: rime along every rail, icicles under it, and a crust on the towers' trays. It is
// built with the level and drawn only below the height the frost has climbed to, so it arrives as the cold does.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { ICE, clearIceMaterial } from '../../render/materials/ring-extras';
import { RING } from '../../render/materials/ring';
import { HALL_FROST, HALL_RING, hallRing, vaultPanels } from './hall-ring';
import { FIRST_TRAY, TRAY_PITCH } from './grow-tower';
import { fringe, rime } from '../kit/ice';
import { Part, hash, pick } from '../kit/paint';
import { TENDING_DECK, TOWERS, towerFoot } from './tower-layout';

const LATE_RING = 'hall-late-ring', LATE_ICE = 'hall-late-ice';
type Line = [a: V3, end: V3];
const lines = new WeakMap<LevelBuilder, Line[]>();
/** A guard rail's foot line. */
export function railToFreeze(b: LevelBuilder, a: V3, end: V3) {
  let list = lines.get(b); if (!list) lines.set(b, (list = []));
  list.push([a, end]);
}

/** Nothing above the frost's height, and nothing at all before it comes. */
function late<M extends THREE.Material>(m: M, name: string, milk = ''): M {
  const before = m.onBeforeCompile;
  m.name = name; m.customProgramCacheKey = () => name;
  m.onBeforeCompile = (shader, renderer) => {
    before.call(m, shader, renderer);
    shader.uniforms.uLate = HALL_FROST;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLate; uniform vec2 uLate;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvLate = (modelMatrix * vec4(transformed, 1.0)).xyz; if (uLate.y <= 0.0) gl_Position = vec4(0.0, 0.0, 0.0, 1.0);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLate; uniform vec2 uLate;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vLate.y > uLate.x + 0.9 * sin(vLate.x * 1.3) * sin(vLate.z * 1.7)) discard;')
      .replace('#include <opaque_fragment>', `${milk}\n#include <opaque_fragment>`);
  };
  return m;
}

export function lateIce(b: LevelBuilder, vault: (x: number, z: number) => number) {
  b.derive(LATE_RING, 'steel', () => late(hallRing(vaultPanels(vault)), LATE_RING));
  b.derive(LATE_ICE, 'ice', (m) => late(clearIceMaterial(m) as THREE.Material, LATE_ICE,
    // Clear ice vanishes against the pale drums: these froze fast, and hold enough air to show white down one side.
    'float white = clamp(0.35 + 0.65 * normal.x + 0.3 * normal.y, 0.0, 1.0); outgoingLight += vec3(0.20, 0.27, 0.26) * white; diffuseColor.a = max(diffuseColor.a, 0.3 + 0.55 * white);'));
  const { geo } = b;
  b.geo = (mat, g, o) => geo.call(b, mat === RING || mat === HALL_RING ? LATE_RING : mat === ICE ? LATE_ICE : mat, g, { ...o, castShadow: false });
  try {
    (lines.get(b) ?? []).forEach(([a, end], n) => {
      const L = Math.hypot(end[0] - a[0], end[1] - a[1], end[2] - a[2]); if (L < 0.5) return;
      const pieces = Math.max(1, Math.round(L / 3)), at = (t: number, h: number): V3 => [a[0] + (end[0] - a[0]) * t, a[1] + (end[1] - a[1]) * t + h, a[2] + (end[2] - a[2]) * t];
      // Thickest over the pit and along the bridge, where the cold comes up.
      const over = Math.abs((a[0] + end[0]) / 2 - 100) < 14 && (a[2] + end[2]) / 2 > -134 ? 1 : 0.62;
      for (let i = 0; i < pieces; i++) {
        const p = new Part(), t0 = (i + 0.02) / pieces, t1 = (i + 0.98) / pieces, seed = n * 13 + i;
        rime(p, at(t0, 1.105), at(t1, 1.105), { r: 0.036 * (0.7 + 0.3 * over), seed, cover: 0.95, step: 0.12, needles: 6 });
        rime(p, at(t0, 0.556), at(t1, 0.556), { r: 0.02, seed: seed + 5, cover: 0.7, step: 0.16, needles: 2 });
        fringe(p, at(t0, 1.05), at(t1, 1.05), { max: 1.0 * over, density: 7, seed, cover: 0.78 });
        if (over === 1) fringe(p, at(t0, 0.02), at(t1, 0.02), { max: 0.9, density: 5, seed: seed + 9, cover: 0.55, far: true });
        p.place(b, [0, 0, 0]);
      }
    });
    TOWERS.forEach(([x, z, height], n) => {
      const foot = towerFoot(n);
      for (let y = FIRST_TRAY; y < height - 2.4 && foot + y < TENDING_DECK + 9; y += TRAY_PITCH) {
        const p = new Part(), steps = 14;
        for (let k = 0; k < steps; k++) {
          if (hash(n, y, k) < 0.16) continue;
          const at = (q: number, r: number, h: number): V3 => [r * Math.cos(q), h, r * Math.sin(q)], q0 = k / steps * Math.PI * 2, q1 = q0 + Math.PI * 2 / steps, seed = n * 50 + y * 3 + k;
          rime(p, at(q0, 1.75, 0.215), at(q1, 1.75, 0.215), { r: 0.034, seed, cover: 0.9, step: 0.13, needles: 5 });
          if (hash(n, y, k, 2) < 0.6) fringe(p, at(q0, 1.765, 0.07), at(q1, 1.765, 0.07), { max: pick(0.3, 0.95, n, y, k), density: 8, seed, cover: 0.75, far: foot + y > TENDING_DECK + 3 });
        }
        p.place(b, [x, foot + y, z]);
      }
    });
  } finally { b.geo = geo; }
}

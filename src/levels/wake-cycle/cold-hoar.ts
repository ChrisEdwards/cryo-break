// The fur on every cold edge in the room: longest up in the steel, under the ledges and round the freight, short by the
// floor, none on a screen, a print or a grip. One draw for the lot, and it goes with the melt front.
import type { LevelBuilder } from '../../game/level';
import { feather, HOAR, type FeatherOptions } from '../../render/materials/hoar-feather';
import type { V3 } from '../kit/shape';
import { liquid } from './cold-gear';
import { EAVES, FRAME_EDGE, FRAMES, HALL, MONITOR_Z, portal, STEEL, STOREY } from './cold-shell';
import { CRANE, DEWARS } from './coldstorage-props';
import { DECK, EDGE, POSTS, RAILS, RAMP, rampY } from './cold-walk';

type Fur = (path: readonly V3[], out: V3 | ((at: V3) => V3), o: FeatherOptions) => void;
const ring = (x: number, y: number, z: number, r: number, n = 24): V3[] => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; });

export function buildColdHoar(b: LevelBuilder) {
  const fur: Fur = (path, out, o) => b.geo(HOAR, feather(path, out, o), { nativeUV: true, castShadow: false });
  for (const f of [steel, runway, ledges, walk, freight, tanks]) f(fur);
}

function steel(fur: Fur) {
  const [half, deep] = FRAME_EDGE;
  for (const at of FRAMES) for (const s of [-1, 1]) {
    const line = portal(deep - 0.02).map(([z, y]): V3 => [at - 0.25 + s * (half - 0.02), y, -68 - z]).slice(1, -1), out = ([, y, z]: V3): V3 => [s * 1.4, y > 9.8 ? -1 : -0.2, z > -81 ? -1 : 1];
    for (const z of [line[0]![2], line.at(-1)![2]]) fur([[line[0]![0], 0.5, z], [line[0]![0], 4.1, z]], [s * 1.4, 0, z > -81 ? -1 : 1], { h: 0.08, seed: at + s + z });
    fur(line, out, { h: 0.14, seed: at + s, splay: 0.5 });
  }
  for (const x of STEEL) {
    for (const [from, to] of [[-94, -85.1], [-79, -68]] as const) for (const s of [-1, 1]) {
      fur([[x + s * 0.2, 9.41, from], [x + s * 0.2, 9.41, to]], [s, -0.7, 0], { h: 0.16, seed: x + s + from }); fur([[x + s * 0.19, 9.81, from], [x + s * 0.19, 9.81, to]], [s, 1, 0], { h: 0.12, seed: x * 2 + s + from });
    }
    for (const [z, s] of [[-68, -1], [-94, 1]] as const) for (const e of [-1, 1]) fur([[x + e * 0.33, 0.6, z + s * 0.34], [x + e * 0.33, 9.2, z + s * 0.34]], [e, 0, s], { h: 0.09, seed: x + z + e });
    // Mains: white along the top where the cold lies on them, and a beard below.
    for (const [from, to] of [[-93.6, -85.5], [-78.6, -68.4]] as const) { fur([[x - 0.4, 8.73, from], [x - 0.4, 8.73, to]], [0, 1, 0], { h: 0.09, seed: x + from, splay: 0.9 }); fur([[x - 0.4, 8.51, from], [x - 0.4, 8.51, to]], [0, -1, 0], { h: 0.13, seed: x - from, splay: 0.7 }); }
  }
}

/** The crane's girders: white along both flanges, inside and out, and on the ties over them. */
function runway(fur: Fur) {
  const { z, railY, gauge } = CRANE, x0 = 26.75, x1 = 45.55;
  for (const s of [-1, 1]) for (const e of [-1, 1]) for (const [y, up, h] of [[0.56, 1, 0.13], [0.46, -0.7, 0.1], [0.12, 0.8, 0.09], [0.04, -1, 0.14]] as const) { const at = z + s * gauge + e * (y > 0.3 ? 0.2 : 0.16); fur([[x0, railY + y, at], [x1, railY + y, at]], [0, up, e], { h, seed: s * 7 + e * 3 + y }); }
  for (const x of [-8.35, -4.18, 0, 4.18, 8.35]) for (const e of [-1, 1]) for (const u of [-1, 1]) fur([[36.15 + x + e * 0.16, railY + 0.66 + u * 0.09, z - 1.45], [36.15 + x + e * 0.16, railY + 0.66 + u * 0.09, z + 1.45]], [e, u, 0], { h: 0.12, seed: x + e + u });
}

function ledges(fur: Fur) {
  // Round the walls that carry the band of light; bare behind the big monitor.
  const corners = HALL.map(([x, z]): V3 => [x, 0, z]), inset = 0.15;
  corners.forEach((a, i) => {
    const c = corners[(i + 1) % corners.length]!, dx = c[0] - a[0], dz = c[2] - a[2], L = Math.hypot(dx, dz); if ((a[2] === -94 && c[2] === -94) || (a[0] === 47 && c[0] === 47)) return;
    const flip = -dz * (34 - a[0]) + dx * (-81 - a[2]) < 0 ? -1 : 1, nx = -dz / L * flip, nz = dx / L * flip, on = (t: number, y: number, d: number): V3 => [a[0] + dx * t + nx * d, y, a[2] + dz * t + nz * d];
    const mid = (MONITOR_Z - a[2]) / dz, spans: [number, number][] = a[0] === 21 && c[0] === 21 ? [[0, mid - 1.85 / L], [mid + 1.85 / L, 1]] : [[0, 1]];
    for (const [t0, t1] of spans) for (const [y, up, h] of [[STOREY + 0.36, 1, 0.13], [STOREY, -1, 0.1]] as const) fur([on(t0, y, inset), on(t1, y, inset)], [nx * 0.7, up, nz * 0.7], { h, seed: i * 5 + t0 + y });
    for (const s of [-1, 1]) fur([on(0, EAVES + s * 0.13, 0.19), on(1, EAVES + s * 0.13, 0.19)], [nx, s * 0.6, nz], { h: 0.16, seed: i * 3 + s });
  });
  // The guard: on every transom, and under the beam over it.
  for (const [y, h] of [[0.47, 0.06], [2.39, 0.06], [4.76, 0.08], [7.24, 0.1]] as const) fur([[25, y, -93.99], [47, y, -93.99]], [0, 1, 0.6], { h, seed: y });
  fur([[25, 9.7, -93.97], [47, 9.7, -93.97]], [0, -1, 0.7], { h: 0.18, seed: 5 });
}

function walk(fur: Fur) {
  const end = RAILS[1]![1];
  fur([[EDGE - 0.1, DECK + 0.02, -94], [EDGE - 0.1, DECK + 0.02, end]], [-1, 0.5, 0], { h: 0.08, seed: 2 }); fur([[EDGE - 0.04, DECK - 0.42, -94], [EDGE - 0.04, DECK - 0.42, end]], [-0.7, -1, 0], { h: 0.13, seed: 3 });
  for (const [from, to] of RAILS) for (const [y, h] of [[1.08, 0.055], [0.59, 0.03], [0.18, 0.03]] as const) fur([[EDGE, DECK + y, from], [EDGE, DECK + y, to]], [0, 1, 0], { h, seed: from + y, splay: 0.8 });
  for (const z of POSTS) for (const e of [-1, 1]) fur([[42.92, 0.5, z + e * 0.18], [42.92, 4.3, z + e * 0.18]], [-1, 0, e], { h: 0.06, seed: z + e });
  const { width, z, foot, top } = RAMP;
  for (const s of [-1, 1]) {
    const at = (x: number, y: number, d = 0): V3 => [x, rampY(x) + y, z + s * (width / 2 + 0.05 + d)];
    for (const [y, h] of [[1.1, 0.05], [0.6, 0.03]] as const) fur([at(foot + 0.1, y), at(top - 0.06, y)], [0, 1, 0], { h, seed: s * 3 + y, splay: 0.8 });
    fur([at(foot + 1, -0.39, 0.02), at(top, -0.39, 0.02)], [0, -1, s * 0.8], { h: 0.11, seed: s * 5 });
  }
}

function freight(fur: Fur) {
  for (const x of STEEL) for (const [i, z] of [-78.67, -85.53, -89.03].entries()) {
    const seed = x + i * 7;
    for (const y of [3.55, 4.4, 5.25]) fur(ring(x, y + 0.03, z, 0.66), ([px, , pz]) => [px - x, 0.6, pz - z], { h: 0.05, seed: seed + y, splay: 0.4 });
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, X = x + Math.cos(a) * 0.75, Z = z + Math.sin(a) * 0.75; fur([[X, 3.05, Z], [X, 5.7, Z]], [Math.cos(a), 0, Math.sin(a)], { h: 0.045, seed: seed + k * 3, splay: 0.7 }); }
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + i, X = x + Math.cos(a) * 0.045, Z = z + Math.sin(a) * 0.045; fur([[X, 6.1, Z], [X, 9, Z]], [Math.cos(a), 0.2, Math.sin(a)], { h: 0.075, seed: seed + k, splay: 0.5 }); }
  }
}

function tanks(fur: Fur) {
  for (const { base: [x, , z], r, h } of DEWARS) {
    for (const s of [-1, 1]) fur(ring(x, liquid(h) + s * 0.045, z, r + 0.02, 32), ([px, , pz]) => [px - x, s * r * 0.7, pz - z], { h: 0.08, seed: x + s, splay: 0.45 });
    fur(ring(x, h + 0.03, z, r * 0.4, 20), ([px, , pz]) => [px - x, r * 0.3, pz - z], { h: 0.06, seed: x + 7, splay: 0.5 });
  }
}

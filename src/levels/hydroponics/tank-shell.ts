// The header tank itself: a coated drum of welded plate, stiffened from inside, under a stepped and lagged dome, on a
// dished steel floor. Fittings are what a tank has: depth board, level wells, conduits, an overflow, lamps you can reach.
import * as THREE from 'three';
import type { V3 } from '../../game/level';
import { pick } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { box, extrude, Faces, turn, unit, type V2, type Vert } from '../kit/shape';
import { junction, joint, risers } from './main-pipe';
import { bead, boltCircle, facing, lineOf, Part, pol, pool, print, rect, ringBar, shell, type Gap } from '../kit/round';
import { DISH, dishHeight, DOME, HIGH_SHELF, INSPECTION, LOW_LAMPS, LOW_SHELF, MOUTHS, TANK_FLOOR, TANK_R, WALL_FOOT } from './riser-layout';

const PALE = 0xdcefe8;
const W = TANK_R - 0.004;
const eaves = TANK_FLOOR + DOME[0].y0;
/** Heights the water stood at, over the tank's floor. */
export const TIDES = [1.25, 2.3, 4.85, 5.6].map((h) => TANK_FLOOR + h);
/** The holes the side pipes come through. */
export const portGaps: Gap[] = MOUTHS.map((angle) => ({ from: angle - 5, to: angle + 5, y0: WALL_FOOT - 0.1, y1: WALL_FOOT + 2.3 }));
const nearPort = (deg: number, margin: number) => MOUTHS.some((m) => Math.abs(((deg - m + 540) % 360) - 180) < margin);

export function tankWall(p: Part) {
  shell(p, W, { side: 'in', courses: [WALL_FOOT - 0.06, WALL_FOOT + 1.86, WALL_FOOT + 3.78, WALL_FOOT + 5.7, eaves + 0.03], plates: 11, start: 7, paint: 'tankLining', weld: 'tankLining', gaps: portGaps, step: 3, seed: 12 });
  // Stiffeners: a tee up the wall every fifteen degrees, broken where the shelves tie in, and two hoops.
  for (let deg = 0; deg < 360; deg += 15) {
    const foot = nearPort(deg, 9) ? WALL_FOOT + 2.62 : WALL_FOOT, coat = { slide: true as const, shade: pick(0.88, 1.06, deg) };
    const q = new Part(), h = eaves - foot - 0.06;
    q.add('tankLining', box(0.026, h, 0.09, 0.004, { open: ['-z'] }).translate(0, h / 2, 0.045), coat);
    q.add('tankLining', box(0.1, h, 0.018, 0.005).translate(0, h / 2, 0.095), coat);
    if (foot === WALL_FOOT) q.add('tankLining', box(0.16, 0.2, 0.14, 0.006, { open: ['-z', '-y'] }).translate(0, 0.1, 0.07), coat);
    p.mergeAt(q, facing(W, deg, foot, 'in'));
  }
  for (const y of [WALL_FOOT + 1.42, LOW_SHELF + 1.78, HIGH_SHELF + 0.82]) {
    const gaps = y < WALL_FOOT + 2.3 ? portGaps : [];
    const spans: [number, number][] = gaps.length ? [[MOUTHS[1] + 6.4, MOUTHS[0] - 6.4], [MOUTHS[0] + 6.4, MOUTHS[1] + 353.6]] : [[0, 360]];
    for (const [a, c] of spans) p.add('tankLining', ringBar([[W, y - 0.012], [W, y + 0.012], [W - 0.1, y + 0.012], [W - 0.1, y + 0.05], [W - 0.118, y + 0.05], [W - 0.118, y - 0.05], [W - 0.1, y - 0.05], [W - 0.1, y - 0.012]], a, c, { bevel: 0.003, step: 3 }), { slide: true, shade: 0.94 });
  }
  // A cove at the foot, where the floor's weld is, and what settled there.
  for (const [a, c] of [[MOUTHS[1] + 5.4, MOUTHS[0] - 5.4], [MOUTHS[0] + 5.4, MOUTHS[1] + 354.6]] as const) p.add('tankDark', ringBar([[W, WALL_FOOT - 0.01], [W, WALL_FOOT + 0.11], [W - 0.012, WALL_FOOT + 0.11], [W - 0.1, WALL_FOOT + 0.012], [W - 0.1, WALL_FOOT - 0.01]], a, c, { bevel: 0.003, step: 3 }), { slide: true });
  for (let i = 0; i < 34; i++) {
    const deg = i * 10.6 + pick(-4, 4, i), high = i % 3 === 0; if (nearPort(deg, 8)) continue;
    const h = pick(0.5, high ? 2.4 : 1.4, i, 2), top = high ? WALL_FOOT + pick(3.6, 7, i, 5) : WALL_FOOT + pick(1.2, 2.5, i, 6);
    print(p, { kind: i % 4 === 1 ? 'rust' : i % 4 === 2 ? 'drip' : 'leak', w: pick(0.16, 0.5, i, 3), h, seed: i, strength: pick(0.35, 0.8, i, 4) }, W, deg, top - h / 2, 'in');
  }
}

/** The run of trays under the eaves, and everything that comes down from it. */
export function tankServices(p: Part) {
  const y = eaves - 0.42, coat = { slide: true as const };
  // Two lines ride the wall all the way round on brackets, with the lamp cable strapped under them.
  for (const [paint, h, r, out] of [['red', 0.1, 0.032, 0.16], ['amber', 0, 0.024, 0.15], ['stainless', -0.075, 0.018, 0.15], ['rubber', -0.12, 0.012, 0.14]] as const) p.add(paint, ringBar(Array.from({ length: 8 }, (_, i): V2 => [W - out + Math.cos(i * Math.PI / 4) * r, y + h + Math.sin(i * Math.PI / 4) * r]), 0, 360, { bevel: 0, step: 3 }), coat);
  for (let deg = 3.75; deg < 360; deg += 7.5) p.mergeAt(new Part().add('galv', box(0.04, 0.34, 0.02, 0.004).translate(0, 0, 0.105), coat).add('galv', box(0.04, 0.03, 0.1, 0.004, { open: ['-z'] }).translate(0, 0.13, 0.05), coat).add('galv', box(0.04, 0.03, 0.1, 0.004, { open: ['-z'] }).translate(0, -0.13, 0.05), coat), facing(W, deg, y, 'in'));
  const steel = { r: 0.026, paint: 'stainless' as const }, grey = { r: 0.02, paint: 'pvcGrey' as const }, thin = { r: 0.011, paint: 'rubber' as const };
  const drop = (deg: number, low: number, pipes: { r: number; paint: 'stainless' | 'pvcGrey' | 'rubber' | 'amber' }[]) => risers(p, W, deg, low, y - 0.1, pipes, { side: 'in', every: 1.5 });
  drop(311, WALL_FOOT + 1.75, [steel, steel, thin]); p.mergeAt(junction('DRAIN PROBE', { glands: 1, top: 3, w: 0.28, h: 0.34 }), facing(W, 311, WALL_FOOT + 1.55, 'in'));
  drop(39, WALL_FOOT + 1.6, [steel, grey]); p.mergeAt(junction('LAMPS EAST', { glands: 2, top: 2, paint: 'castDark' }), facing(W, 39, WALL_FOOT + 1.42, 'in'));
  drop(232, WALL_FOOT + 1.9, [steel, thin, thin]); p.mergeAt(junction('HULL SENSOR', { glands: 2, top: 3 }), facing(W, 232, WALL_FOOT + 1.7, 'in'));
  drop(122, LOW_SHELF + 0.95, [steel, grey]); p.mergeAt(junction('LAMPS SOUTH', { glands: 0, top: 2, paint: 'castDark' }), facing(W, 122, LOW_SHELF + 0.8, 'in'));
  drop(97, HIGH_SHELF - 1.55, [grey, thin]); drop(338, HIGH_SHELF - 1.4, [steel, steel]);

  // Depth board: a white plate in tenths, floor to brim. Someone stood on each shelf and read it.
  const board = new Part(), H = eaves - WALL_FOOT - 1.05;
  board.add('white', box(0.3, H, 0.014, 0.004).translate(0, H / 2, 0.06), { wear: 1 });
  for (let k = 0; k <= H * 10; k++) board.add('black', box(k % 5 ? 0.05 : 0.11, 0.014, 0.003, 0.0006, { open: ['-z'] }).translate(-0.145 + (k % 5 ? 0.025 : 0.055), 0.02 + k / 10, 0.0685), {});
  for (let k = 1; k <= H * 2; k++) board.decal({ kind: 'stencil', text: k % 2 ? `${(k / 2).toFixed(1)}` : `${k / 2} M`, size: k % 2 ? 0.075 : 0.13, worn: 0.2, color: 0x16191a }, 0.055, k / 2 + 0.02, 0.0675);
  for (let h = 0.2; h < H; h += 0.9) board.add('galv', box(0.36, 0.05, 0.05, 0.004, { open: ['-z'] }).translate(0, h, 0.026), {});
  p.mergeAt(board, facing(W, 52, WALL_FOOT + 0.25, 'in'));
  // The well its float ran in: a slotted pipe beside it.
  const well = new Part(); well.add('stainless', lineOf([[0, 0, 0.13], [0, 3, 0.13], [0, H + 0.2, 0.13]], 0.055, 16), { slide: true });
  for (let h = 0.3; h < H; h += 0.16) well.add('black', box(0.012, 0.08, 0.004, 0.001).translate(0, h, 0.185), {});
  for (let h = 0.35; h < H; h += 1.1) well.add('galv', box(0.2, 0.045, 0.13, 0.004, { open: ['-z'] }).translate(0, h, 0.065), {});
  p.mergeAt(well, facing(W, 54.4, WALL_FOOT + 0.25, 'in'));

  // The overflow, high on the wall, with the streak of eleven years under it.
  const spill = new Part();
  spill.add('tankLining', box(1.5, 0.62, 0.34, 0.02, { open: ['-z'] }).translate(0, 0, 0.17), { slide: true }); spill.add('black', box(1.3, 0.2, 0.01, 0.002).translate(0, 0.1, 0.342), {});
  for (let x = -0.6; x <= 0.61; x += 0.1) spill.add('stainless', box(0.014, 0.22, 0.02, 0.003).translate(x, 0.1, 0.35), {});
  spill.decal({ kind: 'plate', title: 'OVERFLOW', lines: ['TO QUENCH RETURN'], w: 0.3, h: 0.12 }, 0, -0.17, 0.341);
  p.mergeAt(spill, facing(W, 82, HIGH_SHELF + 0.75, 'in')); print(p, { kind: 'leak', w: 1.1, h: 2.2, seed: 2, strength: 0.9 }, W, 82, HIGH_SHELF - 0.7, 'in');

  // Names, big enough to read across the water.
  for (const [deg, h] of [[134, 5.45], [354, 5.0], [247.5, 1.95]] as const) {
    print(p, { kind: 'stencil', text: 'HEADER TANK 1', size: 0.42, worn: 0.28, color: 0xc9d2c6 }, W, deg, WALL_FOOT + h, 'in');
    print(p, { kind: 'stencil', text: '3100 CUBIC METRES', size: 0.13, worn: 0.3, color: 0xc9d2c6 }, W, deg, WALL_FOOT + h - 0.36, 'in');
  }
  p.mergeAt(new Part().decal({ kind: 'warning', title: 'DEEP WATER', text: 'NO LONE WORKING', w: 0.6, h: 0.32 }, 0, 0, 0.004), facing(W, 202.5, WALL_FOOT + 1.95, 'in'));
}

/** Wall-pack lamps in their guards. The script owns the lenses: they burn low through the fight and wake after it. */
export function inspectionLamps(p: Part) {
  for (const [deg, y] of INSPECTION) {
    const q = new Part(), L = 0.98;
    q.add('castGrey', box(L + 0.1, 0.27, 0.05, 0.014, { open: ['-z'] }).translate(0, 0, 0.025), { slide: true });
    q.add('castGrey', extrude([[0.05, -0.12], [0.13, -0.1], [0.13, -0.085], [0.07, -0.085], [0.07, 0.085], [0.15, 0.085], [0.16, 0.105], [0.05, 0.13]], L, { bevel: 0.004 }).rotateY(-Math.PI / 2).translate(L / 2, 0, 0), { slide: true });
    for (const s of [-1, 1]) q.add('castGrey', box(0.03, 0.25, 0.12, 0.008, { open: ['-z'] }).translate(s * L / 2, 0, 0.09), { slide: true });
    for (let x = -0.36; x <= 0.37; x += 0.18) q.add('stainless', lineOf([[x, -0.1, 0.1], [x, -0.07, 0.165], [x, 0, 0.18], [x, 0.07, 0.17], [x, 0.1, 0.13]], 0.006, 6), {});
    for (const h of [-0.035, 0.035]) q.add('stainless', lineOf([[-0.47, h, 0.17], [0, h, 0.182], [0.47, h, 0.17]], 0.005, 6), {});
    q.add('rubber', lineOf([[0.42, 0.12, 0.05], [0.44, 0.24, 0.04], [0.44, 0.5, 0.02]], 0.011), {});
    pool(p, PALE, 0.09, 3.4, 3.0, W, deg, y - 0.3, 'in');
    p.mergeAt(q, facing(W, deg, y, 'in'));
  }
  // Low wall packs round the foot of the wall: amber by the way up, pale elsewhere. Their light lies long in the wet.
  for (const { deg, color, strength } of LOW_LAMPS) {
    const q = new Part(), y = WALL_FOOT + 0.62;
    q.add('castGrey', box(0.4, 0.21, 0.05, 0.016, { open: ['-z'] }).translate(0, 0, 0.025), { slide: true });
    q.add('castGrey', extrude([[0.05, 0.05], [0.13, 0.062], [0.14, 0.08], [0.05, 0.1]], 0.38, { bevel: 0.004 }).rotateY(-Math.PI / 2).translate(0.19, 0, 0), { slide: true });
    q.lens(box(0.31, 0.105, 0.05, 0.02).translate(0, -0.012, 0.072), color, strength);
    for (const x of [-0.1, 0, 0.1]) q.add('stainless', lineOf([[x, -0.085, 0.05], [x, -0.06, 0.108], [x, 0.05, 0.108], [x, 0.07, 0.06]], 0.0055, 6), {});
    q.add('stainless', lineOf([[-0.18, -0.01, 0.06], [-0.15, -0.01, 0.112], [0.15, -0.01, 0.112], [0.18, -0.01, 0.06]], 0.005, 6), {});
    q.add('galv', lineOf([[0.12, 0.1, 0.03], [0.12, 0.3, 0.03], [0.12, 0.72, 0.03]], 0.011, 8), {});
    pool(p, color, 0.2, 2.1, 1.5, W, deg, y - 0.12, 'in');
    p.mergeAt(q, facing(W, deg, y, 'in'));
  }
}

/** One bay of quilted lagging between two ribs: a grid of puffed cells whose hems fall on the photograph's. */
function lagging(r0: number, r1: number, y0: number, y1: number, from: number, to: number, seed: number): THREE.BufferGeometry {
  const f = new Faces(), L = Math.hypot(r0 - r1, y1 - y0), rows = Math.max(1, Math.round(L / 0.95)), cols = Math.max(1, Math.round((to - from) * Math.PI / 180 * (r0 + r1) / 2 / 0.95)), S = 4;
  const slope: V2 = [(r0 - r1) / L, (y1 - y0) / L], hump = (t: number) => Math.max(0, Math.sin(Math.PI * t)) ** 0.6;
  const at = (u: number, v: number): V3 => { // u across the bay, v from the wall in
    const cu = u * cols, cv = v * rows, k = hump(cu % 1) * hump(cv % 1), sag = 0.075 * k * (0.8 + 0.4 * pick(0, 1, seed, Math.floor(cu), Math.floor(cv))) + 0.05 * Math.sin(Math.PI * u), r = r0 + (r1 - r0) * v, a = from + (to - from) * u;
    return pol(r - sag * slope[1], a, y0 + (y1 - y0) * v - sag * slope[0]);
  };
  const nu = cols * S, nv = rows * S, e = 0.002, grid: Vert[][] = [];
  for (let i = 0; i <= nu; i++) { grid.push([]); for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, q = at(u, v), a = at(Math.min(1, u + e), v), b = at(Math.max(0, u - e), v), c = at(u, Math.min(1, v + e)), d = at(u, Math.max(0, v - e));
    const s = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], t = [c[0] - d[0], c[1] - d[1], c[2] - d[2]], n = unit([s[1]! * t[2]! - s[2]! * t[1]!, s[2]! * t[0]! - s[0]! * t[2]!, s[0]! * t[1]! - s[1]! * t[0]!]), down = n[1] > 0 ? -1 : 1;
    const hem = Math.min(1, hump((i % S) / S) * hump((j % S) / S) * 3);
    grid[i]!.push({ p: q, n: [n[0] * down, n[1] * down, n[2] * down], uv: [u * cols, v * rows], shade: 0.62 + 0.4 * hem });
  } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) f.quad(grid[i]![j]!, grid[i + 1]![j]!, grid[i + 1]![j + 1]!, grid[i]![j + 1]!);
  return f.build();
}

const FIRST_RIB = 8, RIB = 30;
export function tankDome(p: Part) {
  DOME.forEach(({ r0, r1, y0, y1 }, k) => {
    const [a, c] = [TANK_FLOOR + y0, TANK_FLOOR + y1], half = [0.62, 0.95, 1.9][k]!, outer = k ? r0 - 0.06 : W - 0.02;
    for (let i = 0; i < 12; i++) {
      const deg = FIRST_RIB + i * RIB;
      p.add('quiltDark', lagging(outer, r1 + 0.05, a + 0.02, c + 0.02, deg + half, deg + RIB - half, i * 7 + k), { shade: pick(0.86, 1.12, i, k), slide: [Math.floor(pick(0, 4, i, k)), Math.floor(pick(0, 4, i, k, 2))] });
      rib(p, outer - 0.02, r1 + 0.02, a - 0.02, c - 0.02, deg, k);
      // A lighter purlin between, on the lagging's own hem.
      if (k < 2) for (const t of k ? [0.5] : [1 / 3, 2 / 3]) p.add('galvDark', tilted(outer, r1, a, c, deg + RIB * t, 0.05, 0.05, 0.055), { slide: true });
    }
    // Battens the other way.
    for (const t of k === 0 ? [0.27, 0.52, 0.76] : [0.5]) { const r = outer + (r1 - outer) * t, y = a + (c - a) * t; p.add('galvDark', ringBar(rect(r - 0.03, r + 0.03, y - 0.075, y - 0.035), 0, 360, { step: 5, bevel: 0.004 }), { slide: true }); }
  });
  // The steps: a ring girder at each, its web clad and vented, with a flange below that carries the ribs.
  for (const [k, r] of [[1, DOME[1].r0], [2, DOME[2].r0]] as const) {
    const low = TANK_FLOOR + DOME[k - 1]!.y1, high = TANK_FLOOR + DOME[k]!.y0;
    p.add('steel', ringBar(rect(r - 0.02, r + 0.06, low - 0.1, high + 0.06), 0, 360, { step: 5 }), { slide: true, shade: 0.9 });
    p.add('steel', ringBar(rect(r - 0.12, r + 0.2, low - 0.16, low - 0.1), 0, 360, { step: 3, bevel: 0.008 }), { slide: true, wear: 1 });
    p.add('steel', ringBar(rect(r - 0.1, r + 0.02, high - 0.03, high + 0.02), 0, 360, { step: 4 }), { slide: true });
    const n = k === 1 ? 24 : 12;
    for (let i = 0; i < n; i++) {
      const deg = FIRST_RIB + (i + 0.5) * 360 / n, w = 360 / n * Math.PI / 180 * r * 0.34, q = new Part();
      q.add(i % 3 ? 'tankDark' : 'galvDark', box(w * 1.7, high - low - 0.1, 0.03, 0.008, { open: ['-z'], border: 0.3 }).translate(0, 0, 0.035), { slide: true, shade: pick(0.85, 1.15, i, k) });
      if (i % 3 === 0) for (let h = -0.2; h < 0.21; h += 0.055) q.add('black', box(w * 1.4, 0.02, 0.006, 0.001).translate(0, h, 0.05), {});
      for (const x of [-1, 1]) for (const h of [-1, 1]) q.add('stainless', hexBolt(0.013).translate(x * w * 0.76, h * (high - low) * 0.36, 0.05), {});
      p.mergeAt(q, facing(r - 0.02, deg, (low + high) / 2, 'in'));
    }
    boltCircle(p, r - 0.06, low - 0.16, 72, 0.017, false);
  }
  // Six floods on the first girder throw light up the lagging: without them the roof would be a black lid.
  for (let i = 0; i < 6; i++) {
    const deg = 38 + i * 60, y = TANK_FLOOR + DOME[0].y1 - 0.2, q = new Part();
    q.add('castDark', box(0.42, 0.16, 0.2, 0.016).rotateX(0.7), { slide: true });
    q.lens(box(0.36, 0.11, 0.012, 0.003).translate(0, 0, 0.1).rotateX(0.7 - Math.PI / 2 + 0.35), PALE, 1.1);
    for (const s of [-1, 1]) q.add('galv', box(0.014, 0.22, 0.05, 0.003).translate(s * 0.225, 0.1, 0), {});
    p.mergeAt(q, facing(DOME[1].r0 + 0.22, deg, y, 'out'));
    const [dx, dy] = [DOME[0].r0 - DOME[0].r1, DOME[0].y1 - DOME[0].y0];
    p.mergeAt(new Part().wash(0xbfdcd6, 0.13, 3.2, 4.2, 0, 0, 0), facing(11, deg, TANK_FLOOR + DOME[0].y0 + dy * 0.52 - 0.14).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - Math.atan2(dy, dx))));
  }
}
const between = (a: THREE.Vector3, c: THREE.Vector3) => new THREE.Matrix4().lookAt(c, a, new THREE.Vector3(0, 1, 0)).setPosition(a);
function tilted(r0: number, r1: number, y0: number, y1: number, deg: number, w: number, h: number, drop: number) {
  const a = new THREE.Vector3(...pol(r0, deg, y0 - drop)), c = new THREE.Vector3(...pol(r1, deg, y1 - drop));
  return extrude(rect(-w / 2, w / 2, -h, h * 0.4), a.distanceTo(c), { bevel: 0.004 }).applyMatrix4(between(a, c));
}
/** A rolled I-beam along the slope, gusseted at both ends. */
function rib(p: Part, r0: number, r1: number, y0: number, y1: number, deg: number, k: number) {
  const a = new THREE.Vector3(...pol(r0, deg, y0)), c = new THREE.Vector3(...pol(r1, deg, y1)), L = a.distanceTo(c), m = between(a, c), w = 0.1, d = 0.3, t = 0.02;
  const I: V2[] = [[-w, -d], [w, -d], [w, -d + t], [0.012, -d + t + 0.008], [0.012, -t], [w, -t], [w, 0], [-w, 0], [-w, -t], [-0.012, -t], [-0.012, -d + t + 0.008], [-w, -d + t]];
  p.add('steel', extrude(I, L, { bevel: 0.004 }).applyMatrix4(m), { slide: true, shade: pick(0.9, 1.08, deg, k) });
  for (let z = 0.5; z < L - 0.2; z += 0.9) for (const s of [-1, 1]) p.add('steel', box(0.08, d - 0.05, 0.012, 0.002).translate(s * 0.052, -d / 2, z).applyMatrix4(m), {});
  for (const z of [0.12, L - 0.12]) for (const s of [-1, 1]) for (const e of [-0.06, 0.06]) p.add('stainless', hexBolt(0.0155).rotateX(Math.PI / 2).translate(s * 0.06, -d, z + e).applyMatrix4(m), {});
}

/** The floor's plates fall to a grate round the foot of the main. Its top is the blockout's dish, exactly. */
export function tankFloor(p: Part) {
  const lip = 0.012;
  for (const [r0, r1, n, off] of [[3.06, 6.2, 12, 4], [6.2, DISH.rim, 18, 13], [DISH.rim, W, 24, 1]] as const) for (let i = 0; i < n; i++) {
    const a = off + i * 360 / n, c = a + 360 / n, f = new Faces(), steps = Math.max(2, Math.ceil((c - a) / 3));
    const rs = [r0, r0 + lip, ...(r0 < DISH.drain ? [DISH.drain] : []), (r0 + r1) / 2, r1 - lip, r1], as = [a, a + lip * 57.3 / r1, ...Array.from({ length: steps - 1 }, (_, k) => a + (c - a) * (k + 1) / steps), c - lip * 57.3 / r1, c];
    const v = (x: number, y: number): Vert => { const rim = x === 0 || x === rs.length - 1 || y === 0 || y === as.length - 1, r = rs[x]!, q = pol(r, as[y]!, dishHeight(r) - (rim ? 0.004 : 0)); return { p: q, n: [0, 1, 0], uv: [q[0], q[2]], shade: rim ? 0.6 : 1 }; };
    for (let x = 0; x < rs.length - 1; x++) for (let y = 0; y < as.length - 1; y++) f.quad(v(x, y), v(x, y + 1), v(x + 1, y + 1), v(x + 1, y));
    p.add('tankDark', f.build(), { shade: pick(0.84, 1.14, r0, i), slide: true });
    const up = (): V3 => [0, 1, 0], radial = r0 < DISH.drain ? [DISH.drain, r1] : [r0, r1];
    bead(p, radial.map((r) => pol(r, a, dishHeight(r) - 0.003)), up, { paint: 'tankDark', w: 0.012 });
  }
  for (const r of [6.2, DISH.rim]) bead(p, Array.from({ length: 121 }, (_, i) => pol(r, i * 3, dishHeight(r) - 0.003)), () => [0, 1, 0], { paint: 'tankDark', w: 0.012 });
  // The grate: oxide red bars, tapered so the slots stay the same width all the way in.
  const y = TANK_FLOOR + 0.012, bars = 60;
  for (let i = 0; i < bars; i++) {
    const deg = i * 360 / bars, wide = (r: number) => (360 / bars * Math.PI / 180 * r - 0.045) / 2, q = new Faces(), at = (r: number, s: number, h: number): V3 => { const [x, , z] = pol(r, deg, 0), t = deg * Math.PI / 180; return [x - Math.sin(t) * s, y + h, z + Math.cos(t) * s]; };
    const [a, c] = [2.24, 3.0];
    q.flat(at(a, wide(a), 0), at(c, wide(c), 0), at(c, -wide(c), 0), at(a, -wide(a), 0), [[0, 0], [0.8, 0], [0.8, 0.2], [0, 0.2]], 1, 0.35);
    for (const s of [-1, 1]) { const e: V3[] = [at(s > 0 ? a : c, s * wide(s > 0 ? a : c), -0.07), at(s > 0 ? c : a, s * wide(s > 0 ? c : a), -0.07), at(s > 0 ? c : a, s * wide(s > 0 ? c : a), 0), at(s > 0 ? a : c, s * wide(s > 0 ? a : c), 0)]; q.flat(e[0]!, e[1]!, e[2]!, e[3]!, [[0, 0], [0.8, 0], [0.8, 0.07], [0, 0.07]], [0.3, 0.3, 0.8, 0.8]); }
    p.add('red', q.build(), { slide: true, shade: pick(0.5, 0.68, i), shadow: false });
  }
  for (const [a, c] of [[2.19, 2.26], [2.98, 3.075]] as const) p.add('red', ringBar(rect(a, c, y - 0.08, y + 0.002), 0, 360, { bevel: 0.004, step: 3 }), { shade: 0.62, slide: true });
  p.add('black', turn([[3.05, 0], [2, 0]], 48).translate(0, TANK_FLOOR - 0.09, 0), { wet: 1, shade: 0.5 });
}

/** Where the main leaves through the roof: a collar bolted to the dome's crown. */
export function roofCollar(p: Part) {
  const y = TANK_FLOOR + DOME[2].y1;
  joint(p, 2, y - 0.42, { paint: 'stainless' });
  p.add('steel', ringBar([[2, y - 0.3], [2.34, y - 0.02], [2.34, y + 0.04], [2, y + 0.04]], 0, 360, { bevel: 0.006, step: 4 }), { slide: true });
  for (let deg = 0; deg < 360; deg += 30) p.mergeAt(new Part().add('steel', box(0.02, 0.4, 0.3, 0.004).translate(0, 0, 0.15), {}), facing(2, deg, y - 0.2));
}

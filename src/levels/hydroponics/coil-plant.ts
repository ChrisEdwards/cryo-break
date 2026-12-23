// What the Coil Vault does: refrigerant goes round the head of the wall in a ring main and down to three hanging racks,
// the garden's wet air freezes on them, and what melts runs through the gutters to the sump, back into the irrigation
// main and out by the drain. Every pipe here starts and ends at something.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { COIL_PIT, COIL_PLAN, DRAIN_OUT, DRAIN_WHEEL, RACKS, RACK_TOPS, SKID, SUMP, SUMP_HEIGHT } from './coil-layout';
import { DOME, domeY, SPRING, strut, WORK } from './coil-shell';
import { fringe, glaze, skirt } from '../kit/ice';
import { bulkhead } from '../kit/fixtures';
import { hash, Part, pick } from '../kit/paint';
import { hexBolt, panel } from '../kit/panels';
import { band, flange, gauge, hose, pipe, sightGlass, support, valve, wrapLabel } from '../kit/pipes';
import { runs } from '../kit/run';
import { ball, box, plate, rod, tube, turn, type V2, type V3 } from '../kit/shape';
import { RISER_MARK } from './coil-text';
import type { Outline } from '../shared/blockout';

const area = (o: Outline) => o.reduce((s, [x, z], i) => { const [u, w] = o[(i + 1) % o.length]!; return s + x * w - u * z; }, 0) / 2;
const middle = (o: Outline): [number, number] => [o.reduce((s, [x]) => s + x / o.length, 0), o.reduce((s, [, z]) => s + z / o.length, 0)];
/** The room's outline, `by` metres inside its walls. */
function inset(by: number): [number, number][] {
  const o = COIL_PLAN, n = o.length, k = area(o) > 0 ? 1 : -1;
  return o.map((p, i) => {
    const a = o[(i + n - 1) % n]!, c = o[(i + 1) % n]!, d0 = [p[0] - a[0], p[1] - a[1]], d1 = [c[0] - p[0], c[1] - p[1]], l0 = Math.hypot(d0[0]!, d0[1]!), l1 = Math.hypot(d1[0]!, d1[1]!);
    const n0 = [-d0[1]! / l0 * k, d0[0]! / l0 * k], n1 = [-d1[1]! / l1 * k, d1[0]! / l1 * k], m = [n0[0]! + n1[0]!, n0[1]! + n1[1]!], s = by * 2 / (m[0]! ** 2 + m[1]! ** 2);
    return [p[0] + m[0]! * s, p[1] + m[1]! * s];
  });
}

/** Where each rack's lines leave the ring main: which edge of the room, and how far along it. */
const FEEDS: [edge: number, along: number][] = [[3, 3.2], [0, 3.6], [9, 3.4]];
const MAIN_Y = SPRING - 1.05;

export function buildRingMain(b: LevelBuilder) {
  const p = new Part(), outer = inset(0.62), upper = inset(0.42);
  // Open at the north door, where both ends drop to the skid.
  const from = 10, order = Array.from({ length: COIL_PLAN.length }, (_, i) => (from + 1 + i) % COIL_PLAN.length);
  const loop = (pts: [number, number][], y: number, cut: number): V3[] => {
    const a = pts[from + 1]!, c = pts[0]!, t = (k: number): V3 => [a[0] + (c[0] - a[0]) * k, y, a[1] + (c[1] - a[1]) * k];
    return [t(1 - cut), ...order.slice(1).map((i): V3 => [pts[i]![0], y, pts[i]![1]]), [pts[from + 1]![0], y, pts[from + 1]![1]], t(cut)];
  };
  const suction = pipe(p, loop(outer, MAIN_Y, 0.03), 0.19, { paint: 'pvcWhite', jacket: 0.05, jacketPaint: 'jacket', flange: 5.2, joint: 'castGrey', frost: 0.42, far: true, ice: 0.7, sweep: 2.2, seg: 18, label: { text: 'SUCTION HEADER', every: 14 } });
  pipe(p, loop(upper, MAIN_Y + 0.42, 0.025), 0.05, { paint: 'copper', flange: 5.2, joint: 'verdigris', frost: 0.2, far: true, ice: 0.25, seg: 10 });
  for (let s = 1.4; s < suction.length - 1; s += 2.75) {
    const at = suction.station(s), side = new THREE.Vector3(DOME[0] - at.at[0], 0, DOME[1] - at.at[2]), d = new THREE.Vector3(...at.dir), out = side.addScaledVector(d, -side.dot(d)).normalize().negate();
    if (suction.elbows.some(([a, c]) => s > a - 0.3 && s < c + 0.3)) continue;
    support(p, at, 0.24, { kind: 'wall', reach: 0.42, toward: [out.x, 0, out.z], frost: 0.4, far: true });
  }
  p.place(b, [0, 0, 0]);
}

/** Each rack hangs by a spreader frame from four rods, under a drum that feeds every row of coil. */
export function buildRackGear(b: LevelBuilder) {
  RACKS.forEach(({ plan, bottom, hanger }, i) => {
    const p = new Part(), top = RACK_TOPS[i]!, [cx, cz] = middle(plan), n = plan.length, frame: [number, number][] = plan.map(([x, z]) => [cx + (x - cx) * 0.96, cz + (z - cz) * 0.96]);
    // Spreader: a box ring on the rack's head and two carriers across it.
    frame.forEach(([x, z], k) => {
      const [u, w] = frame[(k + 1) % n]!;
      strut(p, [x, top + 0.16, z], [u, top + 0.16, w], 0.2, 0.3, 'aluminium', { frost: 0.42 });
      strut(p, [x, top + 0.32, z], [u, top + 0.32, w], 0.28, 0.03, 'stainless', { frost: 0.5 });
      p.add('castGrey', box(0.36, 0.38, 0.36, 0.03).translate(x, top + 0.16, z), { slide: true, frost: 0.45 });
      strut(p, [x, top + 0.2, z], [cx, top + 0.2, cz], 0.12, 0.18, 'aluminiumDark', { frost: 0.4 });
      if (Math.hypot(u - x, w - z) < 1.8) return;
      // Clevis, turnbuckle and rod up to a pad on the dome.
      const y1 = domeY(x, z) - 0.25, y0 = top + 0.35;
      for (const s of [-1, 1]) p.add('castGrey', plate([[-0.13, 0], [0.13, 0], [0.09, 0.24], [0, 0.3], [-0.09, 0.24]], 0.03, { back: true }).translate(x, y0, z + s * 0.055 + 0.015), { frost: 0.4 });
      p.add('stainless', rod(0.035, 0.2, 6).rotateX(Math.PI / 2).translate(x, y0 + 0.19, z - 0.1), {});
      p.add('stainless', rod(0.028, Math.max(0.1, y1 - y0 - 0.18), 6).translate(x, y0 + 0.18, z), { frost: 0.42 });
      p.add('castGrey', turn([[0.03, 0], [0.06, 0.05], [0.06, 0.36], [0.03, 0.41]], 6).translate(x, y0 + (y1 - y0) * 0.4, z), { frost: 0.35 });
      p.add('castGrey', box(0.44, 0.07, 0.44, 0.015).translate(x, y1, z), { frost: 0.25 });
      fringe(p, [x - 0.16, top - 0.02, z + 0.16], [x + 0.16, top - 0.02, z + 0.16], { max: 0.4, density: 16, cover: 0.9, seed: i * 7 + k, far: true });
    });
    // The rack's own number, big enough to read across the room.
    const [edge, along] = FEEDS[i]!, a = COIL_PLAN[edge]!, c = COIL_PLAN[(edge + 1) % COIL_PLAN.length]!, L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L, foot: [number, number] = [a[0] + ux * along, a[1] + uz * along], ix = -uz, iz = ux, inward = (DOME[0] - foot[0]) * ix + (DOME[1] - foot[1]) * iz > 0 ? 1 : -1;
    const wall = (d: number, y: number, s = 0): V3 => [foot[0] + ix * inward * d + ux * s, y, foot[1] + iz * inward * d + uz * s];
    // Suction drum lying across the carriers, with a riser to every circuit.
    const dx = wall(0, 0)[0] - cx, dz = wall(0, 0)[2] - cz, dl = Math.hypot(dx, dz), ex = dx / dl, ez = dz / dl, drum = (t: number, y: number, s = 0): V3 => [cx + ex * t - ez * s, y, cz + ez * t + ex * s], yD = top + 0.78;
    const body = new Part();
    body.add('tank', turn([[0, -1.25], [0.18, -1.22], [0.3, -1.1], [0.33, -0.95], [0.33, 0.95], [0.3, 1.1], [0.18, 1.22], [0, 1.25]], 28, { soft: true }).rotateZ(Math.PI / 2), { slide: true, frost: 0.45 });
    for (const x of [-0.8, 0.8]) body.add('stainless', turn([[0.335, x - 0.04], [0.35, x - 0.035], [0.35, x + 0.035], [0.335, x + 0.04]], 28).rotateZ(Math.PI / 2), { frost: 0.4 });
    for (const x of [-0.8, 0.8]) body.add('castGrey', plate([[-0.3, -0.46], [0.3, -0.46], [0.3, -0.2], [0.2, -0.24], [0, -0.33], [-0.2, -0.24], [-0.3, -0.2]], 0.08, { back: true }).rotateY(Math.PI / 2).translate(x + 0.04, 0, 0), { frost: 0.4 });
    for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) body.add('copper', tube([[k * 0.3, -0.12, s * 0.3], [k * 0.3, -0.2, s * 0.62], [k * 0.34, -0.34, s * 0.8], [k * 0.34, -0.62, s * 0.84]], 0.024, 8), { slide: true, frost: 0.3 });
    p.merge(body, cx, yD, cz, Math.atan2(-ez, ex));
    // Suction back to the ring main and the liquid line in, following the dome's curve.
    const near = Math.min(dl - 1.5, 5.5), knee = drum(near, Math.min(yD + 0.1, domeY(...([drum(near, 0)[0], drum(near, 0)[2]] as [number, number])) - 0.9));
    pipe(p, [drum(1.2, yD), knee, wall(1.25, SPRING + 0.7), wall(0.62, MAIN_Y + 0.05)], 0.15, { paint: 'pvcWhite', jacket: 0.05, flange: 3.1, joint: 'castGrey', frost: 0.45, far: true, ice: 0.8, seg: 16 });
    pipe(p, [drum(-0.9, yD + 0.52, 0.5), drum(1.2, yD + 0.4, 0.5), [knee[0] - ez * 0.5, knee[1] + 0.15, knee[2] + ex * 0.5], wall(1.0, SPRING + 0.95, 0.55), wall(0.42, MAIN_Y + 0.42, 0.55)], 0.042, { paint: 'copper', flange: 3.1, joint: 'verdigris', frost: 0.22, far: true, ice: 0.3, seg: 10 });
    valve(p, { at: drum(1.75, yD + 0.02), dir: [ex, 0, ez] }, 0.15, { size: 0.24, wheel: 'castGrey', paint: 'castGrey', frost: 0.35 });
    // Expansion valve and its bulb on the liquid line.
    p.add('stainless', turn([[0, 0], [0.09, 0], [0.11, 0.03], [0.11, 0.07], [0.06, 0.1], [0.06, 0.2], [0, 0.2]], 18).translate(...drum(-0.9, yD + 0.52, 0.5)), { frost: 0.2 });
    // A trough round the foot carries melt to one corner, and its spout drips from there.
    void hanger; void bottom;
    p.place(b, [0, 0, 0]);
  });
}

/** The irrigation main, down through the vault from the garden to its drain, and the drain's way out to the Jacket Lane. */
export function buildDrain(b: LevelBuilder) {
  const [vx, vy, vz] = DRAIN_WHEEL, z = vz + 1.14, p = new Part(), r = 0.4;
  pipe(p, [[vx, COIL_PIT + 0.16, z], [vx, domeY(vx, z) + 0.3, z]], r, { paint: 'pvcTeal', flange: 2.9, joint: 'castTeal', frost: 0.36, seg: 30 });
  p.add('castGrey', turn([[0, 0], [0.86, 0], [0.86, 0.05], [0.8, 0.09], [0.56, 0.11], [0.5, 0.2], [0.42, 0.22]], 28).translate(vx, COIL_PIT, z), { frost: 0.55 });
  for (let k = 0; k < 10; k++) p.add('stainless', hexBolt(0.028).rotateX(-Math.PI / 2).translate(vx + Math.cos(k / 5 * Math.PI) * 0.7, COIL_PIT + 0.095, z + Math.sin(k / 5 * Math.PI) * 0.7), {});
  // Tee and gate where the valve takes it.
  p.add('castTeal', ball(0.6, 26, 14).scale(1, 0.9, 1).translate(vx, vy, z), { frost: 0.3 });
  for (const y of [vy - 0.62, vy + 0.62]) flange(p, { at: [vx, y, z], dir: [0, 1, 0] }, r, { paint: 'castTeal', frost: 0.35 });
  // Lit level gauge up the column: it reads the main.
  sightGlass(p, [vx - 0.34, vy + 2.0, z - 0.4], 2.4, { yaw: Math.PI * 0.82, color: 0xa9efe2, strength: 3.2, fill: 0.93, frost: 0.2 });
  for (const y of [11.4, 14.6, 23, 26.4]) band(p, { at: [vx, y, z], dir: [0, 1, 0] }, r + 0.004, 0.16, 'white', 0.2);
  for (const [y, out] of [[21.9, [-0.2, 0, -1]], [13.2, [-0.5, 0, 1]]] as [number, V3][]) wrapLabel(p, { at: [vx, y, z], dir: [0, 1, 0] }, r, { kind: 'flow', text: RISER_MARK, w: 1.5, h: 0.24, color: 0x123f3a }, out);
  fringe(p, [vx - 0.4, vy - 0.75, z - 0.35], [vx + 0.4, vy - 0.75, z - 0.35], { max: 0.8, density: 12, cover: 0.8, seed: 3 });
  // Below the gate: out to the east, up the end of the bridge and through the north wall to the lane.
  const [ox, oy, oz] = DRAIN_OUT, x = 73.05, low = 15.05;
  const out = pipe(p, [[vx, low, z], [x, low, z], [x, low, -33.9], [x, oy, -33.9], [x, oy, -34.35], [ox, oy, -34.35], [ox, oy, oz - 0.05]], 0.27, { paint: 'pvcTeal', flange: 3, joint: 'castTeal', band: 'white', frost: 0.42, ice: 0.8, sweep: 1.7, seg: 22, label: { text: 'DRAIN TO JACKET LANE', every: 6, out: [-1, 0.15, 0] } });
  p.add('castTeal', turn([[0.45, -0.42], [0.5, -0.4], [0.5, 0.4], [0.45, 0.42]], 28).translate(vx, low, z), { frost: 0.35 });
  for (const s of [5.6, 9.2, 12.8]) support(p, out.station(s), 0.27, { kind: 'hang', reach: 1.2, frost: 0.4 });
  p.place(b, [0, 0, 0]);
  b.physics_box([71.7, oy, -34.4], [0.8, 0.75, 0.4]);
}

/** Brine and drain mains round the foot of the wall, each coming down out of the pipe trough and going back up into it,
 * and the plate exchanger between them that chills one with the other. Tight to the wall: nobody has to walk round it. */
export function buildPitMains(b: LevelBuilder) {
  const p = new Part(), y = COIL_PIT, trough = y + 3.12, teal = inset(0.3), white = inset(0.22);
  const on = (pts: [number, number][], edge: number, t: number, h: number): V3 => { const a = pts[edge]!, c = pts[(edge + 1) % pts.length]!; return [a[0] + (c[0] - a[0]) * t, h, a[1] + (c[1] - a[1]) * t]; };
  const chains: [from: [number, number], corners: number[], to: [number, number]][] = [[[8, 0.35], [9, 10], [10, 0.86]], [[11, 0.42], [0], [0, 0.72]], [[5, 0.3], [6, 7], [7, 0.8]]];
  chains.forEach(([from, corners, to], k) => {
    const run = (pts: [number, number][], h: number, inwards: number) => [on(pts, from[0], from[1] + inwards, trough), on(pts, from[0], from[1] + inwards, h), ...corners.map((i): V3 => [pts[i]![0], h, pts[i]![1]]), on(pts, to[0], to[1] - inwards, h), on(pts, to[0], to[1] - inwards, trough)];
    const main = pipe(p, run(teal, y + 0.52, 0), 0.155, { paint: 'pvcTeal', joint: 'castTeal', flange: 3.1, frost: 0.4, ice: 0.26, sweep: 1.7, seg: 14, far: true, band: 'white', label: { text: k === 1 ? 'DRAIN MAIN' : 'BRINE RETURN', every: 9, color: 0xbfd6cf } });
    const feed = pipe(p, run(white, y + 0.98, 0.045), 0.085, { paint: 'pvcWhite', jacket: 0.03, joint: 'castGrey', flange: 3.6, frost: 0.45, ice: 0.34, sweep: 2, seg: 10, far: true });
    for (const [line, r, reach] of [[main, 0.155, 0.3], [feed, 0.115, 0.22]] as const) for (let s = 3.9; s < line.length - 3.4; s += 2.7) {
      if (line.elbows.some(([a, c]) => s > a - 0.3 && s < c + 0.3)) continue;
      const at = line.station(s), side = new THREE.Vector3(at.at[0] - DOME[0], 0, at.at[2] - DOME[1]), d = new THREE.Vector3(...at.dir), out = side.addScaledVector(d, -side.dot(d)).normalize();
      support(p, at, r, { kind: 'wall', reach, toward: [out.x, 0, out.z], frost: 0.4, far: true });
    }
    const at = main.station(main.length * 0.36); if (k < 2 && Math.abs(at.dir[1]) < 0.1) valve(p, at, 0.155, { paint: 'castTeal', wheel: 'red', size: 0.2, frost: 0.3 });
  });
  p.place(b, [0, 0, 0]);
  // Twice the trough has burst its lagging, and what ran out has been freezing on the wall ever since.
  const walls = runs(COIL_PLAN);
  for (const [edge, x, w, seed] of [[8, 2.7, 3.4, 31], [5, 1.7, 2.4, 47]] as const) {
    const q = new Part();
    for (const [dx, k, h, z] of [[-w * 0.22, 0.62, 4.2, 0.1], [w * 0.24, 0.56, 3.6, 0.13], [0, 0.42, 4.4, 0.19]] as const) glaze(q, w * k, h, x + dx, y + 3.1, z, seed + z * 100, { thick: 1, far: true });
    skirt(q, x - w * 0.62, x + w * 0.62, y, 0.1, { height: 0.24, reach: 0.55, seed });
    fringe(q, [x - w * 0.45, y + 3.08, 0.2], [x + w * 0.45, y + 3.08, 0.2], { max: 1.5, cover: 0.85, density: 9, seed, far: true });
    q.place(b, walls.find((r) => r.edge === edge)!.matrix);
  }
}

/** The condensate sump, in the blockout's low cover: an insulated tank with everything on it sunk level with its lid. */
export function buildSump(b: LevelBuilder) {
  const y = COIL_PIT, p = new Part(), [mx, mz] = middle(SUMP), k = area(SUMP) > 0 ? 1 : -1;
  const lid = (by: number, h: number, thick: number, paint: Parameters<Part['add']>[0], frost: number) =>
    p.add(paint, plate(SUMP.map(([x, z]): V2 => { const l = Math.hypot(x - mx, z - mz); return [mx + (x - mx) * (1 + by / l), -(mz + (z - mz) * (1 + by / l))]; }), thick, { c: 0.02 }).rotateX(-Math.PI / 2).translate(0, y + h, 0), { slide: true, frost });
  lid(0.0, SUMP_HEIGHT - 0.02, 0.1, 'stainless', 0.4);
  lid(-0.3, SUMP_HEIGHT + 0.012, 0.03, 'aluminium', 0.55);
  for (const run of runs(SUMP, { outside: true, face: 0 })) {
    const q = new Part(), n = Math.max(2, Math.round(run.length / 1.05)), w = run.length / n;
    for (let i = 0; i < n; i++) {
      const s = hash(run.edge, i, 9);
      panel(q, s < 0.3 ? 'hatch' : s < 0.55 ? 'vent' : s < 0.8 ? 'pressed' : 'ribbed', i * w, (i + 1) * w, 0.14, SUMP_HEIGHT - 0.12, -0.03, { paint: i % 2 ? 'white' : 'aluminium', metal: 'stainless', frost: 0.36, seed: s });
    }
    q.add('stainless', box(run.length, 0.14, 0.05, 0.008, { open: ['-z'] }).translate(run.length / 2, 0.07, 0.01), { slide: true, frost: 0.6 });
    for (const x of [0, run.length]) q.add('castGrey', box(0.1, SUMP_HEIGHT - 0.12, 0.06, 0.012, { open: ['-z'] }).translate(x, SUMP_HEIGHT / 2 - 0.05, 0.01), { frost: 0.4 });
    fringe(q, [0.05, SUMP_HEIGHT - 0.11, 0.02], [run.length - 0.05, SUMP_HEIGHT - 0.11, 0.02], { max: 0.45, density: 9, cover: 0.7, seed: run.edge + 2 });
    skirt(q, 0.1, run.length - 0.1, 0, 0.03, { height: 0.12, reach: 0.15, seed: run.edge });
    if (run.edge === 3) { q.decal({ kind: 'plate', title: 'CONDENSATE SUMP', lines: ['RECLAIM TO MAIN', '4 200 L'], w: 0.44, h: 0.2 }, run.length / 2, 0.72, 0.03); gauge(q, [run.length * 0.24, 0.62, 0.06], [0, 0, 1], { r: 0.08, unit: '%', max: 100, value: 0.62 }); }
    q.merge(new Part(), 0, 0, 0);
    q.place(b, new THREE.Matrix4().makeTranslation(0, y, 0).multiply(run.matrix));
  }
  void k;
  // Lifting eyes and a manway, all under a boot's height.
  p.add('castGrey', turn([[0, 0.05], [0.33, 0.05], [0.36, 0.03], [0.36, 0]].reverse() as unknown as V2[], 24).translate(mx, y + SUMP_HEIGHT + 0.01, mz), { frost: 0.4 });
  for (let i = 0; i < 8; i++) p.add('stainless', hexBolt(0.018).rotateX(-Math.PI / 2).translate(mx + Math.cos(i / 4 * Math.PI) * 0.29, y + SUMP_HEIGHT + 0.06, mz + Math.sin(i / 4 * Math.PI) * 0.29), {});
  // The reclaim line back to the foot of the main, laid in the gutter's shadow.
  const z = DRAIN_WHEEL[2] + 1.14;
  pipe(p, [[68.7, y + 0.36, -9.9], [69.6, y + 0.36, -9.9], [69.6, y + 0.36, z + 1.6], [70.4, y + 0.36, z + 0.75], [70.55, y + 0.36, z + 0.38]], 0.09, { paint: 'pvcTeal', joint: 'castGrey', flange: 2.2, frost: 0.4, ice: 0.18 });
  p.place(b, [0, 0, 0]);
}

/** Refrigerant skid: receiver, two pumps, plate exchanger and the board you read it by, piped up to the ring main. */
export function buildSkid(b: LevelBuilder) {
  const { x0, x1, z0, z1, top } = SKID, y = COIL_PIT, p = new Part(), zc = (z0 + z1) / 2, L = x1 - x0;
  for (const z of [z0 + 0.12, z1 - 0.12]) p.add('steelDark', box(L, 0.14, 0.14, 0.01).translate((x0 + x1) / 2, y + 0.07, z), { slide: true, frost: 0.4 });
  for (let x = x0 + 0.2; x < x1; x += 1.05) p.add('steelDark', box(0.1, 0.1, z1 - z0 - 0.2, 0.01).translate(x, y + 0.09, zc), { frost: 0.4 });
  p.add('galv', box(L - 0.1, 0.02, z1 - z0 - 0.2, 0.004).translate((x0 + x1) / 2, y + 0.15, zc), { slide: true, frost: 0.55 });
  // Receiver on two saddles.
  const R = 0.52, rx = x0 + 1.75, ry = y + 1.02, half = 1.5, body = new Part();
  body.add('white', turn([[0, -half - 0.24], [0.26, -half - 0.2], [0.44, -half - 0.09], [R, -half + 0.08], [R, half - 0.08], [0.44, half + 0.09], [0.26, half + 0.2], [0, half + 0.24]], 36, { soft: true }).rotateZ(Math.PI / 2), { slide: true, frost: 0.4 });
  for (const x of [-1, 0, 1]) body.add('stainless', turn([[R + 0.004, x - 0.03], [R + 0.018, x - 0.025], [R + 0.018, x + 0.025], [R + 0.004, x + 0.03]], 36).rotateZ(Math.PI / 2), { frost: 0.3 });
  for (const x of [-0.95, 0.95]) body.add('castGrey', plate([[-0.46, -0.86], [0.46, -0.86], [0.5, -0.16], [0.36, -0.37], [0, -R], [-0.36, -0.37], [-0.5, -0.16]], 0.14, { back: true }).rotateY(Math.PI / 2).translate(x + 0.07, 0, 0), { slide: true, frost: 0.35 });
  body.decal({ kind: 'stencil', text: 'R-744 RECEIVER', size: 0.17, color: 0x3a4648, worn: 0.25 }, 0, 0.05, R + 0.012);
  body.decal({ kind: 'warning', title: 'HIGH PRESSURE', text: 'LIQUID CO2 -30C', w: 0.34, h: 0.17 }, 0.95, 0.02, R + 0.012);
  p.merge(body, rx, ry, zc);
  sightGlass(p, [rx - 1.25, y + 0.72, zc + R + 0.06], 0.66, { color: 0xc6f3ff, strength: 2, fill: 0.55 });
  fringe(p, [rx - 1.3, ry - R * 0.98, zc + 0.1], [rx + 1.3, ry - R * 0.98, zc + 0.1], { max: 0.32, cover: 0.7, density: 9, seed: 31 });
  // Two canned pumps, one standing by.
  for (let i = 0; i < 2; i++) {
    const x = x0 + 4.05 + i * 0.72, z = zc + 0.28, pump = new Part();
    pump.add('castTeal', turn([[0, 0], [0.24, 0], [0.26, 0.04], [0.26, 0.2], [0.17, 0.27], [0.15, 0.33]], 24), { frost: 0.3 });
    pump.add('castGrey', turn([[0.15, 0.33], [0.2, 0.34], [0.2, 0.4], [0.17, 0.41]], 20), { frost: 0.25 });
    pump.add('castGrey', turn(Array.from({ length: 21 }, (_, k): V2 => [k % 2 ? 0.2 : 0.165, 0.42 + k * 0.022]), 20), { frost: 0.3 });
    pump.add('castDark', turn([[0.19, 0.86], [0.19, 0.95], [0.12, 1], [0, 1]], 20), { frost: 0.4 });
    pump.add('stainless', box(0.14, 0.18, 0.12, 0.01).translate(0, 0.68, 0.23), { frost: 0.2 });
    p.merge(pump, x, y + 0.16, z);
    pipe(p, [[x, y + 0.34, z - 0.2], [x, y + 0.34, z0 + 0.36], [x, y + 1.5, z0 + 0.36]], 0.06, { paint: 'pvcWhite', jacket: 0.03, flange: 0, frost: 0.4, seg: 12 });
    valve(p, { at: [x, y + 1.18, z0 + 0.36], dir: [0, 1, 0] }, 0.06, { up: [0, 0, 1], size: 0.13, wheel: 'castGrey', paint: 'castGrey' });
  }
  pipe(p, [[x0 + 3.4, y + 1.5, z0 + 0.36], [x1 - 0.55, y + 1.5, z0 + 0.36]], 0.09, { paint: 'pvcWhite', jacket: 0.03, joint: 'castGrey', flange: 1.1, frost: 0.45, ice: 0.25 });
  // Plate exchanger, clamped between its end frames.
  const hx = x1 - 0.45;
  for (let i = 0; i < 16; i++) p.add(i % 2 ? 'stainless' : 'rubberGrey', box(0.52, 1.24, 0.022, 0.003).translate(hx, y + 0.86, zc - 0.32 + i * 0.026), { frost: 0.25 });
  for (const s of [-0.4, 0.14]) p.add('castSage', box(0.66, 1.5, 0.06, 0.02).translate(hx, y + 0.92, zc + s), { slide: true, frost: 0.3 });
  for (const s of [-1, 1]) for (const h of [0.35, 0.75, 1.15, 1.5]) p.add('stainless', rod(0.016, 0.7, 8).rotateX(Math.PI / 2).translate(hx + s * 0.295, y + h, zc - 0.48), {});
  for (const [dx, h] of [[-0.16, 0.5], [0.16, 0.5], [-0.16, 1.3], [0.16, 1.3]] as const) p.add('castGrey', turn([[0.05, 0], [0.09, 0], [0.09, 0.03], [0.055, 0.05], [0.055, 0.12]], 16).rotateX(Math.PI / 2).translate(hx + dx, y + h, zc + 0.17), { frost: 0.3 });
  // Mains up the wall: suction from the ring main, liquid to it.
  const up = (x: number, r: number, paint: 'pvcWhite' | 'copper', jacket: number, to: number) => pipe(p, [[x, y + 1.5, z0 + 0.36], [x, y + 2.4, z0 + 0.36], [x, y + 2.4, z0 + 0.3], [x, to, z0 + 0.3]], r, { paint, jacket, joint: 'castGrey', flange: 3.2, frost: 0.4, seg: 14 });
  up(x0 + 0.7, 0.16, 'pvcWhite', 0.05, MAIN_Y); up(x0 + 1.25, 0.05, 'copper', 0, MAIN_Y + 0.42);
  // Gauge board over the pumps.
  p.add('white', box(1.5, 0.5, 0.05, 0.012).translate(x0 + 4.4, y + 1.72, zc + 0.16), { slide: true, frost: 0.2 });
  for (const s of [-0.65, 0.65]) p.add('aluminiumDark', box(0.05, 1.7, 0.05, 0.006).translate(x0 + 4.4 + s, y + 1, zc + 0.12), { frost: 0.35 });
  for (let i = 0; i < 4; i++) gauge(p, [x0 + 3.9 + i * 0.33, y + 1.55, zc + 0.22], [0, 0, 1], { r: 0.095, unit: i % 2 ? 'C' : 'bar', max: i % 2 ? 40 : 60, value: i % 2 ? 0.12 : 0.3, stem: 0.02 });
  p.merge(bulkhead({ color: WORK, strength: 2.2, wash: [0.6, 0.14], frost: 0.2 }, 0.1), x0 + 5.05, y + 1.72, zc + 0.19);
  hose(p, [x0 + 3.3, y + 0.8, zc + 0.2], [x0 + 3.75, y + 0.3, zc + 0.5], 0.03, { ribbed: true, sag: 0.18 });
  skirt(p, x0 + 0.1, x1 - 0.1, y, z1 + 0.01, { height: 0.07, reach: 0.13, seed: 8 });
  p.place(b, [0, 0, 0]);
  b.physics_box([(x0 + x1) / 2, (y + top) / 2, zc], [L / 2, (top - y) / 2, (z1 - z0) / 2]);
}

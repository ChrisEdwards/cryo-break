// The maintenance shelf under the lake (picture PH3): a low steel room whose ceiling is glowing ice. A stainless strut
// grid holds the floor and the sheet above it; pipes, a cooler and rose strips run along the walls; the way up is amber.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { AMBER, bulkhead, growStrip, JADE, lantern, ROSE } from '../kit/fixtures';
import { fringe, puddle, rime, skirt } from '../kit/ice';
import { controlBox, nameplate } from '../kit/machines';
import { hash, Part, pick, useRing } from '../kit/paint';
import { PUMP_HALL } from './pump-layout';
import { RING } from '../../render/materials/ring';
import { ceiling } from '../kit/ceiling';
import { deck } from '../kit/floor';
import { SAGE_WALL, walls } from '../kit/walls';
import { hexBolt } from '../kit/panels';
import { pipe, sightGlass, support, valve, gauge, wallGland, type Station } from '../kit/pipes';
import { runs, type Opening } from '../kit/run';
import { box, plate, rod, tube, type V2 } from '../kit/shape';
import { bentPanel, drumWall, onSurface, strip, upright } from '../kit/surface';
import { EAST_SHELF_RAMP, ICE_BOUNDS, PUMP_FLOOR, SHELF, SHELF_FLOOR, WEST_SHELF_RAMP } from './pump-layout';
import { coolerBlock } from './pump-works';

/** Underside of the strut grid: over a jumping head's reach is not possible in three metres, so it hangs close to the ice. */
const GRID = PUMP_FLOOR - 0.62, H = PUMP_FLOOR - 0.13 - SHELF_FLOOR;
const HOLES: [number, number, number, number][] = [
  [153.9, -61, 158.1, -52], [168, -47.6, 178, -43.4], [ICE_BOUNDS.x0 - 0.35, ICE_BOUNDS.z0 - 0.35, ICE_BOUNDS.x1 + 0.35, ICE_BOUNDS.z1 + 0.35],
];

export function pumpShelf(b: LevelBuilder, door: Opening) {
  // Walls: bent sage panels between ribs that lean in to carry the grid.
  for (const run of runs(SHELF, { openings: [door], face: 0.16 })) {
    const L = run.length, a = run.at(0, 0, 0), c = run.at(L, 0, 0);
    const flare = 0.62, straight = 1.75;
    const f = drumWall([[a[0], a[2]], [c[0], c[2]]] as Outline, SHELF_FLOOR, H - 0.02, { flip: true, lean: (up) => up < straight ? 0 : flare * (1 - Math.sqrt(Math.max(0, 1 - ((up - straight) / (H - straight)) ** 2))) });
    const p = new Part(), gap = run.gaps[0], n = Math.max(1, Math.round(L / 2.05)), step = L / n, seed = run.edge * 11 + 3, rows = [0.12, 1.02, 1.75, H - 0.02];
    for (let i = 0; i < n; i++) {
      const s0 = i * step, s1 = s0 + step;
      if (gap && s1 > gap.from - 0.02 && s0 < gap.to + 0.02) continue;
      p.add('black', upright(f, (s0 + s1) / 2, 0, H - 0.03, step / 2, 0.004, 0.3), { shade: 0.7, shadow: false });
      for (let j = 0; j < 3; j++) {
        const lot = hash(seed, i, j);
        p.add(j === 0 ? (lot < 0.5 ? 'sageGrey' : 'cladSage') : lot < 0.3 ? 'sageLight' : lot < 0.75 ? 'sage' : 'sageGrey', bentPanel(f, s0, s1, rows[j]!, rows[j + 1]!, { lift: 0.05, gap: 0.01, step: [4, j === 2 ? 0.22 : 4] }),
          { shade: pick(0.88, 1.08, seed, i, j), slide: [pick(0, 6, seed, i, j), pick(0, 6, seed, j, i)], frost: pick(0.1, 0.36, seed, i, j) * (j ? 0.7 : 1.4) });
      }
      p.add('rubberGrey', strip(f, s0, s1, 0.06, 0.06, 0.09, 9), { frost: 0.7 });
    }
    for (let i = 0; i <= n; i++) {
      const s = Math.min(L - 0.16, Math.max(0.16, i * step));
      if (gap && s > gap.from - 0.2 && s < gap.to + 0.2) continue;
      p.add('sageDark', upright(f, s, 0, H - 0.03, 0.16, 0.2, 0.2), { slide: true, frost: 0.3 });
      p.add('aluminiumDark', upright(f, s, 0, H - 0.03, 0.2, 0.075, 0.2), { slide: true, frost: 0.3 });
      for (let t = 0.3; t < H - 0.3; t += 0.42) for (const k of [-1, 1]) p.add('stainless', hexBolt(0.014).applyMatrix4(onSurface(f, s + k * 0.115, t, 0.2)), { frost: 0.3, shadow: false });
    }
    p.place(b, [0, 0, 0]);
    if (gap || L < 3) continue;
    // Low white frost along the foot of every wall.
    const q = new Part(); skirt(q, 0.2, L - 0.2, SHELF_FLOOR, 0.05, { height: 0.12, reach: 0.42, seed }); q.place(b, run.matrix);
  }

  // The grid: tubes both ways at the ice, clamped where they cross, hung on short studs. The hole took its middle out.
  const g = new Part(), r = 0.042, inside = (x: number, z: number) => { let hit = false; SHELF.forEach(([xi, zi], i) => { const [xj, zj] = SHELF[(i + SHELF.length - 1) % SHELF.length]!; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) hit = !hit; }); return hit && !HOLES.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1); };
  const pitch = 2.45, xs = Array.from({ length: 13 }, (_, i) => 147.6 + i * pitch), zs = Array.from({ length: 8 }, (_, i) => -60.1 + i * pitch);
  const spans = (at: (t: number) => [number, number], from: number, to: number) => { const out: [number, number][] = []; let start: number | null = null; for (let t = from; t <= to; t += 0.05) { const on = inside(...at(t)); if (on && start === null) start = t; if (!on && start !== null) { if (t - start > 0.6) out.push([start, t - 0.05]); start = null; } } if (start !== null && to - start > 0.6) out.push([start, to]); return out; };
  for (const [k, line] of xs.entries()) for (const [s, e] of spans((t) => [line, t], -61.2, -42)) bar([line, GRID, s], [line, GRID, e], k);
  for (const [k, line] of zs.entries()) for (const [s, e] of spans((t) => [t, line], 146, 178.2)) bar([s, GRID + 0.085, line], [e, GRID + 0.085, line], k + 20);
  function bar(a: V3, c: V3, seed: number) {
    g.add('stainless', tube([a, c], r, 9, { swap: true, caps: true }), { slide: true, frost: pick(0.2, 0.5, seed) });
    if (hash(seed, 9) < 0.55) fringe(g, [a[0], a[1] - r, a[2]], [c[0], c[1] - r, c[2]], { max: 0.24, cover: 0.3, density: 4, seed });
  }
  for (const x of xs) for (const z of zs) if (inside(x, z) && inside(x + 0.2, z) && inside(x - 0.2, z) && inside(x, z + 0.2) && inside(x, z - 0.2)) {
    const n = new Part();
    n.add('castSteel', box(0.17, 0.075, 0.17, 0.012).translate(0, -0.02, 0), { slide: true, frost: 0.4 });
    n.add('castSteel', box(0.17, 0.075, 0.17, 0.012).translate(0, 0.105, 0), { slide: true, frost: 0.4 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) n.add('stainless', hexBolt(0.017).rotateX(Math.PI / 2).translate(sx * 0.06, -0.058, sz * 0.06), { frost: 0.3, shadow: false });
    n.add('stainless', rod(0.02, 0.2, 8).translate(0, 0.13, 0), { frost: 0.3 });
    g.merge(n, x, GRID, z);
  }
  // Round the break the bars were cut away and a frame bolted in, long before the ice went.
  const [x0, z0, x1, z1] = HOLES[2]!;
  for (const [a, c] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]] as const) g.add('stainless', tube([[a[0], GRID + 0.04, a[1]], [c[0], GRID + 0.04, c[1]]], 0.055, 10, { swap: true, caps: true }), { slide: true, frost: 0.45 });
  g.place(b, [0, 0, 0]);

  // Services along the north wall, where nobody walks through: two mains on stands, a cooler, a strainer, valves. Each end
  // turns into the wall in the middle of a bay, clear of the ribs, and the lower pipe outside or inside the upper.
  const y = SHELF_FLOOR, p = new Part(), z = -60.55, north = -60.99, south0 = -42.21;
  const on = (x: number, h: number, at: number): Station => ({ at: [x, y + h, at], dir: [1, 0, 0] });
  const into = (q: Part, xs2: [number, number], h: number, at: number, face: number, r: number): V3[] => {
    const s = Math.sign(face - at), [a, c] = xs2;
    for (const x of xs2) wallGland(q, [x, y + h, face], [0, 0, -s], r, { frost: 0.35 });
    return [[a, y + h, face + s * 0.07], [a, y + h, at], [c, y + h, at], [c, y + h, face + s * 0.07]];
  };
  pipe(p, into(p, [160.38, 171.62], 0.98, z, north, 0.15), 0.15, { paint: 'pvcWhite', joint: 'castGrey', flange: 2.6, sweep: 1.7, caps: false, frost: 0.4, ice: 0.22, label: { text: 'CHILLED SUPPLY', every: 5 } });
  pipe(p, into(p, [159.62, 172.38], 0.5, z + 0.02, north, 0.13), 0.13, { paint: 'pvcTeal', joint: 'castTeal', flange: 2.6, sweep: 1.7, caps: false, frost: 0.35, ice: 0.2 });
  for (let x = 161.3; x < 171.2; x += 1.9) support(p, on(x, 0.98, z), 0.15, { kind: 'stand', reach: 0.98, frost: 0.4 });
  for (const x of [162.8, 168.2]) { const l = pipe(p, [[x, y + 0.98, z], [x, y + 2.3, z], [x, y + 2.3, z - 0.5]], 0.075, { paint: 'pvcWhite', flange: 0, frost: 0.4, sweep: 1.6 }); valve(p, l.station(0.62), 0.075, { up: [0, 0, 1], size: 0.2, wheel: 'teal', frost: 0.3, tag: x < 165 ? 'V-32' : 'V-37' }); }
  valve(p, on(169.7, 0.5, z + 0.02), 0.13, { up: [0, 0, 1], frost: 0.35, size: 0.2, tag: 'V-39' });
  sightGlass(p, [163.9, y + 1.25, z + 0.2], 0.55, { fill: 0.4, strength: 2.2 }); gauge(p, [168.4, y + 1.14, z], [0, 0, 1], { r: 0.09, unit: 'kPa', max: 600, value: 0, frost: 0.2 });
  p.place(b, [0, 0, 0]);

  const south = new Part(), zs2 = -42.62;
  pipe(south, into(south, [155.3, 166.78], 1.02, zs2, south0, 0.14), 0.14, { paint: 'pvcWhite', joint: 'castGrey', flange: 2.5, sweep: 1.7, caps: false, frost: 0.4, ice: 0.22, label: { text: 'BRINE RETURN', every: 5 } });
  pipe(south, into(south, [154.72, 167.4], 0.56, zs2, south0, 0.12), 0.12, { paint: 'pvcTeal', joint: 'castTeal', flange: 2.5, sweep: 1.7, caps: false, frost: 0.35, ice: 0.2 });
  for (let x = 156.0; x < 166.4; x += 2.05) support(south, on(x, 1.02, zs2), 0.14, { kind: 'stand', reach: 1.02, frost: 0.4 });
  valve(south, on(159.0, 1.02, zs2), 0.14, { up: [0, 1, 0], wheel: 'teal', size: 0.24, frost: 0.3, tag: 'V-41' }); valve(south, on(163.2, 0.56, zs2), 0.12, { up: [0, 0, -1], frost: 0.3, size: 0.2, tag: 'V-42' });
  rime(south, [155.65, y + 1.17, zs2], [166.4, y + 1.17, zs2], { r: 0.05, seed: 3 });
  south.place(b, [0, 0, 0]);
  coolerBlock(2.6, 1.45, 0.8).place(b, [174.3, y, -57.0], -Math.PI / 2 + 0.52 + Math.PI);

  // Ramp cheeks and the void under each high end.
  for (const [lo, hi] of [WEST_SHELF_RAMP, EAST_SHELF_RAMP]) {
    const run = Math.hypot(hi[0] - lo[0], hi[2] - lo[2]), rise = hi[1] - lo[1], yaw = -Math.atan2(hi[2] - lo[2], hi[0] - lo[0]);
    for (const s of [-1, 1]) {
      const q = new Part(), cut: V2[] = [[0.5, 0], [run * 0.58, 0], [run * 0.58, rise * 0.58 - 0.3], [0.9, 0.02]];
      q.add('sageDark', plate(cut, 0.03, { back: true, c: 0.006 }).translate(0, 0, 0.015), { slide: true, frost: 0.4 });
      for (let k = 1; k < 5; k++) { const x = 0.9 + (run * 0.58 - 0.9) * k / 5, h = x / run * rise - 0.3; if (h > 0.12) q.add('aluminiumDark', box(0.07, h, 0.06, 0.006, { open: ['-y'] }).translate(x, h / 2, 0), { frost: 0.4 }); }
      q.place(b, [lo[0] + Math.sin(yaw) * s * 1.98, y, lo[2] + Math.cos(yaw) * s * 1.98], yaw);
    }
    const back = new Part(), h = rise * 0.58 - 0.3;
    back.add('sageDark', box(3.9, h, 0.04, 0.01, { border: 0.2 }).translate(0, h / 2, 0), { slide: true, frost: 0.4 });
    back.merge(nameplate('NO STORAGE', ['UNDER RAMP'], 0.3, 0.12), 0, h * 0.6, 0.021);
    back.place(b, [lo[0] + (hi[0] - lo[0]) * 0.58, y, lo[2] + (hi[2] - lo[2]) * 0.58], yaw + Math.PI / 2);
  }

  // Light: the ice does most of it. Rose strips under the curve, each in the middle of a bay so no rib crosses it, amber where the ramps start, a red standby at the door.
  const strips: [V3, number, number][] = [[[157.03, y + 2.02, -42.24], Math.PI, ROSE], [[161.06, y + 2.02, -42.24], Math.PI, ROSE], [[165.09, y + 2.02, -42.24], Math.PI, JADE], [[160.0, y + 2.02, -60.96], 0, ROSE], [[166.0, y + 2.02, -60.96], 0, JADE], [[170.0, y + 2.02, -60.96], 0, ROSE], [[172.0, y + 2.02, -60.96], 0, JADE]];
  for (const [at, yaw, color] of strips) growStrip(1.5, { color, strength: color === ROSE ? 3.6 : 2.6, frost: 0.3, wash: [0.8, 0.3] }).place(b, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.2, yaw, 0, 'YXZ')).setPosition(...at));
  bulkhead({ color: AMBER, strength: 3, frost: 0.2, wash: [1.7, 0.6], lamp: [30, 9] }).place(b, [177.86, y + 2.25, -49.0], -Math.PI / 2);
  for (const [x, zz] of [[153.55, -51.3], [158.45, -51.3], [167.6, -48.05]] as const) lantern({ strength: 3.2, frost: 0.2, wash: [1.2, 0.3] }, 0.36).place(b, [x, y + 0.004, zz]);
  controlBox(0.42, 0.56, 0.2, { lamp: AMBER, text: 'SUMP 3', frost: 0.3 }).place(b, [152.42, y + 1.5, -56.0], Math.PI / 2 - 0.09);
  const pools = new Part();
  for (const [x, zz, s] of [[160.6, -47.2, 0.9], [165.6, -50.2, 1.3], [171.9, -52.4, 0.8], [150.6, -47.4, 0.7]] as const) puddle(pools, s, s * 0.6, x, y + 0.004, zz, x);
  pools.place(b, [0, 0, 0]);
}

/** The sill between the brine gallery and the shelf: a short steel lobby, and the bulkhead that seals it. */
export function gallerySill(b: LevelBuilder, landing: Outline, deckName: string) {
  const y = SHELF_FLOOR - 0.008, roof = SHELF_FLOOR + 2.76;
  deck(b, deckName, landing, y, 0.32);
  walls(b, { outline: landing, floor: y, roof, skip: [1, 3], seed: 61, services: 'cables', style: { ...SAGE_WALL, pitch: 1.7, frost: 0.4, panel: 'cladSage', lower: 'sageGrey', band: [1.1, 1.5] } });
  ceiling(b, { outline: landing, y: roof, beams: 'z', seed: 4, style: { pitch: 1.75, bay: 1.2, frost: 0.35 }, coffer: (_, z) => Math.abs(z + 46) < 0.7 ? 'light' : undefined, light: () => ({ color: AMBER, strength: 1.5, lamp: undefined }) });
  // Compression frame the leaf drops into: jambs and head on the hall's side, with its guides.
  const p = new Part();
  for (const s of [-1, 1]) {
    p.add('castGrey', box(0.74, 2.9, 0.4, 0.03, { open: ['-y'] }).translate(145.96, y + 1.45, -46 + s * 2.46), { slide: true, frost: 0.45 });
    p.merge(new Part().decal({ kind: 'hazard', w: 1.6, h: 0.14 }, 0, 0, 0, 0, 0, Math.PI / 2), 146.332, y + 1.1, -46 + s * 2.36, Math.PI / 2);
    for (let k = 0; k < 5; k++) p.add('stainless', hexBolt(0.022).rotateY(Math.PI / 2).translate(146.33, y + 0.35 + k * 0.56, -46 + s * 2.3), { frost: 0.4 });
  }
  // Each jamb laps the hall's last rib and the landing's wall: between them you could see out.
  b.claim(PUMP_HALL, () => p.place(b, [0, 0, 0]));
}
/** Its leaf, centred, seen from both sides: a ribbed bulkhead with a stiffening cross and lifting eyes. */
export function gallerySeal(b: LevelBuilder, w: number, h: number, d: number) {
  useRing(b);
  const p = new Part();
  p.add('cladSage', box(w - 0.04, h - 0.02, d * 0.5, 0.02), { slide: true, frost: 0.45 });
  for (const s of [-1, 1]) {
    const q = new Part(), z = d * 0.25;
    q.add('aluminiumDark', plate([[-w / 2 + 0.02, -h / 2 + 0.01], [w / 2 - 0.02, -h / 2 + 0.01], [w / 2 - 0.02, h / 2 - 0.01], [-w / 2 + 0.02, h / 2 - 0.01]], 0.05, { c: 0.01, holes: [[[-w / 2 + 0.2, -h / 2 + 0.2], [w / 2 - 0.2, -h / 2 + 0.2], [w / 2 - 0.2, h / 2 - 0.2], [-w / 2 + 0.2, h / 2 - 0.2]]] }).translate(0, 0, z + 0.05), { slide: true, frost: 0.5 });
    for (const x of [-1.2, 0, 1.2]) q.add('sageDark', box(0.16, h - 0.42, 0.05, 0.012, { open: ['-z'] }).translate(x, 0, z + 0.025), { slide: true, frost: 0.45 });
    for (const yy of [-0.42, 0.42]) q.add('sageDark', box(w - 0.42, 0.13, 0.045, 0.012, { open: ['-z'] }).translate(0, yy, z + 0.0225), { slide: true, frost: 0.45 });
    q.add('amber', box(w - 0.5, 0.1, 0.012, 0.003, { open: ['-z'] }).translate(0, -h / 2 + 0.32, z + 0.006), { slide: true, frost: 0.3 });
    for (let i = 0; i < 12; i++) for (const yy of [-1, 1]) q.add('stainless', hexBolt(0.017).translate((i - 5.5) * (w - 0.24) / 11.6, yy * (h / 2 - 0.1), z + 0.05), { frost: 0.4 });
    p.merge(q, 0, 0, 0, s > 0 ? 0 : Math.PI);
  }
  return { mat: RING, geometry: p.bake() };
}

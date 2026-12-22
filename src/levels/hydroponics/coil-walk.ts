// The Coil Vault's way up: floors, ramps, trusses, columns, hangers and rails over the blockout's own collision, and the
// drain valve's stand. The rails and columns are new: bodies stop at them, shots pass between the bars.
import * as THREE from 'three';
import { insidePoly, type LevelBuilder } from '../../game/level';
import {
  COIL_PIT, COIL_PLAN, COIL_TOP, COLUMNS, DRAIN_WHEEL, DROP_COOLANT, EAST_RECOVERY, HIGH_FLIGHT, HIGH_WALK, LOW_WALK,
  MIDDLE_WALK, RACKS, RAIL_HEIGHT, RAILS, SOUTH_FLIGHT, SOUTH_RECOVERY, SUMP, VALVE_LANDING, WEST_FLIGHT, WEST_TURN,
} from './coil-layout';
import { domeY, STANDBY, strut, WORK } from './coil-shell';
import { GALLERY_FLOOR } from './gallery-layout';
import { ceiling } from './kit/ceiling';
import { growStrip, lantern } from './kit/fixtures';
import { deck, floorPlan } from './kit/floor';
import { fringe, glaze, puddle } from './kit/ice';
import { hash, Part, pick } from './kit/paint';
import { hexBolt, panel } from './kit/panels';
import { gauge, hose, sightGlass } from './kit/pipes';
import { box, plate, rod, tube, turn, type V2, type V3 } from './kit/shape';
import { edge, rail, ramp } from './kit/stairs';
import { HALL_FLOOR } from './tower-layout';
import type { Outline } from '../shared/blockout';

const WALK = 'coil-walk-floor', PIT = 'coil-pit-floor';
const SLAB = 0.28;

/** Grow an outline away from its middle. */
const grow = (o: Outline, by: number): Outline => {
  const cx = o.reduce((s, [x]) => s + x / o.length, 0), cz = o.reduce((s, [, z]) => s + z / o.length, 0);
  return o.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz); return [cx + (x - cx) * (1 + by / l), cz + (z - cz) * (1 + by / l)]; });
};
const middle = (o: Outline): [number, number] => [o.reduce((s, [x]) => s + x / o.length, 0), o.reduce((s, [, z]) => s + z / o.length, 0)];

export function buildFloors(b: LevelBuilder) {
  const [sx, sz] = middle(SUMP), under = RACKS.map(({ plan }) => grow(plan, 0.7));
  floorPlan(b, {
    name: WALK, outline: COIL_PLAN, levels: [GALLERY_FLOOR, HALL_FLOOR, VALVE_LANDING, COIL_TOP], base: 'grating', upper: 0,
    zones: [
      { finish: 'plank', shape: { path: [[82, -17], [76.8, -13], [76.6, 0], [73.5, 0]], width: 2.2 }, alongZ: true, why: 'The way through: solid underfoot' },
      { finish: 'tread', shape: { rect: [73.5, -20, 74.15, 2.5] }, why: 'Plate at the drop' },
      { finish: 'tread', shape: { rect: [54.2, -3, 55.5, 5.2] }, why: 'Ramp landing' },
      { finish: 'tread', shape: { rect: [46, -20.75, 72.7, -20] }, why: 'Plate at the drop' },
      { finish: 'tread', shape: { rect: [44, -24.2, 72.7, -23.6] }, why: 'Plate at the drop' },
      { finish: 'drain', shape: { poly: under[0]! }, alongZ: true, why: 'Drip pan under coil 1' },
      { finish: 'rubber', shape: { rect: [68.7, -22.6, 72.4, -20.4] }, why: 'Where the valve is worked' },
      { finish: 'tread', shape: { rect: [63.8, -33, 72.5, -32.2] }, why: 'Ramp landing' },
    ],
    stencils: [
      { at: [79.4, -9.6], size: [2.6, 0.5], up: [-1, 0], text: 'COIL 1 DRIP PAN' },
      { at: [61.2, -22.1], size: [2.4, 0.46], up: [0, 1], text: 'DRAIN VALVE' }, { at: [51, -21.6], size: [2, 0.46], up: [0, 1], text: 'DECK +2' },
    ],
    traffic: [{ path: [[81, -17], [76.8, -13], [76.5, -1], [73, 0]] }, { path: [[51, -20.5], [57.7, -21.9], [66.5, -21.8], [70.4, -21.5]] }],
    // Rime along every free edge and drifts under the wet end of each coil.
    stain: (x, z, n) => 0.75 * Math.max(0, n - 0.42) * 2 + (under.some((u) => insidePoly(u, x, z)) ? 0.7 : 0),
  });
  const gutters: Outline[] = [[[65.5, -16.6], [sx, sz]], [[51.5, -13.3], [58, -10.5], [sx, sz]], [[75.4, -5.3], [70, -7.6], [sx, sz]], [[56, -30], [58, -20], [62, -13], [sx, sz]]];
  floorPlan(b, {
    name: PIT, outline: COIL_PLAN, levels: [COIL_PIT], base: 'epoxy',
    zones: [
      { finish: 'composite', shape: { band: [2.2, 5.4] }, why: 'Walked round the wall' },
      { finish: 'drain', shape: { band: [0.5, 0.86] }, why: 'Perimeter gutter' },
      ...gutters.map((path) => ({ finish: 'drain' as const, shape: { path, width: 0.42 }, why: 'Falls to the condensate sump' })),
      { finish: 'drain', shape: { poly: under[1]! }, why: 'Under coil 2' }, { finish: 'drain', shape: { poly: under[2]! }, why: 'Under coil 3' },
      { finish: 'tread', shape: { poly: grow(SUMP, 1.1) }, why: 'Round the sump' },
      { finish: 'tread', shape: { rect: [57.4, -18.7, 61.5, -13.9] }, why: 'Foot of the east ramp' }, { finish: 'tread', shape: { rect: [70.5, 2.4, 73.4, 5.3] }, why: 'Foot of the south ramp' },
      { finish: 'rubber', shape: { rect: [53, -33, 60.4, -31.6] }, why: 'In front of the refrigerant skid' },
    ],
    stencils: [{ at: [59.2, -9.2], size: [3.6, 0.6], up: [0, -1], text: 'CONDENSATE SUMP' }, { at: [56.6, -30.6], size: [3, 0.5], up: [0, 1], text: 'KEEP CLEAR R-744' }],
    traffic: [{ path: [[59, -16], [59, -6.5], [67.9, -3.4], [71.8, -0.9], [72, 3.8]] }],
    stain: (x, z, n) => 0.9 * Math.max(0, n - 0.35),
  });
  deck(b, PIT, COIL_PLAN, COIL_PIT, 0.38);
  for (const [plan, y] of [[LOW_WALK, GALLERY_FLOOR], [WEST_TURN, HALL_FLOOR], [MIDDLE_WALK, VALVE_LANDING], [HIGH_WALK, COIL_TOP]] as const) {
    deck(b, WALK, plan, y, SLAB);
    // Seen from the pit: joists, lagged runs and drip trays under every deck.
    ceiling(b, {
      outline: plan, y: y - SLAB, beams: y === GALLERY_FLOOR ? 'x' : y === HALL_FLOOR || y === COIL_TOP ? 'x' : 'z', seed: y,
      style: { beam: 'aluminiumDark', panel: 'aluminium', metal: 'galv', frost: 0.42, pitch: 1.9, bay: 1.9, coffers: ['ribbed', 'open', 'panel', 'perf', 'open', 'ribbed'] },
    });
  }
}

/** Truss sides, cross members and trays under a strip from a to c. Local x runs up the slope and y is square to it. */
function underside(b: LevelBuilder, a: V3, c: V3, width: number, o: { depth: number; seed: number; soffit?: boolean; lights?: number }) {
  const dx = c[0] - a[0], dz = c[2] - a[2], run = Math.hypot(dx, dz), rise = c[1] - a[1], L = Math.hypot(run, rise);
  const m = new THREE.Matrix4().makeRotationY(-Math.atan2(dz, dx)).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(rise, run))).setPosition(...a);
  const p = new Part(), D = o.depth, n = Math.max(2, Math.round(L / 1.55)), step = L / n, coat = { frost: 0.42 };
  for (const s of [-1, 1]) {
    const z = s * (width / 2 - 0.09), out = s * 0.075;
    p.add('aluminiumDark', box(L, 0.13, 0.15, 0.012).translate(L / 2, -D, z), { slide: true, ...coat });
    p.add('aluminium', box(L, 0.02, 0.2, 0.004).translate(L / 2, -D - 0.075, z), { slide: true, ...coat });
    for (let i = 0; i <= n; i++) {
      const x = Math.min(L - 0.06, Math.max(0.06, i * step));
      strut(p, [x, -SLAB, z], [x, -D, z], 0.09, 0.09, 'aluminiumDark', coat);
      p.add('castGrey', plate([[-0.17, 0], [0.17, 0], [0.12, 0.2], [-0.12, 0.2]], 0.014, { back: true }).rotateY(s > 0 ? 0 : Math.PI).translate(x, -D + 0.01, z + out + s * 0.012), coat);
      for (const k of [-0.09, 0.09]) p.add('stainless', hexBolt(0.014).rotateY(s > 0 ? 0 : Math.PI).translate(x + k, -D + 0.08, z + out + s * 0.014), {});
      if (i < n) { const flip = i % 2; strut(p, [x + 0.05, flip ? -D : -SLAB, z], [(i + 1) * step - 0.05, flip ? -SLAB : -D, z], 0.06, 0.075, 'aluminium', coat); }
    }
    fringe(p, [0.1, -SLAB - 0.02, s * (width / 2)], [L - 0.1, -SLAB - 0.02, s * (width / 2)], { max: 0.42, cover: 0.5, density: 7, seed: o.seed + s });
    fringe(p, [0.1, -D - 0.08, z], [L - 0.1, -D - 0.08, z], { max: 0.95, cover: 0.46, density: 5, seed: o.seed + s * 3 });
  }
  for (let i = 0; i <= n; i++) {
    const x = Math.min(L - 0.07, Math.max(0.07, i * step));
    p.add('aluminiumDark', box(0.1, 0.16, width - 0.3, 0.008).translate(x, -SLAB - 0.09, 0), { slide: true, ...coat });
    if (i < n && i % 2 === 0) strut(p, [x, -D, -width / 2 + 0.15], [x + step, -D, width / 2 - 0.15], 0.06, 0.05, 'aluminium', coat);
    if (o.soffit !== false && i < n) for (let k = 0; k < 2; k++) {
      const q = new Part(), w = step - 0.12, h = width / 2 - 0.2;
      panel(q, (['ribbed', 'plain', 'perf', 'pressed'] as const)[Math.floor(hash(o.seed, i, k) * 4)]!, -w / 2, w / 2, -h / 2, h / 2, 0, { paint: k ? 'aluminium' : 'galv', metal: 'aluminiumDark', far: true, frost: 0.36, seed: hash(o.seed, i, k, 2) });
      p.merge(q, x + step / 2, -SLAB + 0.02, (k - 0.5) * (width / 2 - 0.04), 0, Math.PI / 2);
    }
  }
  // Trays hung inside the truss: chilled line, liquid line, power.
  for (const [z, r, paint] of [[-width * 0.22, 0.09, 'jacket'], [-width * 0.22 + 0.2, 0.025, 'copper'], [width * 0.2, 0.055, 'pvcTeal'], [width * 0.2 + 0.13, 0.02, 'rubber']] as const)
    p.add(paint, tube([[0.1, -SLAB - 0.3, z], [L - 0.1, -SLAB - 0.3, z]], r, r > 0.05 ? 14 : 8, { swap: true }), { slide: true, frost: paint === 'rubber' ? 0 : 0.4 });
  fringe(p, [0.4, -SLAB - 0.38, -width * 0.22], [L - 0.4, -SLAB - 0.38, -width * 0.22], { max: 0.5, cover: 0.5, density: 6, seed: o.seed + 9 });
  for (let k = 0; k < (o.lights ?? 0); k++) {
    const q = new Part(); q.merge(growStrip(1.4, { color: STANDBY, strength: 2.6, frost: 0.4, housing: 'aluminium' }), 0, 0, 0, 0, Math.PI / 2);
    p.merge(q, L * (k + 0.5) / o.lights!, -SLAB - 0.2, 0);
  }
  p.place(b, m);
}

export function buildDecks(b: LevelBuilder) {
  for (const [f, seed, lights] of [[SOUTH_FLIGHT, 3, 2], [WEST_FLIGHT, 5, 2], [HIGH_FLIGHT, 8, 1]] as const) {
    ramp(b, f.low, f.high, f.width, { deck: WALK, frost: 0.4, kerb: 'aluminium', hazard: false });
    underside(b, f.low, f.high, f.width, { depth: 0.86, seed, lights });
  }
  for (const f of [EAST_RECOVERY, SOUTH_RECOVERY]) { ramp(b, f.low, f.high, f.width, { deck: WALK, frost: 0.4, kerb: 'aluminium', hazard: false }); rampSides(b, f); }
  // The bridge across the vault carries its own deeper trusses, and is hung from the dome as well.
  underside(b, [44.6, VALVE_LANDING, -22.1], [72.7, VALVE_LANDING, -22.1], 4.2, { depth: 1.12, seed: 13, soffit: false, lights: 3 });
  underside(b, [73.62, GALLERY_FLOOR, -20], [73.62, GALLERY_FLOOR, 2.5], 0.36, { depth: 0.72, seed: 17, soffit: false });
  const drop = (y: number, ...p: [number, number][]) => { for (let i = 1; i < p.length; i++) edge(b, [p[i - 1]![0], y, p[i - 1]![1]], [p[i]![0], y, p[i]![1]], { fascia: 0.3, frost: 0.5, icicles: 0.55 }); };
  drop(GALLERY_FLOOR, [82, -20], [73.5, -20]); drop(GALLERY_FLOOR, [73.5, -14], [73.5, -2.5]); drop(GALLERY_FLOOR, [73.5, 2.5], [79.2, 2.5]);
  drop(HALL_FLOOR, [48, -3], [44.8, -3]); drop(HALL_FLOOR, [51.1, 5.2], [55.5, 5.2]); drop(HALL_FLOOR, [55.5, -2.5], [55.5, -3], [54, -3]);
  drop(VALVE_LANDING, [43.3, -20], [48, -20]); drop(VALVE_LANDING, [54, -20], [72.7, -20], [72.7, -24.2], [70.1, -24.2]); drop(VALVE_LANDING, [64.9, -24.2], [45.1, -24.2]);
  drop(COIL_TOP, [63.8, -34.8], [63.8, -32.2], [64.9, -32.2]); drop(COIL_TOP, [70.1, -32.2], [72.5, -32.2], [72.5, -34.8]);
  hangers(b); brackets(b); COLUMNS.forEach((c, i) => column(b, c, i));
}

/** The recovery ramps stand on a cased box: cladding on ribs, a kick strip, and rime banked along the foot. */
function rampSides(b: LevelBuilder, { low, high, width }: typeof EAST_RECOVERY) {
  const L = Math.abs(high[0] - low[0]), dir = Math.sign(high[0] - low[0]), rise = high[1] - low[1], n = Math.round(L / 1.35), step = L / n;
  for (const s of [-1, 1]) {
    // Seen from outside this face, x runs to the right: up the slope on one side, down it on the other.
    const p = new Part(), up = s * dir > 0, top = (x: number) => (up ? x : L - x) / L * rise - 0.32;
    for (let i = 0; i < n; i++) {
      const a = i * step + 0.03, c = (i + 1) * step - 0.03, h0 = top(a), h1 = top(c);
      if (Math.max(h0, h1) < 0.2) continue;
      const lo = 0.17, cross = a + (c - a) * Math.max(0, Math.min(1, (lo - h0) / (h1 - h0)));
      const face: V2[] = h0 < lo ? [[cross, lo], [c, lo], [c, h1]] : h1 < lo ? [[a, lo], [cross, lo], [a, h0]] : [[a, lo], [c, lo], [c, h1], [a, h0]];
      p.add(hash(i, s, L) < 0.3 ? 'white' : 'aluminium', plate(face, 0.022, { c: 0.008 }).translate(0, 0, 0.026), { slide: true, shade: pick(0.9, 1.08, i, s, 2), frost: 0.42 });
      const h = Math.max(0.1, top(i * step + 0.001));
      if (i) p.add('aluminiumDark', box(0.1, h, 0.05, 0.008, { open: ['-z'] }).translate(i * step, h / 2, 0.025), { slide: true, frost: 0.4 });
    }
    p.add('stainless', box(L, 0.15, 0.045, 0.006, { open: ['-z', '-y'] }).translate(L / 2, 0.075, 0.0225), { slide: true, frost: 0.6 });
    fringe(p, [0.2, top(0.2) + 0.03, 0.03], [L - 0.2, top(L - 0.2) + 0.03, 0.03], { max: 0.55, cover: 0.5, density: 7, seed: s + L });
    p.place(b, [s > 0 ? Math.min(low[0], high[0]) : Math.max(low[0], high[0]), low[1], low[2] + s * (width / 2 - 0.012)], s > 0 ? 0 : Math.PI);
  }
  const p = new Part();
  for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { const w = width / 3, h = (rise - 0.5) / 2; panel(p, j ? 'plain' : k === 1 ? 'hatch' : 'ribbed', -width / 2 + k * w, -width / 2 + (k + 1) * w, 0.12 + j * h, 0.12 + (j + 1) * h, -0.01, { paint: 'aluminium', metal: 'stainless', frost: 0.4, seed: hash(k, j, L) }); }
  p.place(b, [high[0], low[1], low[2]], dir * Math.PI / 2);
}

/** Rods from the dome's ribs to the outer edge of each span. */
function hangers(b: LevelBuilder) {
  const p = new Part();
  const hang = (x: number, y: number, z: number) => {
    const top = domeY(x, z) - 0.2;
    p.add('stainless', rod(0.022, top - y - 0.1, 8).translate(x, y + 0.1, z), { frost: 0.4 });
    for (const [at, r] of [[y + 0.55, 0.045], [top - 0.5, 0.045]] as const) p.add('castGrey', turn([[0.024, -0.17], [r, -0.12], [r, 0.12], [0.024, 0.17]], 6).translate(x, at, z), { frost: 0.4 });
    p.add('castGrey', box(0.14, 0.16, 0.1, 0.012).translate(x, y + 0.02, z), { frost: 0.4 });
    p.add('castGrey', box(0.3, 0.05, 0.3, 0.01).translate(x, top, z), { frost: 0.2 });
    fringe(p, [x - 0.05, y - 0.06, z], [x + 0.05, y - 0.06, z], { max: 0.3, density: 40, cover: 1, seed: x });
  };
  for (const x of [57.2, 61.4]) for (const z of [-19.93, -24.27]) hang(x, VALVE_LANDING - 0.15, z);
  for (const x of [47.93, 54.07]) hang(x, HALL_FLOOR + 0.55, -8.6);
  for (const z of [-2.57, 2.57]) hang(64.5, HALL_FLOOR - 1.65, z);
  p.place(b, [0, 0, 0]);
}

/** Cantilever brackets carrying the walks off the wall. */
function brackets(b: LevelBuilder) {
  const p = new Part();
  for (const z of [-19, -10.6, -7.4]) knee(p, [81.82, GALLERY_FLOOR - SLAB - 0.32, z], [-1, 0]);
  for (const x of [64.6, 67.5, 70.4]) knee(p, [x, COIL_TOP - SLAB - 0.32, -34.82], [0, 1]);
  p.place(b, [0, 0, 0]);
}
function knee(p: Part, [x, y, z]: V3, [ux, uz]: [number, number]) {
  const out = (d: number, h: number): V3 => [x + ux * d, y + h, z + uz * d];
  strut(p, out(0, -0.06), out(1.75, -0.06), 0.12, 0.14, 'aluminiumDark', { frost: 0.4 });
  strut(p, out(0, -1.25), out(1.6, -0.12), 0.09, 0.11, 'aluminium', { frost: 0.4 });
  strut(p, out(0.05, -1.4), out(0.05, 0), 0.2, 0.08, 'castGrey', { frost: 0.4, up: [ux, 0, uz] });
}

/** An H-section column on a bolted foot, with a head bracket out to the far side of what it carries. */
function column(b: LevelBuilder, [x, z, top]: [number, number, number], seed: number) {
  const p = new Part(), under = top - (top === VALVE_LANDING ? 1.2 : 0.66), h = under - COIL_PIT, w = 0.13, t = 0.018;
  const section: V2[] = [[-w, -w], [w, -w], [w, -w + t], [t / 2, -w + t], [t / 2, w - t], [w, w - t], [w, w], [-w, w], [-w, w - t], [-t / 2, w - t], [-t / 2, -w + t], [-w, -w + t]];
  p.add('aluminiumDark', plate(section, h, { c: 0.004 }).rotateX(-Math.PI / 2).translate(x, under, z), { slide: true, frost: 0.45 });
  p.add('castGrey', box(0.5, 0.05, 0.5, 0.012, { open: ['-y'] }).translate(x, COIL_PIT + 0.025, z), { frost: 0.6 });
  p.add('castGrey', box(0.42, 0.04, 0.42, 0.01).translate(x, under - 0.02, z), { frost: 0.4 });
  for (const s of [-1, 1]) for (const k of [-1, 1]) p.add('stainless', hexBolt(0.022).rotateX(-Math.PI / 2).translate(x + s * 0.19, COIL_PIT + 0.05, z + k * 0.19), { frost: 0.3 });
  for (const s of [-1, 1]) p.add('castGrey', plate([[0, 0], [0.12, 0], [0.02, 0.3], [0, 0.3]], 0.016, { back: true }).rotateY(s > 0 ? 0 : Math.PI).translate(x + s * w, COIL_PIT + 0.05, z + s * 0.008), { frost: 0.6 });
  for (let y = COIL_PIT + 1.6; y < under - 0.4; y += 1.9) p.add('stainless', box(2 * w + 0.03, 0.07, 2 * w + 0.03, 0.006).translate(x, y, z), { frost: 0.4 });
  // A hazard band at the height a trolley hits.
  p.add('amber', box(2 * w + 0.022, 0.34, 2 * w + 0.022, 0.006).translate(x, COIL_PIT + 1.05, z), { frost: 0.35, wear: 1 });
  if (top === VALVE_LANDING) strut(p, [x, under - 1.5, z + 0.1], [x, under - 0.05, z + 2.2], 0.1, 0.12, 'aluminium', { frost: 0.4 });
  glaze(p, 0.24, 1.4 + seed % 3 * 0.4, x, under - 0.1, z + w + 0.004, seed + 3, { thick: 0.7 });
  puddle(p, pick(0.6, 1.1, seed), pick(0.5, 0.9, seed, 2), x, COIL_PIT + 0.004, z, seed);
  p.place(b, [0, 0, 0]);
  b.physics_box([x, COIL_PIT + h / 2, z], [0.15, h / 2, 0.15]);
}

export function buildRails(b: LevelBuilder) {
  RAILS.forEach((points, r) => {
    rail(b, points, { post: 'aluminium', rail: 'aluminium', frost: 0.52, height: RAIL_HEIGHT, toe: true });
    const p = new Part();
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!, c = points[i]!, L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      const yaw = Math.atan2(c[0] - a[0], c[2] - a[2]), pitch = -Math.asin((c[1] - a[1]) / L), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
      const at = (t: number, h: number) => new THREE.Vector3(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t + h, a[2] + (c[2] - a[2]) * t);
      for (const [h, thick] of [[RAIL_HEIGHT, 0.036], [RAIL_HEIGHT * 0.55, 0.024], [RAIL_HEIGHT * 0.26, 0.024], [0.07, 0.05]] as const) b.physics.addStaticBox(at(0.5, h), new THREE.Vector3(0.036, thick, L / 2), q);
      const n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / 1.4));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) b.physics_box(at(k / n, RAIL_HEIGHT / 2).toArray(), [0.03, RAIL_HEIGHT / 2, 0.03]);
      const lifted = (v: V3, h: number): V3 => [v[0], v[1] + h, v[2]];
      fringe(p, lifted(a, RAIL_HEIGHT - 0.03), lifted(c, RAIL_HEIGHT - 0.03), { max: 0.3, cover: 0.62, density: 10, seed: r * 7 + i });
      fringe(p, lifted(a, RAIL_HEIGHT * 0.55 - 0.02), lifted(c, RAIL_HEIGHT * 0.55 - 0.02), { max: 0.17, cover: 0.42, density: 8, seed: r * 7 + i + 0.5 });
      // Hoarfrost has built up along the top of the bar.
      if (L > 0.5) p.add('frost', tube(Array.from({ length: Math.ceil(L / 0.13) + 1 }, (_, k) => { const t = Math.min(1, k * 0.13 / L), v = at(t, RAIL_HEIGHT + 0.012); return [v.x, v.y, v.z] as V3; }), (t) => 0.026 + 0.01 * Math.sin(t * L * 7 + r) * Math.sin(t * L * 2.3 + i), 7), { slide: true });
    }
    p.place(b, [0, 0, 0]);
  });
  // Lanterns mark the way: at each turn, never more than you need to see the next.
  for (const [x, y, z] of [[73.59, GALLERY_FLOOR, -3.2], [73.59, GALLERY_FLOOR, -13.95], [55.41, HALL_FLOOR, -2.6], [48, HALL_FLOOR, -2.91], [54, VALVE_LANDING, -20.09], [64.9, VALVE_LANDING, -24.11], [70.1, COIL_TOP, -32.29]] as const)
    lantern({ color: WORK, strength: 3, frost: 0.3, wash: [0.9, 0.18] }, 0.27).place(b, [x, y + RAIL_HEIGHT + 0.03, z]);
}

/** The drain valve's stand: an amber gearbox on the main, its gauge and lamp. The wheel itself is the player's. */
export function buildValveStand(b: LevelBuilder) {
  const [vx, vy, vz] = DRAIN_WHEEL, y = VALVE_LANDING, p = new Part(), front = vz + 0.085;
  p.add('castGrey', box(1.5, 0.12, 0.66, 0.02).translate(vx, y + 0.06, front + 0.33), { slide: true, frost: 0.5 });
  p.add('castGrey', box(1.04, 0.36, 1.1, 0.03).translate(vx, y - 0.22, vz + 0.24), { slide: true, frost: 0.4 });
  p.add('amber', box(1.12, 1.5, 0.52, 0.06, { border: 0.2 }).translate(vx, y + 0.87, front + 0.3), { slide: true, frost: 0.14 });
  p.add('amber', box(1.24, 0.12, 0.62, 0.025).translate(vx, y + 1.66, front + 0.31), { slide: true, frost: 0.4 });
  p.add('castDark', box(0.98, 0.98, 0.05, 0.02).translate(vx, vy, front + 0.02), { frost: 0.12 });
  for (const s of [-1, 1]) {
    // Bump bars either side fill out the stand to its collision.
    p.add('stainless', tube([[vx + s * 0.7, y + 0.1, front + 0.1], [vx + s * 0.7, y + 1.78, front + 0.1], [vx + s * 0.7, y + 1.86, front + 0.2], [vx + s * 0.7, y + 1.86, front + 0.5], [vx + s * 0.7, y + 1.78, front + 0.58], [vx + s * 0.7, y + 0.1, front + 0.58]], 0.03, 10), { frost: 0.4 });
    for (const h of [0.42, 1.24]) p.add('castGrey', box(0.18, 0.06, 0.1, 0.01).translate(vx + s * 0.62, y + h, front + 0.34), { frost: 0.3 });
    for (const h of [0.24, 0.6, 1.14, 1.5]) p.add('stainless', hexBolt(0.02).rotateY(Math.PI).translate(vx + s * 0.5, y + h, front + 0.04), {});
  }
  // Bonnet and coupling back to the main.
  p.add('castTeal', turn([[0.3, 0], [0.3, 0.06], [0.2, 0.09], [0.2, 0.24], [0.33, 0.27], [0.33, 0.36]], 24).rotateX(Math.PI / 2).translate(vx, vy, front + 0.5), { frost: 0.3 });
  p.decal({ kind: 'plate', title: 'IRRIGATION MAIN', lines: ['DRAIN VALVE', 'OPEN: ANTICLOCKWISE'], w: 0.46, h: 0.19 }, vx, y + 0.34, front + 0.04, Math.PI);
  p.decal({ kind: 'hazard', w: 1, h: 0.07 }, vx, y + 0.17, front + 0.04, Math.PI);
  p.add('white', box(0.2, 0.32, 0.14, 0.02).translate(vx - 0.68, y + 1.02, front - 0.02), { frost: 0.3 });
  hose(p, [vx - 0.68, y + 0.86, front], [vx - 0.5, y + 0.2, front + 0.3], 0.018, { sag: 0.12 });
  gauge(p, [vx + 0.3, y + 1.72, front + 0.12], [0, 0, -1], { r: 0.1, unit: 'kPa', max: 400, value: 0.78, frost: 0.2 });
  sightGlass(p, [vx + 0.62, y + 0.55, front + 0.02], 0.62, { yaw: Math.PI, color: 0x9fe6dc, strength: 2.4, fill: 0.86, frost: 0.3 });
  // The work lamp: a hooded shade on a gooseneck, square over the wheel.
  const neck: V3[] = Array.from({ length: 15 }, (_, i) => { const a = Math.PI * i / 14; return [vx - 0.42 + (1 - Math.cos(a)) * 0.2, y + 2.7 + Math.sin(a) * 0.34, front + 0.3 - (i / 14) * 0.72]; });
  p.add('castDark', tube([[vx - 0.42, y + 1.7, front + 0.3], ...neck], 0.024, 10), { frost: 0.3 });
  const shade = new Part(), [lx, ly, lz] = neck.at(-1)!;
  shade.add('castDark', turn([[0.24, -0.16], [0.235, -0.13], [0.13, -0.02], [0.05, 0.02], [0.05, 0.1], [0, 0.1]], 24), { frost: 0.3 });
  const lining: V2[] = [[0.24, -0.16], [0.225, -0.135], [0.12, -0.03]];
  shade.add('white', turn(lining, 24), {});
  shade.lens(turn([[0, -0.15], [0.07, -0.13], [0.085, -0.08], [0.05, -0.03]], 16, { soft: true }), WORK, 8);
  p.merge(shade, lx, ly, lz, 0, 0.12);
  fringe(p, [lx - 0.2, ly - 0.15, lz - 0.1], [lx + 0.2, ly - 0.15, lz - 0.1], { max: 0.16, density: 14, cover: 0.8, seed: 4 });
  fringe(p, [vx - 0.6, y + 1.6, front], [vx + 0.6, y + 1.6, front], { max: 0.28, density: 11, cover: 0.6, seed: 6 });
  // The coolant bottle's cradle, bolted out over the pit.
  const [cx, cy, cz] = DROP_COOLANT;
  p.add('castGrey', box(0.94, 0.05, 1.6, 0.012).translate(cx, cy - 0.025, cz - 0.33), { slide: true, frost: 0.5 });
  for (const s of [-1, 1]) {
    p.add('aluminium', box(0.05, 0.14, 1.6, 0.008).translate(cx + s * 0.45, cy - 0.02, cz - 0.33), { frost: 0.5 });
    strut(p, [cx + s * 0.4, cy - 0.06, cz + 0.4], [cx + s * 0.4, cy - 0.75, cz - 1.1], 0.05, 0.07, 'aluminium', { frost: 0.5 });
  }
  p.add('stainless', tube(Array.from({ length: 21 }, (_, i): V3 => [cx + Math.cos(i / 10 * Math.PI) * 0.4, cy + 0.14, cz + Math.sin(i / 10 * Math.PI) * 0.4]), 0.016, 6), { frost: 0.4 });
  p.decal({ kind: 'warning', title: 'COOLANT', text: 'CONTENTS UNDER PRESSURE', w: 0.5, h: 0.2 }, cx, cy - 0.14, cz - 1.14, Math.PI);
  fringe(p, [cx - 0.45, cy - 0.09, cz + 0.47], [cx + 0.45, cy - 0.09, cz + 0.47], { max: 0.5, density: 12, cover: 0.8, seed: 8 });
  p.place(b, [0, 0, 0]);
}

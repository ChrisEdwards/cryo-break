// The Seed Archive's shell: a flat, serviced ring of ceiling over the racks, and over the island a low dome of quilted
// insulation on radial ribs, gathered into one round light. The dry air comes down through its middle.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { rectangle, type Outline } from '../shared/blockout';
import {
  ARCHIVE_DOOR_ALONG, ARCHIVE_DOOR_EDGE, ARCHIVE_FLOOR, ARCHIVE_LOOP, ARCHIVE_PLAN, ARCHIVE_ROOF, BANKS, CANOPY, CANOPY_DROP, CORE_TOP,
  DOME, DOME_RISE, ISLAND, ISLAND_CENTRE, MISSING_BAY, TIERS,
} from './archive-layout';
import { frame } from './archive-racks';
import { ARCHIVE_PORTAL } from './jacket-layout';
import { backing } from '../kit/casting';
import { ceiling } from '../kit/ceiling';
import { AMBER, bulkhead, growStrip, JADE, mount, panelLight, ROSE } from '../kit/fixtures';
import { deck, floorPlan } from '../kit/floor';
import { fringe, rime } from '../kit/ice';
import { hash, pick, Part } from '../kit/paint';
import { hexBolt, panel, type PanelKind } from '../kit/panels';
import { cableTray, flange, pipe, support } from '../kit/pipes';
import { runs } from '../kit/run';
import { along, box, Faces, rib, rod, tube, turn, unit, type V2, type V3, type Vert } from '../kit/shape';
import { SAGE_WALL, wallRun, walls, type WallStyle } from '../kit/walls';

export const ARCHIVE_DECK = 'seed-archive-floor';
const [CX, CZ] = ISLAND_CENTRE, RING = 1.85, SPRING = ARCHIVE_ROOF + 0.42, CROWN = ARCHIVE_ROOF + DOME_RISE;

/** Where the ribs stand round the dome's edge: at its corners, and between them where a side is long. */
const FEET: V2[] = DOME.flatMap((p, i) => {
  const q = DOME[(i + 1) % DOME.length]!, n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4.6));
  return Array.from({ length: n }, (_, k): V2 => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
});
/** The dome's inner face: `u` 0..1 between two ribs' feet, `t` 0 at the spring to 1 at the light. */
function domeAt(a: V2, c: V2, u: number, t: number, lift = 0): V3 {
  const x = a[0] + (c[0] - a[0]) * u, z = a[1] + (c[1] - a[1]) * u, d = Math.hypot(x - CX, z - CZ), k = Math.cos(t * Math.PI / 2), s = Math.sin(t * Math.PI / 2);
  const r = RING + (d - RING) * k - lift * k, y = SPRING + (CROWN - SPRING) * s - lift * s;
  return [CX + (x - CX) / d * r, y, CZ + (z - CZ) / d * r];
}

/** The dome as something to hit: bolts and debris meet what you see. */
export function domeShell(): THREE.BufferGeometry {
  const pos: number[] = [], tri = (...p: V3[]) => p.forEach((q) => pos.push(...q)), n = 5;
  FEET.forEach((a, i) => {
    const c = FEET[(i + 1) % FEET.length]!;
    tri([a[0], ARCHIVE_ROOF, a[1]], [c[0], ARCHIVE_ROOF, c[1]], domeAt(a, c, 1, 0)); tri([a[0], ARCHIVE_ROOF, a[1]], domeAt(a, c, 1, 0), domeAt(a, c, 0, 0));
    for (let k = 0; k < n; k++) { const q = [[0, k], [1, k], [1, k + 1], [0, k + 1]].map(([u, t]) => domeAt(a, c, u!, t! / n)) as [V3, V3, V3, V3]; tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); }
    tri(domeAt(a, c, 0, 1), domeAt(a, c, 1, 1), [CX, CROWN, CZ]);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return g;
}

function dome(b: LevelBuilder) {
  const p = new Part(), tiers = 4, inward = (q: V3): V3 => unit([CX - q[0], -1.2, CZ - q[2]]);
  FEET.forEach((a, i) => {
    const c = FEET[(i + 1) % FEET.length]!, wide = Math.hypot(c[0] - a[0], c[1] - a[1]), dir = Math.atan2(a[0] - CX, a[1] - CZ), D = Math.hypot(a[0] - CX, a[1] - CZ);
    // Foil between the ribs, puffed between its hems and sagging a little under its own weight.
    for (let k = 0; k < tiers; k++) {
      const f = new Faces(), n = 7, halves = k < 2 && wide > 3 ? 2 : 1;
      for (let h = 0; h < halves; h++) {
        const full = pick(0.1, 0.2, i, k, h), cu = pick(0.38, 0.62, i, k, h, 2), hill = (x: number, m: number) => Math.max(0, Math.sin(Math.PI * (x < m ? x / m * 0.5 : 0.5 + (x - m) / (1 - m) * 0.5)));
        const P = (x: number, y: number) => domeAt(a, c, (h + x) / halves, (k + y) / tiers, 0.02 + full * (hill(x, cu) * hill(y, 0.42)) ** 0.6);
        const V = (x: number, y: number): Vert => {
          const e = 0.03, p0 = P(Math.max(0, x - e), y), p1 = P(Math.min(1, x + e), y), q0 = P(x, Math.max(0, y - e)), q1 = P(x, Math.min(1, y + e)), s: V3 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], t: V3 = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]];
          let m = unit([s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]); const g = P(x, y), w = inward(g);
          if (m[0] * w[0] + m[1] * w[1] + m[2] * w[2] < 0) m = [-m[0], -m[1], -m[2]];
          return { p: g, n: m, uv: [i * 3 + h + x * 1.3, k * 2 + y * 1.3], shade: 0.5 + 0.5 * (hill(x, 0.5) * hill(y, 0.5)) ** 0.4 };
        };
        const grid = Array.from({ length: n + 1 }, (_, x) => Array.from({ length: n + 1 }, (_, y) => V(x / n, y / n)));
        for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
          const q = [grid[x]![y]!, grid[x + 1]![y]!, grid[x + 1]![y + 1]!, grid[x]![y + 1]!] as const, u = q[0].p, v = q[1].p, w = q[2].p, e1 = [v[0]! - u[0]!, v[1]! - u[1]!, v[2]! - u[2]!], e2 = [w[0]! - u[0]!, w[1]! - u[1]!, w[2]! - u[2]!];
          const s = inward([u[0]!, u[1]!, u[2]!]), facing = (e1[1]! * e2[2]! - e1[2]! * e2[1]!) * s[0] + (e1[2]! * e2[0]! - e1[0]! * e2[2]!) * s[1] + (e1[0]! * e2[1]! - e1[1]! * e2[0]!) * s[2];
          if (facing > 0) f.quad(...q); else f.quad(q[3], q[2], q[1], q[0]);
        }
        if (halves > 1 && h) p.add('galvDark', tube(Array.from({ length: 5 }, (_, y) => domeAt(a, c, 0.5, (k + y / 4) / tiers, 0.03)), 0.014, 5), {});
      }
      p.add('quiltDark', f.build(), { shade: pick(0.52, 0.76, i, k), frost: k ? 0.05 : 0.14 });
      // Purlins ride the hems between one rib and the next.
      const lo = domeAt(a, c, 0, k / tiers, 0.05), hi = domeAt(a, c, 1, k / tiers, 0.05), run = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
      p.add('aluminium', along(box(0.07, run, 0.06, 0.008, { open: ['+y', '-y'] }).translate(0, run / 2, 0), lo, hi), { slide: true, frost: 0.2 });
    }
    // The upstand between the flat ceiling and the spring.
    const { m } = frame([a[0], a[1]], [c[0], c[1]]), q = new Part(), up = SPRING - ARCHIVE_ROOF;
    q.add('aluminiumDark', box(wide, up + 0.1, 0.05, 0.008, { open: ['+x', '-x'] }).translate(wide / 2, ARCHIVE_ROOF + up / 2 - 0.02, 0), { slide: true, frost: 0.2 });
    for (const y of [ARCHIVE_ROOF - 0.05, SPRING - 0.02]) q.add('aluminium', box(wide, 0.06, 0.12, 0.01, { open: ['+x', '-x'] }).translate(wide / 2, y, 0.02), { slide: true, frost: 0.35 });
    for (let x = 0.4; x < wide - 0.2; x += 0.6) q.add('stainless', hexBolt(0.012).translate(x, ARCHIVE_ROOF + up / 2, 0.026), {});
    q.place(b, m);
    // Rib: an I-beam bent to the dome, its web drilled for lightness.
    const path: V2[] = [[D, ARCHIVE_ROOF - 0.02], ...Array.from({ length: 10 }, (_, k): V2 => { const t = k / 9 * Math.PI / 2; return [RING + (D - RING) * Math.cos(t), SPRING + (CROWN - SPRING) * Math.sin(t)]; })];
    const r = new Part(), coat = { slide: true as const, frost: 0.16, shade: pick(0.92, 1.08, i) };
    r.add('aluminiumDark', rib(path, [[-0.03, 0], [0.03, 0], [0.03, 0.24], [-0.03, 0.24]]), coat);
    r.add('aluminium', rib(path, [[-0.085, 0.24], [0.085, 0.24], [0.085, 0.256], [-0.085, 0.256]]), coat);
    r.add('aluminium', box(0.26, 0.3, 0.2, 0.012).translate(0, ARCHIVE_ROOF + 0.05, D - 0.1), coat);
    for (const s of [-1, 1]) for (const y of [-0.05, 0.15]) r.add('stainless', hexBolt(0.016).rotateY(Math.PI).translate(s * 0.09, ARCHIVE_ROOF + y, D - 0.2), {});
    r.place(b, new THREE.Matrix4().makeRotationY(dir).setPosition(CX, 0, CZ));
  });

  // The light it all leads to: a compression ring with a round lens in it, and the duct that comes through.
  const y = CROWN, metal = { slide: true as const, frost: 0.15 };
  p.add('aluminium', turn([[RING - 0.16, y - 0.06], [RING - 0.16, y - 0.22], [RING - 0.12, y - 0.26], [RING + 0.08, y - 0.26], [RING + 0.12, y - 0.2], [RING + 0.12, y + 0.06]], 42).translate(CX, 0, CZ), metal);
  p.add('white', turn([[0.62, y - 0.05], [RING - 0.14, y - 0.05]], 42).translate(CX, 0, CZ), { shade: 0.9 });
  p.lens(turn([[0.82, y - 0.12], [1.52, y - 0.12]], 42).translate(CX, 0, CZ), JADE, 0.9);
  p.add('aluminiumDark', turn([[0.5, y - 0.04], [0.5, y - 0.24], [0.56, y - 0.28], [0.8, y - 0.17], [0.8, y - 0.1]], 36).translate(CX, 0, CZ), metal);
  for (let k = 0; k < 14; k++) {
    const a = (k + 0.5) / 14 * Math.PI * 2, m = new THREE.Matrix4().makeRotationY(a).setPosition(CX, 0, CZ), q = new Part();
    q.add('aluminiumDark', box(0.022, 0.05, 0.86, 0.005).translate(0, y - 0.15, 1.18), metal);
    q.add('stainless', hexBolt(0.02).rotateX(Math.PI / 2).translate(0, y - 0.26, RING - 0.02), {});
    q.place(b, m);
  }
  // Dry air, down into the cabinets on the island.
  const duct = pipe(p, [[CX, CORE_TOP + 0.02, CZ], [CX, y + 0.02, CZ]], 0.34, { paint: 'galv', joint: 'aluminiumDark', flange: 1.9, frost: 0.12, seg: 28, caps: false });
  flange(p, { at: [CX, CORE_TOP + 0.09, CZ], dir: [0, 1, 0] }, 0.34, { paint: 'aluminiumDark', frost: 0.4 });
  p.decal({ kind: 'flow', text: 'DRY AIR', w: 0.7, h: 0.12, color: 0x4f5a55 }, CX + 0.345, CORE_TOP + 1.2, CZ, Math.PI / 2, 0, Math.PI / 2);
  for (const s of [1.2, 4.1]) if (s < duct.length) p.add('stainless', turn([[0.34, 0], [0.352, 0.002], [0.352, 0.05], [0.34, 0.052]], 28).translate(CX, CORE_TOP + s, CZ), {});
  p.place(b, [0, 0, 0]);

  // Three working lights hang in it on rods, one before the island and one over each long aisle.
  HUNG.forEach(([x, z, w, yaw, power, reach], k) => {
    const q = new Part(), hy = ARCHIVE_ROOF - (k ? 0.55 : 1.35), D = 0.62, d = Math.hypot(x - CX, z - CZ), rise = SPRING + (CROWN - SPRING) * Math.sqrt(Math.max(0.05, 1 - (Math.min(d, 9) / 9.6) ** 2)) - hy;
    q.mergeAt(panelLight(w, D, { color: 0x9deec4, strength: 1.35, frost: 0.25, housing: 'aluminiumDark' }), mount([0, 0, 0], [0, -1, 0], [1, 0, 0]));
    q.add('aluminiumDark', box(w + 0.2, 0.1, D + 0.2, 0.02).translate(0, 0.045, 0), { slide: true, frost: 0.45 });
    q.add('castDark', box(0.42, 0.09, 0.2, 0.012).translate(-w * 0.2, 0.135, 0), { slide: true, frost: 0.2 });
    for (const s of [-1, 1]) {
      // A frame of angle either side, slung from two rods with turnbuckles.
      q.add('aluminium', box(w + 0.5, 0.05, 0.035, 0.005).translate(0, 0.03, s * (D / 2 + 0.17)), { slide: true, frost: 0.4 });
      q.add('aluminium', box(0.04, 0.045, D + 0.42, 0.005).translate(s * (w / 2 + 0.17), 0.035, 0), { slide: true, frost: 0.4 });
      for (const sz of [-1, 1]) { const rx = s * (w / 2 + 0.17), rz = sz * (D / 2 + 0.17); q.add('stainless', rod(0.007, rise, 6).translate(rx, 0.03, rz), {}); q.add('stainless', rod(0.015, 0.13, 8).translate(rx, 0.24, rz), {}); q.add('stainless', hexBolt(0.016).rotateX(Math.PI / 2).translate(rx, 0.004, rz), {}); }
      rime(q, [-w / 2 - 0.22, 0.056, s * (D / 2 + 0.17)], [w / 2 + 0.22, 0.056, s * (D / 2 + 0.17)], { r: 0.026, seed: k * 2 + s, needles: 10 });
      fringe(q, [-w / 2 - 0.05, -0.045, s * (D / 2 + 0.05)], [w / 2 + 0.05, -0.045, s * (D / 2 + 0.05)], { max: 0.26, seed: k * 3 + s + 5, cover: 0.75, density: 11 });
    }
    q.add('rubber', tube([[-w * 0.2, 0.17, 0], [-w * 0.2, 0.6, 0.05], [-w * 0.2 + 0.12, rise, 0.02]], 0.012, 6), {});
    q.lamp(0, -1.5, k ? 0 : 2.6, 0xc4f0d8, power, reach);
    q.place(b, new THREE.Matrix4().makeRotationY(yaw).setPosition(x, hy, z));
  });
}
/** x, z, length, turn, and what its lamp gives. */
const HUNG: [x: number, z: number, w: number, yaw: number, power: number, reach: number][] = [[46.8, -60.9, 1.9, Math.PI / 2, 26, 14], [41.0, -55.4, 1.7, 0.1, 42, 12.5], [42.4, -67.0, 1.7, -0.12, 42, 12.5]];

/** The walls with no racks: cabinet steel, darker than the farm's, and what keeps the room dry. */
const STYLE: Partial<WallStyle> = {
  panel: 'vaultGreen', lower: 'vaultDark', frame: 'aluminiumDark', metal: 'aluminium', plinth: 'rubber', frost: 0.1, pitch: 2.25, row: 1.45, band: [1.12, 1.44],
  kinds: ['plain', 'pressed', 'plain', 'hatch', 'pressed', 'split'], lowerKinds: ['plain', 'vent', 'pressed', 'plain'],
};

function shell(b: LevelBuilder) {
  const { w, h } = ARCHIVE_PORTAL, openings = [{ edge: ARCHIVE_DOOR_EDGE, along: ARCHIVE_DOOR_ALONG, width: w, bottom: ARCHIVE_FLOOR, top: ARCHIVE_FLOOR + h }];
  walls(b, { outline: ARCHIVE_PLAN, floor: ARCHIVE_FLOOR, roof: ARCHIVE_ROOF, openings, skip: [0, 4, 5, 6], style: STYLE, services: 'mixed', seed: 40 });
  backing(b, { outline: ARCHIVE_PLAN, floor: ARCHIVE_FLOOR - 0.1, roof: ARCHIVE_ROOF + 0.32, openings, holes: [DOME] });
  // The missing bay's place on the wall.
  for (const run of runs([MISSING_BAY[0]!, MISSING_BAY[1]!], { open: true })) wallRun(b, run, { ...SAGE_WALL, ...STYLE, panel: 'sageGrey', kinds: ['plain'], band: null, pitch: 3.3, row: 2.2 } as WallStyle, { floor: ARCHIVE_FLOOR, roof: TIERS[2]!, seed: 50 });

  // Cornice and services over the wall drawers: a folded coaming, cables, and a rose strip now and then.
  for (const run of runs(ARCHIVE_PLAN, { skip: [1, 2, 3] })) {
    const p = new Part(), y = ARCHIVE_FLOOR + 6.42;
    p.add('steelDark', box(run.length, 0.4, 0.03, 0.004, { open: ['-z', '+x', '-x'] }).translate(run.length / 2, y + 0.19, 0.005), { slide: true });
    p.add('aluminium', box(run.length, 0.045, 0.14, 0.01, { open: ['-z', '+x', '-x'] }).translate(run.length / 2, y + 0.02, 0.07), { slide: true, frost: 0.4 });
    pipe(p, [[0.1, y + 0.2, 0.1], [run.length - 0.1, y + 0.2, 0.1]], 0.036, { paint: 'pvcTeal', flange: 2.2, joint: 'castGrey', frost: 0.15, seg: 10 });
    pipe(p, [[0.1, y + 0.3, 0.075], [run.length - 0.1, y + 0.3, 0.075]], 0.017, { paint: 'copper', flange: 0, frost: 0.15 });
    p.place(b, run.matrix);
    for (let k = 0, n = Math.max(1, Math.round(run.length / 5)); k < n; k++) growStrip(1.05, { strength: 1.9, wash: [1.3, 0.34], frost: 0.1 }).place(b, run.matrix.clone().multiply(new THREE.Matrix4().makeRotationX(0.45).setPosition((k + 0.5) / n * run.length, y - 0.055, 0.045)));
  }
}

function overhead(b: LevelBuilder) {
  const lit: V2[] = [[35.6, -57.4], [41.6, -52.0], [35.3, -67.6], [44.2, -72.3], [51.7, -53.6]];
  const near = (x: number, z: number) => lit.find(([lx, lz]) => Math.abs(lx - x) < 0.68 && Math.abs(lz - z) < 1.25);
  ceiling(b, {
    outline: ARCHIVE_PLAN, y: ARCHIVE_ROOF, beams: 'x', holes: [DOME, CANOPY], seed: 9,
    style: { beam: 'aluminiumDark', panel: 'sageGrey', metal: 'aluminium', frost: 0.16, coffers: ['panel', 'quilt', 'open', 'quilt', 'perf', 'panel'] },
    coffer: (x, z) => near(x, z) ? 'light' : undefined,
    light: () => ({ strength: 1, frost: 0.2 }),
  });
  // Behind the island the grow strips have it: a rose dusk at the far end, for the jade to stand against.
  b.lamp([34.6, ARCHIVE_ROOF - 1.3, -58.4], ROSE, 15, 9); b.lamp([36.2, ARCHIVE_ROOF - 1.2, -69.2], ROSE, 13, 8.5);

  // The canopy over the door: a dropped plenum, plain below, its face a bank of grilles that dries what comes in.
  const y = ARCHIVE_ROOF - CANOPY_DROP;
  ceiling(b, { outline: CANOPY, y, beams: 'z', seed: 14, style: { beam: 'aluminiumDark', panel: 'vaultGreen', frost: 0.1, coffers: ['panel', 'perf', 'panel'], pitch: 1.75, bay: 1.35 },
    coffer: (x, z) => Math.abs(z + 60.2) < 0.7 && x < 52.2 ? 'light' : undefined, light: () => ({ color: AMBER, strength: 1.2 }) });
  b.lamp([51.3, y - 0.6, -60.2], AMBER, 8, 6);
  const faces: [V2, V2][] = [[CANOPY[0]! as V2, CANOPY[3]! as V2], [CANOPY[1]! as V2, CANOPY[0]! as V2], [CANOPY[3]! as V2, CANOPY[2]! as V2]];
  faces.forEach(([a, c], k) => {
    let { m, length } = frame(a, c);
    // Whichever way round, its face is on the side away from the canopy.
    const z = new THREE.Vector3().setFromMatrixColumn(m, 2), mid = new THREE.Vector3(52.1 - (a[0] + c[0]) / 2, 0, -60.8 - (a[1] + c[1]) / 2);
    if (z.dot(mid) > 0) ({ m, length } = frame(c, a));
    const p = new Part(), n = Math.max(1, Math.round(length / 1.35)), w = length / n;
    p.add('black', box(length, CANOPY_DROP, 0.02, 0.001, { open: ['-z'] }).translate(length / 2, y + CANOPY_DROP / 2, 0), {});
    for (let i = 0; i < n; i++) {
      const vent = k === 0 && i % 2 === 1, rows: [number, number, PanelKind][] = [[y + 0.14, y + 0.72, 'plain'], [y + 0.72, y + 1.86, vent ? 'vent' : 'pressed'], [y + 1.86, y + 2.72, 'plain']];
      for (const [lo, hi, kind] of rows) panel(p, kind, i * w, (i + 1) * w, lo, hi, 0.004, { paint: kind === 'vent' ? 'aluminiumDark' : 'vaultGreen', metal: 'aluminiumDark', seed: hash(k, i, lo), frost: 0.12 });
    }
    p.add('aluminium', box(length + 0.05, 0.15, 0.1, 0.012, { open: ['-z'] }).translate(length / 2, y + 0.055, 0.03), { slide: true, frost: 0.3 });
    p.add('aluminiumDark', box(length + 0.04, 0.08, 0.07, 0.01, { open: ['-z'] }).translate(length / 2, y + 2.76, 0.03), { slide: true, frost: 0.2 });
    if (k === 0) p.decal({ kind: 'stencil', text: 'SEED ARCHIVE', size: 0.34, color: 0xcfcbb4, worn: 0.2 }, length / 2, y + 0.43, 0.05);
    p.place(b, m);
  });

  // Dry-air mains come in over the bare walls, turn along the dome's edge and drop to each rack.
  const p = new Part(), r = 0.13;
  const north = pipe(p, [[53.0, 26.3, -66.8], [48.3, 26.3, -72.9], [38.4, 26.3, -72.0]], r, { paint: 'pvcWhite', joint: 'castTeal', band: 'pvcTeal', flange: 2.4, frost: 0.22 });
  const south = pipe(p, [[53.0, 26.3, -56.8], [47.4, 26.3, -50.2], [36.6, 26.3, -51.9], [32.1, 26.3, -60.6]], r, { paint: 'galv', joint: 'castGrey', band: 'pvcTeal', flange: 2.4, frost: 0.22 });
  for (const line of [north, south]) for (let s = 1.1; s < line.length - 0.5; s += 2.7) support(p, line.station(s), r, { kind: 'hang', reach: 0.44, frost: 0.2 });
  // And round the outside of the dome's edge: what the island is fed by.
  const ring = (k: number, h: number): V3[] => [...DOME, DOME[0]!].map(([x, z]) => { const d = Math.hypot(x - CX, z - CZ); return [CX + (x - CX) * (d + k) / d, ARCHIVE_ROOF + h, CZ + (z - CZ) * (d + k) / d]; });
  pipe(p, ring(0.34, -0.2), 0.062, { paint: 'pvcTeal', flange: 0, frost: 0.2, seg: 12 });
  pipe(p, ring(0.5, -0.14), 0.034, { paint: 'copper', flange: 0, frost: 0.12, seg: 8 }); pipe(p, ring(0.6, -0.16), 0.02, { paint: 'galv', flange: 0, frost: 0.2, seg: 7 });
  DOME.forEach(([x0, z0], i) => {
    const [x1, z1] = DOME[(i + 1) % DOME.length]!, { m, length } = frame([x0, z0], [x1, z1]), inward = new THREE.Vector3(CX, 0, CZ).applyMatrix4(m.clone().invert()).z > 0 ? -1 : 1;
    for (let s = 0.8, n = Math.max(1, Math.round((length - 1.2) / 1.9)); s < length - 0.4; s += (length - 1.6) / n || 9) p.mergeAt(new Part().add('galv', box(0.05, 0.03, 0.5, 0.005).translate(0, ARCHIVE_ROOF - 0.285, inward * 0.42), { slide: true, frost: 0.25 }).add('stainless', rod(0.007, 0.3, 6).translate(0, ARCHIVE_ROOF - 0.29, inward * 0.64), {}), m.clone().multiply(new THREE.Matrix4().makeTranslation(s, 0, 0)));
  });
  p.merge(cableTray(9.4, { seed: 8, hang: 0.3, width: 0.34, cables: 10, frost: 0.14 }), 38, 26.42, -51.0, -0.165);
  p.place(b, [0, 0, 0]);
}

function floors(b: LevelBuilder) {
  const { z, w } = ARCHIVE_PORTAL, isle = (k: number): Outline => ISLAND.map(([x, zz]) => { const d = Math.hypot(x - CX, zz - CZ); return [CX + (x - CX) * (d + k) / d, CZ + (zz - CZ) * (d + k) / d]; });
  floorPlan(b, {
    name: ARCHIVE_DECK, outline: [...ARCHIVE_PLAN.slice(0, 3), [54, z - w / 2], [55.9, z - w / 2], [55.9, z + w / 2], [54, z + w / 2], ...ARCHIVE_PLAN.slice(3)],
    levels: [ARCHIVE_FLOOR, ...TIERS], base: 'slate', upper: ARCHIVE_FLOOR + 0.8,
    zones: [
      { finish: 'rubber', shape: { poly: isle(1.05) }, why: 'Where people stood all day, sorting' },
      { finish: 'plank', shape: { rect: [50.4, z - 1.5, 56, z + 1.5] }, why: 'Carts come in here' },
      { finish: 'tread', shape: { rect: [53.7, z - w / 2, 56, z + w / 2] }, why: 'The sill' },
      ...BANKS.map(({ plan }) => ({ finish: 'plank' as const, shape: { poly: plan }, why: 'The rack tops are walked, by someone small' })),
      { finish: 'tread', shape: { band: [0, 0.5], of: BANKS[1]!.plan }, why: 'The way along the top' },
    ],
    stencils: [{ at: [49.1, -60], size: [2.2, 0.36], up: [-1, 0], text: 'KEEP DRY' }],
    traffic: [{ path: ARCHIVE_LOOP.map(([x, , zz]): [number, number] => [x, zz]), width: 0.9, weight: 0.9 }, { path: [[33, -62.4], [38.4, -61.2], [40, -66.5], [50, -61]], width: 0.35, weight: 0.8 }],
    // The bay that went left two pale tracks to the door, and the floor under it never saw a mop.
    stain: (x, zz, n) => (zz < -61.2 && zz > -63.9 && x < 34 ? 0.5 * n + 0.25 : 0),
  });
  deck(b, ARCHIVE_DECK, ARCHIVE_PLAN, ARCHIVE_FLOOR, 0.35);
  deck(b, ARCHIVE_DECK, rectangle(54, z - w / 2, 55.9, z + w / 2), ARCHIVE_FLOOR - 0.004, 0.3);
  for (const { plan, top } of BANKS) deck(b, ARCHIVE_DECK, plan, top, 0.06);
}

/** The short way in from the lane: a deep lined reveal with its seal still in it. */
function mouth(b: LevelBuilder) {
  const { z, w, h } = ARCHIVE_PORTAL, y = ARCHIVE_FLOOR, p = new Part(), x0 = 54.14, x1 = 55.9, L = x1 - x0, cx = (x0 + x1) / 2;
  for (const s of [-1, 1]) {
    const q = new Part(), n = 2;
    for (let i = 0; i < n; i++) { panel(q, 'plain', i * L / n, (i + 1) * L / n, y + 0.12, y + 1.3, -0.036, { paint: 'vaultDark', metal: 'aluminium', seed: i + s, frost: 0.2 }); panel(q, 'pressed', i * L / n, (i + 1) * L / n, y + 1.3, y + h - 0.05, -0.036, { paint: 'vaultGreen', metal: 'aluminium', seed: i + s * 2, frost: 0.14 }); }
    q.add('rubber', box(L, 0.12, 0.05, 0.006, { open: ['-z'] }).translate(L / 2, y + 0.06, -0.01), {});
    q.place(b, s < 0 ? new THREE.Matrix4().makeTranslation(x0, 0, z - w / 2) : new THREE.Matrix4().makeRotationY(Math.PI).setPosition(x1, 0, z + w / 2));
    for (const x of [54.32, 55.72]) p.add('rubberGrey', tube([[x, y + 0.02, z + s * (w / 2 - 0.02)], [x, y + h - 0.02, z + s * (w / 2 - 0.02)]], 0.035, 8), { frost: 0.3 });
  }
  p.add('aluminiumDark', box(L, 0.06, w + 0.1, 0.008).translate(cx, y + h + 0.02, z), { slide: true, frost: 0.3 });
  p.add('aluminium', box(0.5, 0.05, w, 0.01).translate(cx, y + h - 0.02, z), { slide: true, frost: 0.35 });
  for (const x of [54.32, 55.72]) p.add('rubberGrey', tube([[x, y + h - 0.03, z - w / 2], [x, y + h - 0.03, z + w / 2]], 0.035, 8), { frost: 0.3 });
  fringe(p, [55.86, y + h - 0.02, z - w / 2 + 0.2], [55.86, y + h - 0.02, z + w / 2 - 0.3], { max: 0.16, seed: 6, cover: 0.45 });
  p.place(b, [0, 0, 0]);
}

export function buildArchiveRoom(b: LevelBuilder) {
  floors(b); shell(b); dome(b); overhead(b); mouth(b);
  // One amber eye by the open drawers. It is the only lamp in the room low enough to light a foot.
  bulkhead({ color: AMBER, strength: 2, wash: [0.8, 0.2], lamp: [3.4, 4.5] }, 0.1).place(b, mount([43.35, ARCHIVE_FLOOR + 0.42, -52.17], [-0.16, 0, -0.98], [-0.98, 0, 0.16]));
}

// The Seed Archive's racks: steel carcasses in bays, thousands of drawers, and the few that somebody left open.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { cards, FAMILY_START } from '../../render/materials/accession';
import type { Outline } from '../shared/blockout';
import { ARCHIVE_FLOOR, ARCHIVE_PLAN, FACES, MISSING_BAY, NEST_END, NEST_FRONT, NEST_TOP, STEP, TIERS } from './archive-layout';
import { barX, box, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { fringe, rime } from '../kit/ice';
import { hash, pick, Part } from '../kit/paint';
import { hexBolt, panel } from '../kit/panels';
import { hose } from '../kit/pipes';
import { runs, WALL_FACE } from '../kit/run';
import { accessionTag, drawerTray, DrawerWall, DRAWER_H, DRAWER_W, FIRST_SEED, type Contents, type Drawer, type Print } from './seed-drawers';

type Point = readonly [number, number];
/** A line to build on: x along it, y world height, z into the room. */
export function frame(from: Point, to: Point, out = 0): { m: THREE.Matrix4; length: number } {
  const dx = to[0] - from[0], dz = to[1] - from[1], length = Math.hypot(dx, dz), ux = dx / length, uz = dz / length;
  return { m: new THREE.Matrix4().makeRotationY(-Math.atan2(uz, ux)).setPosition(from[0] - uz * out, 0, from[1] + ux * out), length };
}
const shift = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

interface OpenDrawer { col: number; row: number; out: number; contents: Contents; first?: boolean }
interface Face {
  y0: number; y1: number;
  /** Families shelved along it, by index in FAMILIES. */
  families: number[];
  /** Bay numbers painted over it, starting here. */
  bay?: number;
  plinth?: boolean; cap?: boolean;
  open?: OpenDrawer[];
  /** A stretch to leave bare, metres along. */
  skip?: [number, number];
  seed: number; frost?: number;
}
const POST = 0.07, PLINTH = 0.26, HEAD = 0.13;

/** The racks are painted lighter than the room's other green, so that their grid still reads at the back wall. */
const LIFT = 1.8;
class Racks {
  readonly drawers: Drawer[] = []; readonly prints: Print[] = [];
  constructor(private b: LevelBuilder) {}

  face(m: THREE.Matrix4, length: number, f: Face) {
    const p = new Part(), H = f.y1 - f.y0, frost = f.frost ?? 0.1, lo = f.y0 + (f.plinth === false ? 0.03 : PLINTH), hi = f.y1 - (f.cap === false ? 0.03 : HEAD);
    // Bays of five columns between posts. The pitch gives a few millimetres to fit the wall it stands on.
    const bays = Math.max(1, Math.round(length / (DRAWER_W * 5 + POST))), wide = length / bays, cols = Math.max(1, Math.round((wide - POST) / DRAWER_W)), pitch = (wide - POST) / cols;
    const rows = Math.max(1, Math.round((hi - lo) / DRAWER_H)), step = (hi - lo) / rows, scale = new THREE.Vector3(pitch / DRAWER_W, step / DRAWER_H, 1);
    p.add('black', box(length, H, 0.02, 0.001, { open: ['-z'] }).translate(length / 2, f.y0 + H / 2, -0.014), { shade: 0.7 });
    const total = bays * cols * rows, first = f.open?.find((o) => o.first), base = first ? FIRST_SEED.number - (first.col * rows + rows - 1 - first.row) : 400000 + Math.floor(f.seed * 9100);
    let index = -1;
    for (let bay = 0; bay < bays; bay++) for (let c = 0; c < cols; c++) for (let r = rows - 1; r >= 0; r--) {
      index++;
      const col = bay * cols + c, x = bay * wide + POST / 2 + (c + 0.5) * pitch, y = lo + (r + 0.5) * step, s = f.seed * 77 + col * 1.37 + r * 0.173;
      if (f.skip && x > f.skip[0] && x < f.skip[1] && y < TIERS[0] + 0.05) continue;
      const open = f.open?.find((o) => o.col === col && o.row === r);
      // One in forty-five was never quite pushed home.
      const ajar = open?.out ?? (hash(s, 1) < 0.022 ? pick(0.012, 0.075, s, 2) : pick(-0.0012, 0.0012, s, 2));
      const t = Math.min(0.999, Math.max(0, index / total + pick(-0.004, 0.004, s, 8))) * f.families.length, k = f.families[Math.floor(t)]!, from = FAMILY_START[k]!, n = FAMILY_START[k + 1]! - from;
      const hands = Math.exp(-((y - ARCHIVE_FLOOR - 1.35) ** 2) / 0.5), damp = Math.max(0, 1 - (y - ARCHIVE_FLOOR) / 0.8);
      const at = m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, ajar), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, pick(-0.004, 0.004, s, 3))), scale));
      const card = open?.first ? FIRST_SEED : { number: base + index, species: from + Math.floor((t % 1) * n), note: hash(s, 5) < 0.4 ? Math.floor(hash(s, 6) * 31) : -1, age: pick(0.1, 1, s, 7) };
      this.drawers.push({ at, card, lot: [LIFT * (hash(s, 20) < 0.035 ? pick(1.3, 1.6, s, 21) : pick(0.7, 1.16, s, 9)) * (hash(bay, f.seed) * 0.12 + 0.94), pick(0.75, 1.3, s, 10) + hands * 0.35, frost * (0.25 + damp * 0.9) * pick(0.2, 1.4, s, 11), hash(s, 12)] });
      if (ajar > 0.006) p.add('black', box(pitch - 0.03, step - 0.03, 0.002, 0.0005, { open: ['-z'] }).translate(x, y, 0.0005), { shade: 0.5 });
      const pull = (dx: number) => at.clone().multiply(shift(dx, -0.04, 0.066));
      if (open) {
        const print = (q: THREE.Matrix4, i: number) => {
          this.prints.push({ at: at.clone().multiply(q).multiply(new THREE.Matrix4().makeScale(0.092, 0.04, 1)), card: { ...card, note: hash(s, i) < 0.3 ? Math.floor(hash(s, i, 2) * 31) : -1, age: pick(0, 0.5, s, i) } });
        };
        drawerTray(open.out, open.contents, s, { gap: open.first ? 3 : undefined, print }).place(this.b, at);
        if (open.first) accessionTag(this.b, pull(-0.04), FIRST_SEED, { print: this.prints, tilt: 0.07 });
      } else if (hash(s, 14) < 0.022 && y < ARCHIVE_FLOOR + 2.2) {
        accessionTag(this.b, pull(pick(-0.04, 0.04, s, 15)), { ...card, note: Math.floor(hash(s, 16) * 31), age: pick(0.3, 1, s, 17) }, { print: this.prints, string: pick(0.03, 0.06, s, 18) });
      }
    }
    // Carcass: bolted posts, a vented plinth to stand on, and the head the bay numbers are painted on.
    const coat = { slide: true as const, frost, shade: LIFT };
    for (let i = 0; i <= bays; i++) {
      const x = Math.min(length - POST / 2, Math.max(POST / 2, i * wide));
      p.add('aluminiumDark', box(POST - 0.008, H - 0.01, 0.045, 0.006, { open: ['-z', '-y'] }).translate(x, f.y0 + H / 2, 0.0185), coat);
      for (let y = f.y0 + 0.12; y < Math.min(f.y1 - 0.06, ARCHIVE_FLOOR + 3.4); y += 0.3) p.add('stainless', hexBolt(0.008).translate(x, y, 0.041), { frost });
    }
    // It could be picked up and carried: feet bolted down through domed nuts, lifting eyes along the top.
    if (f.plinth !== false) for (let i = 0; i <= bays; i++) {
      const x = Math.min(length - 0.08, Math.max(0.08, i * wide)), y = f.y0;
      if (f.skip && x > f.skip[0] - 0.1 && x < f.skip[1] + 0.1) continue;
      p.add('vaultGreen', box(0.15, 0.012, 0.11, 0.004, { open: ['-y'] }).translate(x, y + 0.006, 0.085), coat);
      for (const s of [-1, 1]) p.add('vaultGreen', plate([[0, 0], [0.085, 0], [0.085, 0.018], [0.018, 0.12], [0, 0.12]], 0.008, { c: 0.002, back: true }).rotateY(-Math.PI / 2).translate(x + s * 0.066 + 0.004, y + 0.012, 0.042), coat);
      p.add('stainless', turn([[0.03, 0.012], [0.03, 0.016], [0.019, 0.016], [0.019, 0.032], [0.011, 0.044], [0, 0.051]], 6).translate(x, y, 0.094), {});
    }
    if (f.cap !== false && f.plinth !== false) for (let i = 1; i < bays; i += 2) {
      const lug: V2[] = [[-0.05, 0], [0.05, 0], [0.05, 0.02], [0.03, 0.068], [0.014, 0.084], [-0.014, 0.084], [-0.03, 0.068], [-0.05, 0.02]], eye = Array.from({ length: 8 }, (_, k): V2 => [Math.cos(k * Math.PI / 4) * 0.02, 0.052 + Math.sin(k * Math.PI / 4) * 0.02]);
      p.add('vaultGreen', plate(lug, 0.014, { holes: [eye], c: 0.003, back: true }).translate(i * wide, f.y1 + 0.008, 0.012), { ...coat, frost: 0.35 });
    }
    if (f.plinth !== false) for (let i = 0; i < bays; i++) {
      const x0 = i * wide + POST / 2, x1 = (i + 1) * wide - POST / 2, y = f.y0;
      if (f.skip && x1 > f.skip[0] && x0 < f.skip[1]) continue;
      p.add('rubber', box(x1 - x0, 0.06, 0.03, 0.004, { open: ['-z', '-y'] }).translate((x0 + x1) / 2, y + 0.03, 0.006), coat);
      p.add('vaultDark', box(x1 - x0, PLINTH - 0.075, 0.03, 0.005, { open: ['-z'], border: 0.35 }).translate((x0 + x1) / 2, y + 0.06 + (PLINTH - 0.075) / 2, 0.004), coat);
      if (y < ARCHIVE_FLOOR + 0.1) panel(p, hash(f.seed, i, 40) < 0.65 ? 'vent' : 'perf', x0 + 0.34, x1 - 0.34, y + 0.075, y + PLINTH - 0.03, -0.006, { paint: 'aluminiumDark', seed: hash(f.seed, i), frost });
    }
    if (f.cap !== false) {
      p.add('vaultGreen', box(length, HEAD - 0.045, 0.04, 0.005, { open: ['-z', '+x', '-x'], border: 0.2 }).translate(length / 2, f.y1 - 0.045 - (HEAD - 0.045) / 2, 0.012), coat);
      // The top edge: a folded angle, white with rime where the dry air lets go of its last water.
      p.add('aluminium', barX([[-0.05, 0.004], [-0.05, -0.002], [0.034, -0.002], [0.034, -0.046], [0.05, -0.046], [0.05, 0.004], [0.044, 0.01], [-0.05, 0.01]], length, { bevel: 0.004 }).translate(0, f.y1, 0), { slide: true, frost: 0.42 });
      rime(p, [0.03, f.y1 + 0.006, 0.036], [length - 0.03, f.y1 + 0.006, 0.036], { r: 0.034, seed: f.seed * 3, cover: 0.82, needles: 9 });
      fringe(p, [0.1, f.y1 - 0.044, 0.044], [length - 0.1, f.y1 - 0.044, 0.044], { max: 0.13, seed: f.seed, cover: 0.3, density: 7 });
      if (f.bay !== undefined) for (let i = 0; i < bays; i += 2) p.decal({ kind: 'stencil', text: `BAY ${String(f.bay + i).padStart(2, '0')}`, size: 0.062, color: 0xcfcbb4, worn: 0.2 }, i * wide + 0.24, f.y1 - 0.088, 0.032);
    }
    p.place(this.b, m);
  }
  finish() {
    const wall = new DrawerWall(this.drawers), at: [number, number, number] = [ARCHIVE_PLAN[0][0] + 7, ARCHIVE_FLOOR + 1, ARCHIVE_PLAN[0][1] + 12];
    this.b.live(wall.mesh, at, wall.update);
    this.b.live(cards(this.prints, 'packets and tags'), at);
  }
}

/** A cabinet's blank end or back: welded skin, service covers, corner posts, and the dry-air hose that feeds it. */
function side(b: LevelBuilder, m: THREE.Matrix4, length: number, y0: number, y1: number, seed: number, air = true) {
  const p = new Part(), cols = Math.max(1, Math.round(length / 0.9)), w = length / cols, rows = Math.max(1, Math.round((y1 - y0) / 1.25)), h = (y1 - y0) / rows;
  p.add('black', box(length, y1 - y0, 0.02, 0.001, { open: ['-z'] }).translate(length / 2, (y0 + y1) / 2, -0.014), {});
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) panel(p, (['plain', 'pressed', 'plain', 'hatch'] as const)[Math.floor(hash(seed, i, j) * 4)]!, i * w, (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, -0.008, { paint: 'vaultGreen', metal: 'aluminiumDark', seed: hash(seed, i, j, 2), frost: 0.1 });
  for (const x of [0.03, length - 0.03]) {
    p.add('aluminiumDark', box(0.075, y1 - y0, 0.05, 0.008, { open: ['-z'] }).translate(x, (y0 + y1) / 2, 0.02), { slide: true, frost: 0.15 });
    for (let y = y0 + 0.15; y < y1; y += 0.42) p.add('stainless', hexBolt(0.011).translate(x, y, 0.045), {});
  }
  if (air) {
    const x = length * 0.82, top = y1 - 0.24, foot = y0 + 0.3;
    p.add('rubber', tube([[x, foot, 0.03], [x, foot, 0.075], [x, foot + 0.05, 0.09], [x, top - 0.05, 0.09], [x, top, 0.075], [x, top, 0.03]], 0.026, 10, { swap: true }), { slide: true });
    for (let y = foot + 0.12; y < top; y += 0.55) {
      p.add('stainless', rod(0.031, 0.03, 12).translate(x, y, 0.09), {});
      p.add('stainless', box(0.1, 0.03, 0.02, 0.004).translate(x, y + 0.015, 0.045), {});
    }
  }
  p.add('aluminium', box(length + 0.06, 0.05, 0.05, 0.006, { open: ['-z'] }).translate(length / 2, y1 - 0.02, 0.02), { slide: true, frost: 0.4 });
  rime(p, [0, y1 + 0.004, 0.03], [length, y1 + 0.004, 0.03], { r: 0.032, seed, needles: 9 });
  p.place(b, m);
}

/** The run of deep drawers left out from the south racks. They take a person's weight: the lids are the treads. */
function deepDrawers(b: LevelBuilder, prints: Print[]) {
  const { m, length } = frame(FACES.south.from, FACES.south.to), x0 = length * STEP.from, L = length * (STEP.to - STEP.from), n = 4, w = L / n, D = STEP.reach, y = ARCHIVE_FLOOR, top = TIERS[0]!;
  const p = new Part(), H = (top - y - 0.1) / 2, coat = { slide: true as const, frost: 0.12 };
  p.add('steelDark', box(L - 0.06, 0.1, D - 0.1, 0.01).translate(x0 + L / 2, y + 0.05, D / 2 - 0.05), coat);
  for (let i = 0; i < n; i++) for (const j of [0, 1]) {
    const cx = x0 + (i + 0.5) * w, lo = y + 0.1 + j * H, cy = lo + H / 2, s = i * 2 + j, lot = { ...coat, shade: pick(0.86, 1.12, s, 4) };
    // Tray: folded sides on heavy runners.
    for (const k of [-1, 1]) {
      p.add('vaultGreen', box(0.012, H - 0.03, D - 0.05, 0.003, { open: ['-z'] }).translate(cx + k * (w / 2 - 0.008), cy, D / 2 - 0.02), { ...lot, frost: 0.18 });
      p.add('galv', box(0.022, 0.07, D - 0.09, 0.004, { open: ['-z'] }).translate(cx + k * (w / 2 - 0.002), cy - 0.06, D / 2 - 0.02), coat);
      for (let z = 0.16; z < D - 0.2; z += 0.17) p.add('black', box(0.002, 0.016, 0.07, 0.0005).translate(cx + k * (w / 2 + 0.0095), cy - 0.06, z), {});
    }
    // Front, seal, pulls and card.
    p.add('rubber', box(w - 0.012, H - 0.014, 0.03, 0.01).translate(cx, cy, D - 0.042), {});
    p.add('vaultGreen', box(w - 0.024, H - 0.028, 0.03, 0.009, { open: ['-z'], border: 0.25 }).translate(cx, cy, D - 0.016), lot);
    for (const k of [-1, 1]) {
      const hx = cx + k * 0.2, hy = cy - 0.1;
      p.add('stainless', tube([[hx - 0.075, hy, D], [hx - 0.075, hy - 0.005, D + 0.03], [hx - 0.06, hy - 0.005, D + 0.045], [hx + 0.06, hy - 0.005, D + 0.045], [hx + 0.075, hy - 0.005, D + 0.03], [hx + 0.075, hy, D]], 0.0095, 8), {});
      for (const q of [-1, 1]) {
        p.add('stainless', box(0.034, 0.05, 0.006, 0.002, { open: ['-z'] }).translate(hx + q * 0.075, hy, D + 0.002), {});
        p.add('stainless', hexBolt(0.009).translate(cx + k * (w / 2 - 0.05), cy + q * (H / 2 - 0.05), D - 0.001), {});
      }
    }
    p.add('aluminium', box(0.246, 0.116, 0.005, 0.0015, { open: ['-z'] }).translate(cx, cy + 0.11, D + 0.0015), {});
    prints.push({ at: m.clone().multiply(new THREE.Matrix4().makeScale(0.226, 0.09, 1).setPosition(cx, cy + 0.11, D + 0.005)), card: { number: 431200 + i * 6 + j, species: FAMILY_START[3]! + (s % 4), note: [27, 28, 3, 11, 24, 8, 1, 29][s]!, age: 0.55 } });
  }
  // Lids: a pressed frame round a ribbed tread plate, held by toggle clips.
  for (let i = 0; i < n; i++) {
    const cx = x0 + (i + 0.5) * w;
    p.add('aluminium', box(w - 0.014, 0.035, D - 0.02, 0.008).translate(cx, top - 0.0205, D / 2 - 0.005), { slide: true, frost: 0.3 });
    p.add('rubberGrey', box(w - 0.13, 0.007, D - 0.17, 0.002, { open: ['-y'] }).translate(cx, top - 0.0005, D / 2), { slide: true, frost: 0.12 });
    for (let z = 0.18; z < D - 0.12; z += 0.075) p.add('rubber', box(w - 0.2, 0.004, 0.022, 0.0015, { open: ['-y'] }).translate(cx, top + 0.004, z), {});
    for (const k of [-0.28, 0.28]) {
      p.add('stainless', box(0.045, 0.07, 0.014, 0.003).translate(cx + k * w, top - 0.055, D + 0.006), {});
      p.add('stainless', rod(0.006, 0.05, 6).rotateZ(Math.PI / 2).translate(cx + k * w + 0.025, top - 0.036, D + 0.017), {});
    }
  }
  rime(p, [x0 + 0.02, top - 0.004, D - 0.01], [x0 + L - 0.02, top - 0.004, D - 0.01], { r: 0.022, seed: 4, cover: 0.7, needles: 8 });
  p.place(b, m);
}

/** Where a bay stood until somebody unbolted it, drawers and all, and took it away with care. */
function missingBay(b: LevelBuilder) {
  const { m, length } = frame(MISSING_BAY[0]!, MISSING_BAY[1]!, WALL_FACE), p = new Part(), y = ARCHIVE_FLOOR;
  // Its bolts are back in their holes, its air hose is capped and tied up.
  for (const x of [0.5, 1.6, 2.7]) for (const z of [0.6, 1.9]) {
    p.add('steelDark', box(0.17, 0.008, 0.17, 0.003, { open: ['-y'] }).translate(x, y + 0.004, z), { frost: 0.05 });
    p.add('stainless', hexBolt(0.02).rotateX(-Math.PI / 2).translate(x, y + 0.008, z), {});
  }
  hose(p, [1.15, y + 3.1, 0.12], [1.62, y + 2.55, 0.16], 0.026, { sag: 0.62, out: [0.12, 0, 0.05] });
  p.add('stainless', rod(0.034, 0.05, 12).translate(1.62, y + 2.5, 0.16), {}); p.add('red', rod(0.03, 0.012, 12).translate(1.62, y + 2.488, 0.16), {});
  p.decal({ kind: 'stencil', text: 'BAY 17', size: 0.24, color: 0xcfcbb4, worn: 0.25 }, length * 0.5, y + 1.86, 0.1);
  p.place(b, m);
}

/** The backs of the nook's front and end, in the same steel. */
function nookBacks(b: LevelBuilder) {
  const back = (plan: Outline, i: number, j: number, seed: number) => { const { m, length } = frame(plan[i]!, plan[j]!); side(b, m, length, TIERS[2]!, NEST_TOP, seed, false); };
  back(NEST_FRONT, 2, 3, 5); back(NEST_FRONT, 3, 0, 6);
  back(NEST_END, 3, 0, 7); // toward the nook
  back(NEST_END, 1, 2, 8); // toward the door
  back(NEST_END, 0, 1, 9);
  for (const plan of [NEST_FRONT, NEST_END]) {
    const { m, length } = frame(plan[0]!, plan[1]!), deep = Math.hypot(plan[2]![0] - plan[1]![0], plan[2]![1] - plan[1]![1]);
    const p = new Part(); p.add('aluminium', box(length + 0.1, 0.03, deep + 0.1, 0.008).translate(length / 2, NEST_TOP + 0.012, -deep / 2), { slide: true, frost: 0.4 }); p.place(b, m);
  }
}

export function buildRacks(b: LevelBuilder) {
  const racks = new Racks(b), F = FACES, y = ARCHIVE_FLOOR, on = (k: keyof typeof F) => frame(F[k].from, F[k].to);
  const south = on('south'), west = on('west'), gs = on('gapSouth'), gn = on('gapNorth'), nw = on('northWest'), north = on('north');
  racks.face(south.m, south.length, { y0: y, y1: F.south.top, families: [3, 4], bay: 1, seed: 1, skip: [south.length * STEP.from, south.length * STEP.to], open: [{ col: 1, row: 4, out: 0.24, contents: 'packets' }, { col: 5, row: 5, out: 0.17, contents: 'envelopes' }] });
  racks.face(west.m, west.length, { y0: y, y1: F.west.top, families: [4, 5, 7], bay: 7, seed: 2, open: [{ col: 6, row: 4, out: 0.21, contents: 'packets' }, { col: 15, row: 3, out: 0.12, contents: 'vials' }] });
  racks.face(gs.m, gs.length, { y0: y, y1: F.gapSouth.top, families: [7], seed: 3 });
  racks.face(gn.m, gn.length, { y0: y, y1: F.gapNorth.top, families: [6], seed: 4 });
  racks.face(nw.m, nw.length, { y0: y, y1: F.northWest.top, families: [1, 6, 2], bay: 18, seed: 5, open: [{ col: 5, row: 4, out: 0.2, contents: 'envelopes', first: true }, { col: 16, row: 3, out: 0.16, contents: 'packets' }] });
  racks.face(north.m, north.length, { y0: y, y1: F.north.top, families: [0, 1], bay: 23, seed: 6, open: [{ col: 24, row: 3, out: 0.23, contents: 'packets' }, { col: 17, row: 4, out: 0.19, contents: 'packets' }, { col: 21, row: 5, out: 0.1, contents: 'vials' }, { col: 7, row: 5, out: 0.14, contents: 'envelopes' }] });
  // The nook's front carries the rows on up.
  const nest = frame(NEST_FRONT[0]!, NEST_FRONT[1]!);
  racks.face(nest.m, nest.length, { y0: TIERS[2]!, y1: NEST_TOP, families: [0], seed: 7, plinth: false, cap: false });
  // Behind the racks the walls are drawers too, up to the cornice.
  for (const run of runs(ARCHIVE_PLAN, { skip: [1, 2, 3] })) {
    const y0 = (run.edge === 4 ? TIERS[1]! : TIERS[2]!) + 0.02;
    racks.face(run.matrix, run.length, { y0, y1: ARCHIVE_FLOOR + 6.42, families: ({ 0: [0, 1], 4: [3, 4], 5: [5, 7], 6: [6, 2] } as Record<number, number[]>)[run.edge]!, seed: 10 + run.edge, frost: 0.16, cap: false });
  }
  const step = on('step'), es = on('endSouth'), en = on('endNorth');
  side(b, step.m, step.length, TIERS[1]!, TIERS[2]!, 1, false);
  side(b, es.m, es.length, y, F.endSouth.top, 2); side(b, en.m, en.length, y, F.endNorth.top, 3);
  deepDrawers(b, racks.prints);
  missingBay(b);
  nookBacks(b);
  racks.finish();
  return racks.drawers.length;
}

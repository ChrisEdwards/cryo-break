// The Spire shaft where the car stopped, and the service passage out of it. Black riveted plate, bright guide rails, the
// counterweight hanging in its recess, and the Hydroponics landing sealed behind five hundred kilos of ice: the first minute
// of the level. Draws only: spire-shaft.ts (shared with Level 1) and build.ts keep the colliders.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { SERVICE_RECESS, SERVICE_SILL, SPIRE } from '../shared/spire-shaft';
import { conduit, ladder } from './kit/access';
import { bulkhead, COLD, JADE, lowLamp } from './kit/fixtures';
import { fringe, glaze, puddle, rime, skirt } from './kit/ice';
import { controlBox, fanUnit } from './kit/machines';
import { hash, Part, pick, type Paint } from './kit/paint';
import { hexBolt, panel } from './kit/panels';
import { pipe, support, valve } from './kit/pipes';
import { barX, box, plate, rod, tube, turn, type V2 } from './kit/shape';
import { PLANT_WALL, walls } from './kit/walls';
import { CAR_ROOF, LOBBY_ENTRY_W, LOBBY_ENTRY_X, LOBBY_ENTRY_Z, SERVICE_CENTRE_Z, SERVICE_DOOR_X, SHAFT_RUNG_Z } from './layout';
import { portal, sheetRoof } from './opening-parts';

const { landing: SILL, south: SOUTH, top: TOP } = SPIRE, NORTH = -108, HOLD = 0xff5a34;
/** Nothing lights the shaft far below the car. */
const LOW = 7.4;
/** Paler than the kit's amber: steel under that turns to wood. */
const WARM = 0xffc893;

export function dressShaft(b: LevelBuilder) {
  const p = new Part();
  plating(p);
  rails(p);
  counterweight(p);
  cables(p);
  landing(p);
  head(p);
  p.place(b, [0, 0, 0]);
  recess(b);
}

/** Riveted plate in courses. Each wall is a part facing +z whose foot is at y = 0 in the world. */
function plating(p: Part) {
  const lots: Paint[] = ['steelDark', 'charcoal', 'steelDark', 'tankDark', 'charcoal'];
  const wall = (id: number, length: number, m: THREE.Matrix4, holes: [number, number, number, number][] = [], lo = LOW) => {
    const q = new Part(), course = 1.75, cols = Math.max(1, Math.round(length / 1.5)), w = length / cols;
    /** A course's plate less whatever hole crosses it, as plates of its own. */
    const cut = (x0: number, x1: number, y0: number, y1: number) => holes.reduce<[number, number, number, number][]>((list, [a, z, lo, hi]) => list.flatMap(([p0, p1, q0, q1]): [number, number, number, number][] => a >= p1 || z <= p0 || lo >= q1 || hi <= q0 ? [[p0, p1, q0, q1]] : ([
      [p0, Math.max(p0, a), q0, q1], [Math.min(p1, z), p1, q0, q1], [Math.max(p0, a), Math.min(p1, z), q0, Math.max(q0, lo)], [Math.max(p0, a), Math.min(p1, z), Math.min(q1, hi), q1],
    ] as [number, number, number, number][]).filter(([u0, u1, v0, v1]) => u1 - u0 > 0.06 && v1 - v0 > 0.06)), [[x0, x1, y0, y1]]);
    for (let y = lo, r = 0; y < TOP - 0.1; y += course, r++) for (let c = 0; c < cols; c++) for (const [x0, x1, y0, y1] of cut(c * w, (c + 1) * w, y, Math.min(TOP, y + course))) {
      const h = hash(id, r, c), near = y > 10.4 && y < 20.6, W = x1 - x0;
      q.add('black', box(W, y1 - y0, 0.01, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate((x0 + x1) / 2, (y0 + y1) / 2, 0.002), {});
      // Frost climbs out of the landing: thickest between its sill and a storey above.
      const frost = Math.max(0.05, 0.4 - Math.abs(y + 0.9 - 16.6) * 0.08) * pick(0.35, 1.3, h);
      q.add(lots[Math.floor(h * lots.length)]!, plate([[x0 + 0.008, y0 + 0.008], [x1 - 0.008, y0 + 0.008], [x1 - 0.008, y1 - 0.008], [x0 + 0.008, y1 - 0.008]], 0.03, { c: 0.008 }).translate(0, 0, 0.035), { slide: [h * 7, h * 11], shade: pick(0.72, 1.12, id, c, r), frost });
      if (!near) continue;
      const n = Math.max(1, Math.round(W / 0.25));
      for (let k = 0; k < n; k++) for (const e of [y0 + 0.07, y1 - 0.07]) q.add('steel', turn([[0.02, 0], [0.018, 0.009], [0, 0.014]], 6, { soft: true }).rotateX(Math.PI / 2).translate(x0 + (k + 0.5) * W / n, e, 0.035), { frost });
      if (W < w - 0.1 || y1 - y0 < course - 0.1) continue;
      if (h > 0.8) panel(q, 'hatch', x0 + 0.3, x1 - 0.3, y + 0.35, y1 - 0.45, 0.036, { paint: 'steelDark', metal: 'steel', frost, seed: h });
      if (h < 0.22) q.decal({ kind: 'drip', w: w * 0.8, h: 1.6, seed: Math.floor(h * 100), strength: 0.6 }, (x0 + x1) / 2, y + course / 2, 0.036);
    }
    // Ring beams at the pour lines, iced along the top, dripping below.
    for (let y = SPIRE.y0 + 3.5; y < TOP; y += 3.5) {
      if (y < lo) continue;
      const gaps = holes.filter(([, , a, z]) => y > a - 0.1 && y < z + 0.1).sort((a, c) => a[0] - c[0]), spansOf: [number, number][] = []; let x = 0;
      for (const [a, z] of gaps) { if (a - x > 0.1) spansOf.push([x, a]); x = z; } if (length - x > 0.1) spansOf.push([x, length]);
      for (const [a, z] of spansOf) {
        q.add('galvDark', barX([[0, -0.11], [0.12, -0.11], [0.12, -0.085], [0.05, -0.07], [0.05, 0.07], [0.12, 0.085], [0.12, 0.11], [0, 0.11]], z - a, { bevel: 0.004 }).translate(a, y, 0.035), { slide: true, frost: 0.34 });
        if (y > 9 && z - a > 0.5) { rime(q, [a + 0.05, y + 0.115, 0.1], [z - 0.05, y + 0.115, 0.1], { r: 0.035, seed: id * 7 + y, cover: 0.8 }); fringe(q, [a + 0.05, y - 0.11, 0.13], [z - 0.05, y - 0.11, 0.13], { max: 0.4, seed: id * 5 + y, cover: 0.45 }); }
      }
    }
    p.mergeAt(q, m);
  };
  const face = (yaw: number, x: number, z: number) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  wall(1, 6, face(Math.PI / 2, -3, SOUTH));
  wall(2, 6, face(-Math.PI / 2, 3, NORTH), [[SERVICE_RECESS[0] - NORTH, SERVICE_RECESS[1] - NORTH, SERVICE_SILL - 0.24, TOP]]);
  wall(3, 6, face(Math.PI, 3, SOUTH), [[1.2, 4.8, SILL - 1.05, SILL + 3.9]]);
  wall(4, 1.6, face(0, -3, NORTH)); wall(5, 1.6, face(0, 1.4, NORTH));
  wall(6, 2.8, face(0, -1.4, -108.9)); wall(7, 0.9, face(Math.PI / 2, -1.4, NORTH)); wall(8, 0.9, face(-Math.PI / 2, 1.4, -108.9));
}

/** Two guide rails for the car, two for the counterweight: planed bright where the shoes ran, on bolted brackets. */
function rails(p: Part) {
  const lo = SPIRE.y0, long = TOP - lo;
  const track = (x: number, z: number, yaw: number, size: number) => {
    const q = new Part();
    q.add('steel', box(0.2 * size, long, 0.03, 0.004, { open: ['+y', '-y'] }).translate(0, lo + long / 2, 0.075), { slide: true, frost: 0.14 });
    q.add('stainless', box(0.04 * size, long, 0.14, 0.005, { open: ['+y', '-y'] }).translate(0, lo + long / 2, 0.15), { slide: true, frost: 0.03, shade: 1.2 });
    for (let y = LOW + 0.7; y < TOP - 0.4; y += 1.5) {
      q.add('castDark', plate([[-0.3, -0.12], [0.3, -0.12], [0.3, 0.12], [-0.3, 0.12]].map(([a, c]): V2 => [a! * size, c!]), 0.03, { c: 0.008 }).translate(0, y, 0.066), { slide: true, frost: 0.25 });
      for (const s of [-1, 1]) { q.add('castDark', box(0.05, 0.16, 0.09, 0.008).translate(s * 0.13 * size, y, 0.1), { frost: 0.2 }); for (const e of [-0.07, 0.07]) q.add('stainless', hexBolt(0.019).translate(s * 0.225 * size, y + e, 0.066), { frost: 0.2 }); }
      if (size === 1) rime(q, [-0.3, y + 0.125, 0.06], [0.3, y + 0.125, 0.06], { r: 0.022, seed: y + x });
    }
    p.merge(q, x, 0, z, yaw);
  };
  track(-3, -105, Math.PI / 2, 1); track(3, -105, -Math.PI / 2, 1);
  track(-1.15, -108.87, 0, 0.8); track(1.15, -108.87, 0, 0.8);
}

/** Where it stopped when the car did: a frame of cast blocks as tall as you are, on four ropes. */
function counterweight(p: Part) {
  const q = new Part(), H = 2.6, W = 1.86, frost = 0.34;
  for (const s of [-1, 1]) {
    q.add('galvDark', box(0.12, H, 0.24, 0.01).translate(s * (W / 2), H / 2, 0), { slide: true, frost });
    for (const y of [0.16, H - 0.16]) { q.add('castDark', box(0.2, 0.2, 0.3, 0.014).translate(s * (W / 2 + 0.06), y, 0), { frost }); q.add('amber', box(0.05, 0.08, 0.31, 0.006).translate(s * (W / 2 + 0.06), y, 0), { frost: 0.1 }); }
  }
  for (const y of [0.06, H - 0.06]) q.add('galvDark', box(W, 0.14, 0.28, 0.012).translate(0, y, 0), { slide: true, frost });
  for (let k = 0; k < 9; k++) {
    const y = 0.26 + k * 0.225;
    q.add(k % 3 ? 'castGrey' : 'castDark', box(W - 0.16, 0.21, 0.32, 0.018).translate(0, y, pick(-0.012, 0.012, k)), { slide: true, frost: 0.3 + k * 0.03, shade: pick(0.75, 1.05, k, 3) });
    for (const s of [-1, 1]) q.add('black', box(0.2, 0.07, 0.01, 0.002, { open: ['-z'] }).translate(s * 0.52, y, 0.168), {});
  }
  q.decal({ kind: 'stencil', text: '4 200 KG', size: 0.2, worn: 0.35 }, 0, 1.4, 0.176); q.decal({ kind: 'hazard', w: 1.6, h: 0.11 }, 0, 0.06, 0.142);
  rime(q, [-W / 2, H + 0.01, 0.06], [W / 2, H + 0.01, 0.06], { r: 0.055, seed: 3 }); fringe(q, [-W / 2, 0, 0.1], [W / 2, 0, 0.1], { max: 0.75, seed: 8, cover: 0.7 });
  const top = TOP - 1.1 - 17.6;
  for (const x of [-0.27, -0.09, 0.09, 0.27]) {
    q.add('steel', rod(0.013, top - H, 7).translate(x, H, 0), { frost: 0.12 });
    q.add('castDark', turn([[0.03, 0], [0.03, 0.12], [0.018, 0.2], [0, 0.2]], 8).translate(x, H, 0), { frost: 0.2 });
  }
  for (const y of [H + 0.7, H + 1.9]) q.add('galvDark', box(0.72, 0.07, 0.05, 0.008).translate(0, y, 0.02), { frost: 0.3 });
  p.merge(q, 0, 17.6, -108.52);
}

/** The travelling cables' riser on the west wall, and the wet service beside the landing. */
function cables(p: Part) {
  const lo = LOW, bundle: [Paint, number, number][] = [['rubber', 0.03, 0], ['red', 0.026, 0.066], ['castTeal', 0.026, 0.124], ['rubber', 0.02, 0.176], ['red', 0.016, 0.216], ['jacketGrey', 0.034, 0.274]];
  for (const [paint, r, at] of bundle) {
    const pts = Array.from({ length: 17 }, (_, i): V3 => [-2.86 + 0.014 * Math.sin(i * 2.3 + at * 40), lo + (TOP - lo) * i / 16, -103.95 + at + 0.012 * Math.sin(i * 1.7 + at * 60)]);
    p.add(paint, tube(pts, r, 7), { slide: true, frost: 0.16 });
  }
  for (let y = lo + 0.5; y < TOP - 0.4; y += 1.05) {
    p.add('galv', box(0.05, 0.06, 0.42, 0.008).translate(-2.81, y, -103.81), { slide: true, frost: 0.35 });
    for (const z of [-104.0, -103.62]) p.add('stainless', hexBolt(0.014).rotateY(Math.PI / 2).translate(-2.785, y, z), { frost: 0.2 });
    if (y > 11 && Math.floor(y) % 2) fringe(p, [-2.8, y - 0.03, -104.0], [-2.8, y - 0.03, -103.62], { max: 0.3, seed: y, density: 10 });
  }
  p.merge(controlBox(0.44, 0.6, 0.22, { paint: 'teal', lamp: 0xff8a4a, glands: 3, frost: 0.3, text: 'CAR 1' }), -2.95, 16.4, -106.7, Math.PI / 2);
  // Wet service: two iced mains rising past the landing in the south-west corner.
  const main = pipe(p, [[-2.68, lo, -102.36], [-2.68, 20.3, -102.36]], 0.12, { paint: 'pvcWhite', joint: 'castTeal', frost: 0.45, ice: 0.2, seg: 14, flange: 2.6 });
  pipe(p, [[-2.36, lo, -102.3], [-2.36, 20.3, -102.3]], 0.07, { paint: 'pvcTeal', joint: 'castGrey', band: 'white', frost: 0.4, seg: 10, flange: 3.1 });
  for (const s of [3.4, 6.2, 9.0, 11.6]) support(p, main.station(s), 0.12, { kind: 'wall', reach: 0.3, toward: [0, 0, 1], frost: 0.4 });
  valve(p, main.station(9.9), 0.12, { up: [0, 0, -1], size: 0.18, frost: 0.4, tag: 'FROZEN' });
  p.add('steelDark', box(0.86, 0.7, 0.44, 0.03).translate(-2.54, 20.5, -102.3), { slide: true, frost: 0.5 }); rime(p, [-2.95, 20.86, -102.4], [-2.12, 20.86, -102.4], { r: 0.05, seed: 2 });
  // The old ladder goes on down past the car, seen only through its glass.
  p.merge(ladder(CAR_ROOF - LOW - 0.2, { width: 0.56, off: 0.17, frost: 0.35, paint: 'galv' }), 3, LOW, SHAFT_RUNG_Z, -Math.PI / 2);
  // Caged lamps up the walls, most of them long dead.
  for (const [x, y, z, yaw, k, lamp] of [[-2.96, 13.2, -107.4, Math.PI / 2, 2.6, undefined], [2.96, 19.2, -107.4, -Math.PI / 2, 2.4, [16, 7]], [2.96, 13.4, -106.9, -Math.PI / 2, 0.2, undefined], [-2.96, 18.7, -107.2, Math.PI / 2, 2.6, undefined], [2.96, CAR_ROOF + 0.62, -104.35, -Math.PI / 2, 2.8, undefined], [2.96, CAR_ROOF + 2.9, -104.35, -Math.PI / 2, 2.6, undefined]] as [number, number, number, number, number, [number, number] | undefined][])
    p.merge(bulkhead({ color: WARM, strength: k, lamp, frost: 0.3, wash: k > 1 ? [1.0, 0.16] : undefined }, 0.12), x, y, z, yaw);
}

/** The landing they were meant to step out on. Pressed leaves behind a chamfered lintel, buried from the sill up. */
function landing(p: Part) {
  const q = new Part(), frost = 0.5, coat = { slide: true as const, frost }, Z = SOUTH;
  const at = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.rotateY(Math.PI).translate(x, SILL + y, z);
  // Five leaves in two halves, each a pressed tray with a raked stiffener.
  q.add('black', at(box(3.0, 3.5, 0.02, 0.002, { open: ['-z'] }), 0, 1.75, Z + 0.4), {});
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
    const h = 0.66, w = 1.42, y = 0.1 + k * 0.68, x = s * 0.735;
    q.add(k % 2 ? 'aluminium' : 'galv', at(plate([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], 0.06, { c: 0.02 }), x, y, Z + 0.33), { ...coat, frost: 0.62 - k * 0.09, shade: pick(0.85, 1.05, k, s) });
    q.add('stainless', at(plate([[-w / 2 + 0.08, 0.2 - s * 0.05], [w / 2 - 0.08, 0.2 + s * 0.05], [w / 2 - 0.08, 0.36 + s * 0.05], [-w / 2 + 0.08, 0.36 - s * 0.05]], 0.05, { c: 0.018 }), x, y, Z + 0.28), { ...coat, frost: 0.55 - k * 0.09 });
    for (const e of [-0.58, 0, 0.58]) q.add('stainless', at(hexBolt(0.017), x + e, y + 0.09, Z + 0.33), { frost });
  }
  q.add('rubber', at(box(0.06, 3.4, 0.05, 0.008), 0, 1.75, Z + 0.3), { frost: 0.4 });
  // Folded posts with the jade strips that still say the deck has power.
  for (const s of [-1, 1]) {
    q.add('galvDark', at(plate([[-0.18, -0.1], [0.18, -0.1], [0.18, 3.62], [-0.18, 3.62]], 0.55, { c: 0.03 }), s * 1.6, 0, Z - 0.2), coat);
    q.add('stainless', at(box(0.12, 3.1, 0.02, 0.005, { open: ['-z'] }), s * 1.63, 1.7, Z - 0.21), coat);
    q.lens(at(box(0.05, 2.8, 0.014, 0.004, { open: ['-z'] }), s * 1.63, 1.7, Z - 0.225), JADE, 2.6);
    for (let y = 0.3; y < 3.5; y += 0.52) for (const e of [-0.13, 0.13]) q.add('stainless', at(hexBolt(0.016), s * 1.6 + e, y, Z - 0.2), { frost });
  }
  // Lintel: its flat carries the stencil (build.ts), so it must stay where it is.
  q.add('steelDark', barX([[-0.35, 3.31], [-0.35, 3.71], [-0.27, 3.8], [0.3, 3.8], [0.3, 3.24], [-0.27, 3.24]], 3.86, { bevel: 0.008 }).translate(-1.93, SILL, Z), { slide: true, frost: 0.1 });
  for (const s of [-1, 1]) for (const y of [3.39, 3.63]) q.add('stainless', at(hexBolt(0.022), s * 1.78, y, Z - 0.35), { frost: 0.2 });
  q.lens(at(box(2.7, 0.05, 0.02, 0.006), 0, 3.2, Z + 0.2), HOLD, 2.7);
  // Dock sill, and the deck's name panel under it.
  q.add('galvDark', box(3.0, 0.25, 0.97, 0.014).translate(0, SILL - 0.13, Z + 0.045), coat); q.decal({ kind: 'hazard', w: 2.9, h: 0.16 }, 0, SILL - 0.13, Z - 0.443, Math.PI);
  q.add('steelDark', at(box(3.6, 0.72, 0.3, 0.03), 0, -0.62, Z - 0.1), { slide: true, frost: 0.4 });
  q.lens(at(box(2.9, 0.035, 0.012, 0.004, { open: ['-z'] }), 0, -0.96, Z - 0.255), JADE, 1.7);
  // Thaw water over the head, down the leaves and out across the sill, frozen in that order.
  glazeOn(q, 2.5, 1.9, -0.1, SILL + 3.3, Z + 0.24, 5, 0.75); glazeOn(q, 1.3, 1.2, 0.85, SILL + 2.2, Z + 0.26, 9, 0.6);
  fringe(q, [-1.85, SILL + 3.25, Z - 0.3], [1.85, SILL + 3.25, Z - 0.3], { max: 1.15, seed: 6, cover: 0.62 }); fringe(q, [-1.3, SILL + 3.22, Z + 0.12], [1.3, SILL + 3.22, Z + 0.12], { max: 1.7, seed: 14, cover: 0.6 });
  rime(q, [-1.93, SILL + 3.81, Z - 0.2], [1.93, SILL + 3.81, Z - 0.2], { r: 0.07, seed: 11 });
  fringe(q, [-1.5, SILL - 0.25, Z - 0.44], [1.5, SILL - 0.25, Z - 0.44], { max: 1.0, seed: 21, cover: 0.75 });
  const heap = new Part(); skirt(heap, -1.45, 1.45, 0, 0, { height: 0.55, reach: 0.62, seed: 4 }); q.merge(heap, 0, SILL + 0.004, Z + 0.27, Math.PI);
  p.merge(q);
}
const glazeOn = (p: Part, w: number, h: number, x: number, y: number, z: number, seed: number, thick: number) => { const q = new Part(); glaze(q, w, h, 0, 0, 0, seed, { thick, far: true }); p.merge(q, x, y, z, Math.PI); };

/** The top of the well: hoist beams, the sheave the ropes turn on, and a plated slab. */
function head(p: Part) {
  const frost = 0.3;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) p.add(hash(i, j) > 0.5 ? 'steelDark' : 'charcoal', box(1.48, 0.03, 1.48, 0.008, { open: ['+y'] }).translate(-2.25 + i * 1.5, TOP - 0.02, -107.25 + j * 1.5), { slide: true, frost: 0.2, shade: pick(0.75, 1.05, i, j) });
  for (const z of [-106.2, -103.8]) p.add('galvDark', barX([[-0.16, 0], [-0.16, -0.05], [-0.04, -0.08], [-0.04, -0.4], [-0.16, -0.43], [-0.16, -0.48], [0.16, -0.48], [0.16, -0.43], [0.04, -0.4], [0.04, -0.08], [0.16, -0.05], [0.16, 0]], 6, { bevel: 0.005 }).translate(-3, TOP, z), { slide: true, frost });
  const wheel = new Part();
  wheel.add('castTeal', turn([[0.94, -0.15], [0.94, -0.13], [0.88, -0.11], [0.88, 0.11], [0.94, 0.13], [0.94, 0.15], [0.74, 0.15], [0.7, 0.06], [0.7, -0.06], [0.74, -0.15]], 40), { slide: true, frost: 0.2 });
  for (let k = 0; k < 6; k++) wheel.add('castTeal', box(0.58, 0.07, 0.13, 0.012).translate(0.44, 0, 0).rotateY(k * Math.PI / 3), { frost: 0.2 });
  wheel.add('castDark', turn([[0.2, -0.28], [0.22, -0.26], [0.22, 0.26], [0.2, 0.28], [0, 0.28]], 24), { frost: 0.2 }); wheel.add('stainless', turn([[0.085, -0.62], [0.09, -0.6], [0.09, 0.6], [0.085, 0.62], [0, 0.62]], 16), {});
  p.merge(wheel, 0, TOP - 1.1, -105, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) { p.add('castGrey', plate([[-0.42, 0], [0.42, 0], [0.3, 0.6], [0.16, 0.95], [-0.16, 0.95], [-0.3, 0.6]].map(([a, c]): V2 => [a!, -c!]).reverse(), 0.1, { back: true, c: 0.012 }).translate(0, 0, 0.05).rotateY(Math.PI / 2).translate(s * 0.5, TOP - 0.4, -105), { slide: true, frost }); }
}

/** The service landing at the top of the rungs: grating on raked struts, plated cheeks, and the door out. */
function recess(b: LevelBuilder) {
  const p = new Part(), [z0, z1] = SERVICE_RECESS, x0 = 2.96, x1 = SERVICE_DOOR_X + 0.31, y = SERVICE_SILL, cap = TOP - 0.2, L = x1 - x0, mid = (x0 + x1) / 2, zc = (z0 + z1) / 2, frost = 0.3;
  // Bar grating between angle irons.
  for (let x = x0 + 0.06; x < x1; x += 0.055) p.add('galv', box(0.012, 0.04, z1 - z0 - 0.1, 0.002, { open: ['-y'] }).translate(x, y - 0.02, zc), { frost: 0.24 });
  for (let z = z0 + 0.12; z < z1; z += 0.2) p.add('galv', box(L, 0.02, 0.012, 0.002, { open: ['-y'] }).translate(mid, y - 0.014, z), { frost: 0.24 });
  p.add('black', box(L, 0.01, z1 - z0, 0.001, { open: ['-y'] }).translate(mid, y - 0.17, zc), {});
  for (const z of [z0 + 0.03, z1 - 0.03]) p.add('galvDark', box(L, 0.2, 0.06, 0.008).translate(mid, y - 0.1, z), { slide: true, frost });
  p.add('galvDark', box(0.07, 0.24, z1 - z0, 0.01).translate(x0 + 0.03, y - 0.12, zc), { slide: true, frost }); p.decal({ kind: 'hazard', w: 2.3, h: 0.14 }, x0 - 0.006, y - 0.11, zc, -Math.PI / 2);
  fringe(p, [x0 + 0.02, y - 0.24, z0 + 0.1], [x0 + 0.02, y - 0.24, z1 - 0.1], { max: 0.7, seed: 4, cover: 0.6 });
  const cheek = (z: number, yaw: number, from: number) => {
    const q = new Part(), w = (x1 - 3.0) / 2;
    q.add('black', box(x1 - 3.0, cap - y, 0.01, 0.001, { open: ['-z'] }).translate((x1 - 3.0) / 2, (cap - y) / 2, 0.003), {});
    for (let i = 0; i < 2; i++) { panel(q, 'plain', i * w, (i + 1) * w, 0.06, 1.15, 0.012, { paint: 'charcoal', metal: 'galvDark', frost: 0.2, seed: hash(z, i) }); panel(q, i ? 'pressed' : 'vent', i * w, (i + 1) * w, 1.2, cap - y - 0.05, 0.012, { paint: 'tealGrey', metal: 'galvDark', frost: 0.16, seed: hash(z, i, 3) }); }
    q.merge(lowLamp(0.9, { color: COLD, strength: 1.7, wash: [0.9, 0.3], frost: 0.3 }), w, 0.42, 0.04);
    p.merge(q, from, y, z, yaw);
  };
  cheek(z0, 0, 3.0); cheek(z1, Math.PI, x1);
  p.add('steelDark', box(L - 0.04, 0.03, z1 - z0, 0.006, { open: ['+y'] }).translate(mid + 0.02, cap - 0.015, zc), { slide: true, frost: 0.24 });
  // The header stands out to the shaft side so its paint shows from the rungs.
  const face = SERVICE_DOOR_X - 0.61, hh = cap - y - 2.69;
  p.add('steelDark', box(0.7, hh, z1 - z0, 0.01, { open: ['+y', '+x'] }).translate(face + 0.35, y + 2.69 + hh / 2, zc), { slide: true, frost: 0.06 });
  p.merge(bulkhead({ color: WARM, strength: 2.8, frost: 0.2, wash: [0.8, 0.18] }, 0.12), 3.7, y + 2.5, z1 - 0.04, Math.PI);
  conduit(p, [[3.2, y + 2.8, z0 + 0.03], [5.0, y + 2.8, z0 + 0.03]], { n: 3, out: [0, 0, 1], frost: 0.3 });
  p.place(b, [0, 0, 0]);
  portal(b, [SERVICE_DOOR_X, y, SERVICE_CENTRE_Z], 'z', 2.46, 2.55, { frame: 'galvDark', color: COLD, strength: 2.4, frost: 0.3, header: false });
  // Struts under the landing, and the inspection grating behind the car.
  const s = new Part();
  for (const z of [z0 + 0.12, z1 - 0.12]) { s.add('galvDark', tube([[3.02, y - 1.27, z], [4.87, y - 0.26, z]], 0.06, 10), { slide: true, frost }); s.add('castDark', box(0.12, 0.4, 0.28, 0.012).translate(3.05, y - 1.27, z), { frost }); }
  for (let x = -1.36; x < 1.37; x += 0.055) s.add('galv', box(0.012, 0.04, 1.36, 0.002, { open: ['-y'] }).translate(x, CAR_ROOF - 0.16, -108.2), { frost: 0.3 });
  for (const z of [-108.86, -108.2, -107.54]) s.add('galvDark', box(2.76, 0.16, 0.05, 0.008).translate(0, CAR_ROOF - 0.225, z), { slide: true, frost: 0.35 });
  s.decal({ kind: 'hazard', w: 2.5, h: 0.1 }, 0, CAR_ROOF - 0.135, -107.6, 0, -Math.PI / 2);
  s.place(b, [0, 0, 0]);
}

/** The short passage from the shaft to the lobby's freight mezzanine: plant metal, cold strips along the floor. */
export function dressAccess(b: LevelBuilder, deck: [number, number][], roof: (x: number, z: number) => number) {
  const lobbyEdge = deck.findIndex(([x], i) => x === LOBBY_ENTRY_X && deck[i + 1]?.[0] === LOBBY_ENTRY_X), shaftEdge = deck.length - 1;
  walls(b, {
    outline: deck.map(([x, z]): [number, number] => [x, z < -104.9 ? z + 0.03 : z]), face: 0, floor: SERVICE_SILL, roof, seed: 83, services: 'cables', style: { ...PLANT_WALL, pitch: 1.7, frost: 0.16, panel: 'tealGrey', lower: 'steelDark' },
    openings: [{ edge: lobbyEdge, along: Math.abs(LOBBY_ENTRY_Z - deck[lobbyEdge]![1]), width: LOBBY_ENTRY_W, bottom: SERVICE_SILL, top: SERVICE_SILL + 2.65 }, { edge: shaftEdge, along: Math.abs(SERVICE_CENTRE_Z - deck[shaftEdge]![1]), width: 2.46, bottom: SERVICE_SILL, top: SERVICE_SILL + 2.55 }],
  });
  sheetRoof(b, [SERVICE_DOOR_X + 0.31, -104.95, LOBBY_ENTRY_X, -101.62], roof, { px: 1.5, pz: 1.6, seed: 14, frost: 0.3, lots: ['aluminiumDark', 'galv', 'steelDark'], deep: 0.14 });
  const p = new Part(), xs = Array.from({ length: 5 }, (_, i) => SERVICE_DOOR_X + 0.31 + i * (LOBBY_ENTRY_X - SERVICE_DOOR_X - 0.31) / 4);
  // Chequer plate in two lots, with a wet strip of grating down the middle.
  for (let i = 0; i < 4; i++) for (const [a, c, k] of [[-104.95, -103.75, 0], [-103.75, -102.75, 1], [-102.75, -101.6, 2]] as const) {
    const q = new Part(); panel(q, k === 1 ? 'perf' : 'plain', xs[i]!, xs[i + 1]!, -c, -a, 0, { paint: k === 1 ? 'galv' : 'steelDark', metal: 'galvDark', frost: 0.12, seed: hash(i, k) });
    p.merge(q, 0, SERVICE_SILL - 0.022, 0, 0, -Math.PI / 2);
  }
  p.merge(fanUnit(0.34, 0.2, { frost: 0.4 }), 9.4, SERVICE_SILL + 2.3, -104.86);
  for (const [x, z, k, lamp] of [[7.13, -103.4, 2.2, [26, 8]], [9.5, -103.5, 2.0, undefined]] as [number, number, number, [number, number] | undefined][]) {
    const q = new Part(); q.merge(lowLamp(1.2, { color: COLD, strength: k, frost: 0.3, lamp })); p.merge(q, x, roof(x, z) - 0.22, z, 0, Math.PI / 2);
  }
  puddle(p, 0.7, 0.4, 7.6, SERVICE_SILL, -103.9, 7); skirt(p, 6.2, 7.4, SERVICE_SILL, -104.34, { seed: 3, height: 0.12, reach: 0.3 });
  p.place(b, [0, 0, 0]);
}

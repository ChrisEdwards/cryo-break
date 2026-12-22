// 11 RISER and 12 WATER TANK, in blockout. Up round the outside of the main, in through its side, out into the tank it
// stands in, round the tank's wall to the top, and up the inside of the main to the Foundry.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { LevelBuilder, V3 } from '../../game/level';
import { wetSteel } from '../../render/materials/wet-steel';
import { blockMesh, slabGeometry, type BlockoutSurface, type Outline } from '../shared/blockout';
import { between, quads, railing, sweep, tube, type Quad } from '../shared/blockout-round';
import { HEART, MAIN } from './heart-layout';
import { buildPipeMouth } from './pump-hall';
import {
  around, COLUMN_TOP, CRANK, DECK_ARCS, DECK_EDGE, DECKS, DISH, dishHeight, DOME, domeHeight, facing, FACET, FACETS, FILTERS, FIN_TIP, FINS,
  GANGWAY, HELIX, HIGH_SHELF, LADDERS, ladderYaw, LAST_CHECKPOINT, LAST_CLIMB, LAST_RUNGS, LAST_RUNGS_TOP, LAST_TOP, LOW_SHELF, mouthEnds, MOUTHS,
  onGangway, outward, RISER, RISER_CHECKPOINT, RISER_RUNGS, RUNGS_AT, SHELF, SIDE_HATCH, SKIN, TANK, TANK_CHECKPOINT, TANK_DOOR, TANK_DRIPS, TANK_FLOOR, TANK_R,
  TOP_HATCH, TOP_HATCH_OPEN, WALL_FOOT,
} from './riser-layout';

const AMBER = 0xffb469, PALE = 0xb9dfe0, FORGE = 0xff8a4a;
const HALF = FACET * 2;
const disc = (r: number, n = FACETS): Outline => Array.from({ length: n }, (_, i): [number, number] => {
  const [x, , z] = around(r, i * 360 / n, 0);
  return [x, z];
});
const WET_BORE = 'wet-bore', WET_WALL = 'wet-tank-wall', WET_FLOOR = 'wet-tank-floor';
/** Real wet steel, solid like any other surface. */
function wet(b: LevelBuilder, surface: string, geometry: THREE.BufferGeometry) {
  b.physics.addStaticTrimesh(geometry);
  b.geo(surface, geometry);
}
const merged = (list: THREE.BufferGeometry[]) => mergeGeometries(list.map((g) => g.index ? g.toNonIndexed() : g));

/** Zones come before the garden's and the tank's boxes, which both cover the main. */
export function buildRiser(b: LevelBuilder) {
  // The bore still runs with water. The tank stood full to its second tide line.
  b.derive(WET_BORE, 'steel', () => wetSteel('lining', { tint: 0x8d9b97, wet: 0.62, runs: 0.5, drops: 0.8, soak: 0.3, round: { x: MAIN.x, z: MAIN.z, r: SKIN.inner } }));
  b.derive(WET_WALL, 'steel', () => wetSteel('lining', { tint: 0x9aa9a4, tile: 4.2, scum: [1.35, 3.1, 5.2, 7.4].map((y) => TANK_FLOOR + y), wet: 0.5, tide: TANK_FLOOR + 5.2, below: 0.25, runs: 0.8, drops: 0.6, round: { x: MAIN.x, z: MAIN.z, r: TANK_R } }));
  b.derive(WET_FLOOR, 'steel', () => wetSteel('steel', { tint: 0x9aa5a6, tile: 2.6, wet: 0.9, drops: 0, runs: 0, soak: 0.45 }));
  const pipe = { reverb: 'vault' as const, quiet: true, ownLight: true, plan: disc(1.97) };
  const box = (y0: number, y1: number, r = 2.1): { min: V3; max: V3 } => ({ min: [MAIN.x - r, y0, MAIN.z - r], max: [MAIN.x + r, y1, MAIN.z + r] });
  b.data.zones.push({
    id: RISER, name: 'RISER', ...pipe, ...box(SIDE_HATCH.floor - 0.4, FILTERS.from + 0.1), checkpoint: RISER_CHECKPOINT, yaw: facing(180),
    sees: [HEART, TANK], fog: 0x10262c, fogDensity: 0.045, sky: 0x9cc6cc, ground: 0x4a3d22, exposure: 1.06, amb: 0.34, cold: 0.45,
  }, {
    id: LAST_CLIMB, name: 'RISER', ...pipe, ...box(HIGH_SHELF - 0.3, LAST_TOP + 1), checkpoint: LAST_CHECKPOINT, yaw: facing(TOP_HATCH.angle + 180),
    sees: [TANK], fog: 0x171d22, fogDensity: 0.04, sky: 0xc3a183, ground: 0x1c2a2e, exposure: 1.05, amb: 0.3, cold: 0.6,
  }, {
    id: TANK, name: 'WATER TANK', quiet: true, ...box(TANK_FLOOR - 0.6, COLUMN_TOP + 0.4, 18), checkpoint: TANK_CHECKPOINT, yaw: facing(TANK_DOOR.angle),
    sees: [RISER, LAST_CLIMB], ownLight: true, reverb: 'vault',
    fog: 0x1f3438, fogDensity: 0.014, sky: 0xc4e4df, ground: 0x6f8f8c, exposure: 1.14, amb: 0.85, cold: 0.6,
  });
  b.claim(HEART, () => climbOut(b));
  b.claim(RISER, () => insideMain(b));
  b.claim(TANK, () => {
    drum(b);
    column(b);
    wayUp(b);
    for (const degrees of MOUTHS) sidePipe(b, degrees);
    tankExtras(b);
  });
  b.claim(LAST_CLIMB, () => lastClimb(b));
}

/** Posts and a lintel round an opening four facets wide in the main. */
function frame(b: LevelBuilder, { angle, floor, height }: typeof SIDE_HATCH, surface: BlockoutSurface) {
  const radial = (deep: number, high: number, wide: number, r: number, degrees: number, y: number) => {
    const [x, , z] = around(r, degrees, 0);
    return new THREE.BoxGeometry(deep, high, wide).rotateY(-degrees * Math.PI / 180).translate(x, y, z);
  };
  blockMesh(b, surface, merged([
    ...[-1, 1].map((side) => radial(0.3, height + 0.1, 0.16, 1.87, angle + side * (HALF + 1.4), floor + height / 2)),
    radial(0.42, 0.2, 1.86, 1.78, angle, floor + height + 0.08),
  ]));
}

// ---------------------------------------------------------------- 11: out of the garden
function climbOut(b: LevelBuilder) {
  for (const { angle, from, to } of LADDERS) {
    const [x, , z] = around(RUNGS_AT, angle, 0);
    b.ladder([x, from, z], [x, to, z], ladderYaw(angle));
  }
  const struts: THREE.BufferGeometry[] = [];
  DECK_ARCS.forEach(({ from, to }, i) => {
    const y = DECKS[i], edge = DECK_EDGE - 0.1, n = Math.ceil((from - to) / 9);
    blockMesh(b, 'path', sweep(MAIN, { inner: SKIN.outer - 0.04, outer: DECK_EDGE, from, to, y0: y, y1: y, thick: 0.16 }));
    railing(b, Array.from({ length: n + 1 }, (_, k) => around(edge, from + (to - from) * k / n, y)), { surface: 'drum', parapet: 0 });
    // Beside the ladder's head, and across the far end.
    railing(b, [around(3.8, from, y), around(edge, from, y)], { surface: 'drum', parapet: 0 });
    railing(b, [around(2.1, to + 0.6, y), around(edge, to + 0.6, y)], { surface: 'drum', parapet: 0 });
    for (let deg = from - 14; deg > to; deg -= 30) struts.push(between(around(1.95, deg, y - 1.15), around(DECK_EDGE - 0.4, deg, y - 0.15), 0.06));
    // Amber: the way on, beside the next thing to take hold of.
    const next = i < 2 ? LADDERS[i + 1].angle + 25 : SIDE_HATCH.angle + HALF + 7, [lx, ly, lz] = around(2.06, next, y + 1.9);
    b.glow(new THREE.BoxGeometry(0.07, 0.34, 0.16).rotateY(-next * Math.PI / 180).translate(lx, ly, lz), AMBER, 2.4);
    b.lamp(around(2.5, next, y + 1.9), AMBER, 12, 7);
  });
  blockMesh(b, 'drum', merged(struts), false);
  frame(b, SIDE_HATCH, 'interactive');
}

// ---------------------------------------------------------------- 11: inside the main
/** A fitting on the inside of the pipe's wall. Lamps outside it can't light the climb: the wall shades them. */
function shaftLamp(b: LevelBuilder, angle: number, y: number, color: number, intensity: number) {
  const [x, , z] = around(1.86, angle, y);
  b.glow(new THREE.BoxGeometry(0.07, 0.4, 0.16).rotateY(-angle * Math.PI / 180).translate(x, y, z), color, 1.7);
  b.lamp(around(1.35, angle, y), color, intensity, 9);
}
const joints = (b: LevelBuilder, heights: number[]) => blockMesh(b, 'drum', merged(heights.flatMap((y) =>
  [tube(MAIN, 1.7, y - 0.11, y + 0.11, FACETS, 'in'), ...[-1, 1].map((side) => ringFace(1.7, SKIN.inner, y + side * 0.11, side > 0))])), false);
/** A flat ring, facing up or down. */
function ringFace(inner: number, outer: number, y: number, up: boolean, n = FACETS) {
  const list: Quad[] = [];
  for (let i = 0; i < n; i++) {
    const [p, q] = [i * 360 / n, (i + 1) * 360 / n];
    const face: Quad = [around(inner, p, y), around(inner, q, y), around(outer, q, y), around(outer, p, y)];
    list.push(up ? face : [face[3], face[2], face[1], face[0]]);
  }
  return quads(list);
}

function insideMain(b: LevelBuilder) {
  const { floor, height, angle } = SIDE_HATCH, roof = FILTERS.from;
  blockMesh(b, 'floor', slabGeometry(disc(1.99), floor - 0.004, 0.3));
  wet(b, WET_BORE, tube(MAIN, SKIN.inner, floor - 0.02, roof, FACETS, 'in', [
    { angle, facets: 4, y0: floor - 0.02, y1: floor + height }, { angle: TANK_DOOR.angle, facets: 4, y0: TANK_FLOOR - 0.3, y1: TANK_FLOOR + TANK_DOOR.height },
  ]));
  blockMesh(b, 'cover', slabGeometry(disc(1.95), roof + 0.1, 0.1));
  b.ladder([MAIN.x - RISER_RUNGS, floor, MAIN.z], [MAIN.x - RISER_RUNGS, TANK_FLOOR, MAIN.z], Math.PI / 2);
  // The sill the ladder tops out on: the part of the pipe's bore behind the rungs.
  const x = MAIN.x - RISER_RUNGS - 0.02, sill = disc(1.99, 72).filter(([px]) => px < x), half = Math.sqrt(1.99 ** 2 - (RISER_RUNGS + 0.02) ** 2);
  blockMesh(b, 'dish', slabGeometry([[x, MAIN.z + half], ...sill, [x, MAIN.z - half]], TANK_FLOOR, 0.3));
  joints(b, [floor + 3.2, floor + 6.4]);
  const [lx, ly, lz] = around(1.7, 62, TANK_FLOOR - 1.1);
  b.glow(new THREE.BoxGeometry(0.1, 0.5, 0.16).rotateY(-62 * Math.PI / 180).translate(lx, ly, lz), PALE, 1.7);
  b.lamp(around(1.1, 62, TANK_FLOOR - 1.1), PALE, 13, 10);
  shaftLamp(b, 38, floor + 2.6, PALE, 14);
  b.data.sounds.push({ kind: 'drip', pos: around(1.2, 100, floor) }, { kind: 'trickle', pos: around(1.6, 250, floor + 4) });
}

// ---------------------------------------------------------------- 12: the tank
function drum(b: LevelBuilder) {
  // The dish. The last of the water runs down it to a grating round the foot of the main.
  const profile = [[1.97, TANK_FLOOR], [DISH.drain, TANK_FLOOR], [DISH.rim, WALL_FOOT], [TANK_R + 0.08, WALL_FOOT]];
  const floor: Quad[] = [], n = 72;
  for (let k = 1; k < profile.length; k++) for (let i = 0; i < n; i++) {
    const [[r0, y0], [r1, y1]] = [profile[k - 1], profile[k]], [p, q] = [i * 5, i * 5 + 5];
    floor.push([around(r0, p, y0), around(r0, q, y0), around(r1, q, y1), around(r1, p, y1)]);
  }
  wet(b, WET_FLOOR, quads(floor));
  blockMesh(b, 'seal', ringFace(2.2, 3, TANK_FLOOR + 0.012, true, n), false);
  blockMesh(b, 'drum', merged(Array.from({ length: 24 }, (_, i) => between(around(2.16, i * 15, TANK_FLOOR + 0.03), around(3.06, i * 15, TANK_FLOOR + 0.03), 0.028, 5))), false);
  // The wall, stained where the water stood.
  const gaps = MOUTHS.map((angle) => ({ angle, facets: 2, y0: WALL_FOOT, y1: WALL_FOOT + 2.3 }));
  const eaves = TANK_FLOOR + DOME[0].y0 + 0.02;
  wet(b, WET_WALL, tube(MAIN, TANK_R, WALL_FOOT - 0.05, eaves, n, 'in', gaps));
  // The dome steps up to the main in three rings, carried on ribs.
  const soffits: Quad[] = [], ribs: THREE.BufferGeometry[] = [];
  for (const { r0, r1, y0, y1 } of DOME) for (let i = 0; i < 48; i++) {
    const [p, q] = [i * 7.5, i * 7.5 + 7.5];
    soffits.push([around(r0, p, TANK_FLOOR + y0), around(r0, q, TANK_FLOOR + y0), around(r1, q, TANK_FLOOR + y1), around(r1, p, TANK_FLOOR + y1)]);
  }
  blockMesh(b, 'tank', quads(soffits));
  blockMesh(b, 'tide', merged([1, 2].map((k) => tube(MAIN, DOME[k].r0, TANK_FLOOR + DOME[k - 1].y1 - 0.02, TANK_FLOOR + DOME[k].y0 + 0.02, 48, 'in'))));
  for (let deg = 8; deg < 360; deg += 30) for (const { r0, r1 } of DOME) {
    const a = new THREE.Vector3(...around(r0 - 0.06, deg, domeHeight(r0 - 0.06) - 0.12)), c = new THREE.Vector3(...around(r1 + 0.04, deg, domeHeight(r1 + 0.04) - 0.12));
    const run = c.clone().sub(a), pose = new THREE.Matrix4().lookAt(new THREE.Vector3(), run, new THREE.Vector3(0, 1, 0));
    ribs.push(new THREE.BoxGeometry(0.2, 0.36, run.length()).applyMatrix4(pose).translate(...a.lerp(c, 0.5).toArray()));
  }
  blockMesh(b, 'drum', merged(ribs), false);
  for (const fin of FINS) blockMesh(b, 'cover', finGeometry(fin));
}

/** Out from the wall, sweeping round with the climb, and lower toward the tip. */
function finGeometry({ wall, tip, top }: (typeof FINS)[number]) {
  const n = 12, thick = 0.11, line = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, r = TANK_R + (FIN_TIP - TANK_R) * t, fall = Math.max(0, (t - 0.5) / 0.5);
    return { at: new THREE.Vector3(...around(r, wall + (tip - wall) * t ** 1.4, 0)), foot: dishHeight(r) - 0.06, top: TANK_FLOOR + top[0] + (top[1] - top[0]) * fall ** 0.7 };
  });
  const edge = line.map((p, i) => {
    const run = line[Math.min(n, i + 1)].at.clone().sub(line[Math.max(0, i - 1)].at).normalize();
    const at = (side: number, y: number): V3 => [p.at.x - run.z * thick * side, y, p.at.z + run.x * thick * side];
    return { left: [at(1, p.foot), at(1, p.top)], right: [at(-1, p.foot), at(-1, p.top)] };
  });
  const list: Quad[] = [];
  for (let i = 0; i < n; i++) {
    const [p, q] = [edge[i], edge[i + 1]];
    list.push([p.left[0], q.left[0], q.left[1], p.left[1]], [q.right[0], p.right[0], p.right[1], q.right[1]], [p.left[1], q.left[1], q.right[1], p.right[1]]);
  }
  const { left, right } = edge[n];
  list.push([left[0], right[0], right[1], left[1]]);
  return quads(list);
}

/** The main's outside as it passes through the tank: a door, the filter stack, the top hatch, the roof. */
function column(b: LevelBuilder) {
  const { from, to } = FILTERS, door = TANK_DOOR, hatch = TOP_HATCH;
  blockMesh(b, 'main', tube(MAIN, SKIN.outer, TANK_FLOOR - 0.3, from, FACETS, 'out', [{ angle: door.angle, facets: 4, y0: TANK_FLOOR - 0.3, y1: door.floor + door.height }]));
  blockMesh(b, 'main', tube(MAIN, SKIN.outer, to, COLUMN_TOP, FACETS, 'out', [{ angle: hatch.angle, facets: 4, y0: hatch.floor, y1: hatch.floor + hatch.height }]));
  // Screens: water went through them, you don't. What little light comes down the pipe shows between them.
  const rings: THREE.BufferGeometry[] = [], count = 8, pitch = (to - from) / count;
  for (let i = 0; i < count; i++) rings.push(new THREE.CylinderGeometry(1.99, 1.99, pitch * 0.52, FACETS).translate(MAIN.x, from + pitch * (i + 0.5), MAIN.z));
  for (let i = 0; i < 7; i++) rings.push(between(around(2, (i + 0.5) * 360 / 7, from - 0.05), around(2, (i + 0.5) * 360 / 7, to + 0.05), 0.07, 6));
  blockMesh(b, 'drum', merged(rings), false);
  b.physics.addStaticTrimesh(tube(MAIN, SKIN.outer, from - 0.02, to + 0.02, FACETS, 'out'));
  b.glow(tube(MAIN, 1.62, from, to, FACETS, 'out'), 0xd08a55, 0.75);
  frame(b, door, 'drum');
  frame(b, hatch, 'interactive');
}

function wayUp(b: LevelBuilder) {
  const { inner, outer } = SHELF, rail = inner + 0.07;
  for (const { kind, from, to, low, high } of HELIX) {
    // The first ramp is solid to the floor, so nothing can run in under it.
    const foot = low === WALL_FOOT ? WALL_FOOT - 0.05 : undefined;
    blockMesh(b, kind === 'ramp' ? 'ramp' : 'floor', sweep(MAIN, { inner, outer, from, to, y0: low, y1: high, thick: 0.28, foot }));
  }
  const height = (deg: number) => { const p = HELIX.find(({ from, to }) => deg <= from && deg >= to)!; return p.low + (p.high - p.low) * (p.from - deg) / (p.from - p.to); };
  const along = (from: number, to: number) => {
    const marks = [from, ...HELIX.map((p) => p.to as number).filter((deg) => deg < from && deg > to), to];
    return marks.slice(1).flatMap((end, i) => {
      const start = marks[i], n = Math.ceil((start - end) / 6);
      return Array.from({ length: n + (i === marks.length - 2 ? 1 : 0) }, (_, k) => start + (end - start) * k / n);
    }).map((deg) => around(rail, deg, height(deg)));
  };
  const mouth = GANGWAY.angle - 360, gap = 6.2, end = HELIX[3].to;
  railing(b, along(136, mouth + gap));
  railing(b, [...along(mouth - gap, end + 0.4), around(outer - 0.05, end + 0.4, HIGH_SHELF)]);

  const slab = (out0: number, out1: number, width: number) => {
    const corner = (out: number, right: number): [number, number] => { const [x, , z] = onGangway(out, right, 0); return [x, z]; };
    return slabGeometry([corner(out0, -width / 2), corner(out1, -width / 2), corner(out1, width / 2), corner(out0, width / 2)], HIGH_SHELF, 0.24);
  };
  const { width, landing, landingWidth } = GANGWAY, y = HIGH_SHELF;
  blockMesh(b, 'floor', slab(landing - 0.02, inner + 0.12, width));
  blockMesh(b, 'floor', slab(1.72, landing, landingWidth));
  for (const side of [-1, 1]) {
    const [near, far] = [side * (width / 2 - 0.05), side * (landingWidth / 2 - 0.05)];
    railing(b, [onGangway(1.2, far, y), onGangway(landing - 0.05, far, y), onGangway(landing - 0.05, near, y), onGangway((landing + inner) / 2, near, y), onGangway(inner + 0.02, near, y)]);
  }
  // Amber along both edges: from the door below, the gangway is a lit line overhead that ends at the hatch.
  for (const side of [-1, 1]) {
    const [a, c] = [onGangway(landing + 0.2, side * (width / 2 + 0.03), y - 0.12), onGangway(inner - 0.3, side * (width / 2 + 0.03), y - 0.12)];
    b.glow(between(a, c, 0.035, 6), AMBER, 2.6);
  }
  // The crank stands clear of the lane, on the right of a player walking in.
  const [cx, cy, cz] = CRANK, [px, , pz] = onGangway(2.66, 1.32, 0), yaw = outward(GANGWAY.angle);
  blockMesh(b, 'interactive', new THREE.BoxGeometry(0.62, 1.62, 0.2).rotateY(yaw).translate(px, y + 0.81, pz));
  const face = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  b.handGear({ kind: 'crank', pos: [cx + face.x * 0.14, cy, cz + face.z * 0.14], yaw, label: 'CRANK THE TOP HATCH', seconds: 3.4, ratchet: true, signal: TOP_HATCH_OPEN });
  for (const side of [-1, 1]) {
    blockMesh(b, 'drum', between(around(1.95, GANGWAY.angle - side * 26, HIGH_SHELF - 2.4), onGangway(5.4, side * 0.8, HIGH_SHELF - 0.2), 0.09), false);
  }
}

function sidePipe(b: LevelBuilder, degrees: number) {
  buildPipeMouth(b, mouthEnds(degrees));
  const corner = (r: number, off: number): [number, number] => { const [x, , z] = around(r, degrees + off, 0); return [x, z]; };
  blockMesh(b, 'dish', slabGeometry([corner(TANK_R - 0.02, -5.4), corner(17.8, -4), corner(17.8, 4), corner(TANK_R - 0.02, 5.4)], WALL_FOOT - 0.006, 0.3));
}

function tankExtras(b: LevelBuilder) {
  const { pickups, sounds } = b.data, lift = 0.3;
  const floor = (r: number, deg: number) => around(r, deg, dishHeight(r) + lift);
  pickups.push({ kind: 'cells', pos: floor(8.8, 232), amount: 25 }, { kind: 'health', pos: floor(8.6, 305), amount: 25 }, { kind: 'cells', pos: floor(8.4, 44), amount: 25 },
    { kind: 'health', pos: around(11.9, 74, LOW_SHELF + lift), amount: 25 }, { kind: 'cells', pos: around(11.9, 30, LOW_SHELF + lift), amount: 25 },
    { kind: 'cells', pos: around(11.9, -100, HIGH_SHELF + lift), amount: 25 });
  // The lamp over the hatch: amber, the way on, seen from the door below.
  const above = TOP_HATCH.floor + TOP_HATCH.height + 0.62, [lx, ly, lz] = around(2.1, TOP_HATCH.angle, above);
  b.glow(new THREE.BoxGeometry(0.2, 0.2, 0.9).rotateY(-TOP_HATCH.angle * Math.PI / 180).translate(lx, ly, lz), AMBER, 4.2);
  b.lamp(around(2.9, TOP_HATCH.angle, above), AMBER, 62, 13);
  const from = around(2.5, TOP_HATCH.angle, above + 0.1), to = around(11.6, TOP_HATCH.angle, HIGH_SHELF);
  const dir = new THREE.Vector3(...to).sub(new THREE.Vector3(...from)), len = dir.length();
  b.lamp(from, AMBER, 420, len * 1.6, { spot: { dir: dir.normalize().toArray(), angle: 0.24, len, beam: 0.4, motes: true } });
  for (const [deg, r] of TANK_DRIPS) {
    const y = domeHeight(r) - 0.35;
    b.waterFlow({ kind: 'drip', from: around(r, deg, y), to: around(r, deg, dishHeight(r) + 0.02), width: 0.05, period: 1.3 + (deg % 7) * 0.23, phase: deg / 360 });
  }
  sounds.push({ kind: 'trickle', pos: around(2.6, 30, TANK_FLOOR) }, { kind: 'drip', pos: around(8, 110, TANK_FLOOR) }, { kind: 'drip', pos: around(8, 290, TANK_FLOOR) });
}

// ---------------------------------------------------------------- 11: the last climb
function lastClimb(b: LevelBuilder) {
  const { angle, floor, height } = TOP_HATCH;
  blockMesh(b, 'floor', slabGeometry(disc(1.99), floor - 0.004, 0.26));
  wet(b, WET_BORE, tube(MAIN, SKIN.inner, floor - 0.02, LAST_TOP, FACETS, 'in', [{ angle, facets: 4, y0: floor - 0.02, y1: floor + height }]));
  const [x, y, z] = LAST_RUNGS;
  b.ladder([x, y, z], [x, LAST_RUNGS_TOP, z], outward(angle));
  joints(b, [floor + 3.4, floor + 6.4, floor + 9.4, floor + 12.2]);
  for (const up of [2.8, 8]) shaftLamp(b, angle + 42, floor + up, PALE, 14);
  // A round opening a long way up, and the Foundry's fires on the other side of it.
  b.glow(slabGeometry(disc(1.62), LAST_TOP + 0.02, 0.04), FORGE, 2.1);
  b.physics.addStaticTrimesh(slabGeometry(disc(1.9), LAST_TOP + 0.2, 0.2));
  b.lamp(around(0.2, angle, LAST_TOP - 1), FORGE, 46, 15);
  b.data.sounds.push({ kind: 'trickle', pos: around(1.6, angle + 90, floor + 2) }, { kind: 'drip', pos: around(1, angle, floor) });
}

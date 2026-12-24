// 11 RISER and 12 WATER TANK. Up round the outside of the main, in through its side, out into the tank it
// stands in, round the tank's wall to the top, and up the inside of the main to the Foundry.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import type { RingWetOptions } from '../../render/materials/ring-wet';
import { blockMesh, slabGeometry, type Outline } from '../shared/blockout';
import { quads, railing, sweep, tube, type Quad } from '../shared/blockout-round';
import { HEART, MAIN } from './heart-layout';
import { buildPipeMouth } from './pump-hall';
import { lowerBore, upperBore } from './riser-bore';
import { climbDecks } from './riser-decks';
import { collidersOnly } from '../kit/paint';
import { valveWheel } from '../kit/hand-valve';
import { AXIS } from './main-pipe';
import { buildPipePort } from './pipe-port';
import { Part, soaked } from '../kit/round';
import { gangway, hatchLamp, tankColumn, TANK_WET } from './tank-core';
import { inspectionLamps, roofCollar, tankDome, tankFloor, tankServices, tankWall, TIDES } from './tank-shell';
import { baffles, portHousing, tankWays } from './tank-ways';
import {
  around, COLUMN_TOP, DISH, dishHeight, DOME, domeHeight, facing, FACET, FACETS, FILTERS, FIN_TIP, FINS, GANGWAY, HATCH_WHEEL, HELIX, HIGH_SHELF, LADDERS,
  ladderYaw, LAST_CHECKPOINT, LAST_CLIMB, LAST_TOP, LOW_SHELF, mouthEnds, MOUTHS, onGangway, outward, RISER, RISER_CHECKPOINT, RUNGS_AT, SHELF,
  SIDE_HATCH, SKIN, TANK, TANK_CHECKPOINT, TANK_DOOR, TANK_DRIPS, TANK_FLOOR, TANK_R, TOP_HATCH, TOP_HATCH_OPEN, WALL_FOOT,
} from './riser-layout';

const AMBER = 0xffb469;
const HALF = FACET * 2;
const disc = (r: number, n = FACETS): Outline => Array.from({ length: n }, (_, i): [number, number] => {
  const [x, , z] = around(r, i * 360 / n, 0);
  return [x, z];
});
/** Zones come before the garden's and the tank's boxes, which both cover the main. */
export function buildRiser(b: LevelBuilder) {
  const pipe = { reverb: 'vault' as const, quiet: true, ownLight: true, plan: disc(1.97) };
  const box = (y0: number, y1: number, r = 2.1): { min: V3; max: V3 } => ({ min: [MAIN.x - r, y0, MAIN.z - r], max: [MAIN.x + r, y1, MAIN.z + r] });
  b.data.zones.push({
    id: RISER, name: 'RISER', ...pipe, ...box(SIDE_HATCH.floor - 0.4, FILTERS.from + 0.1), checkpoint: RISER_CHECKPOINT, yaw: facing(180),
    sees: [HEART, TANK], fog: 0x10262c, fogDensity: 0.045, sky: 0x9cc6cc, ground: 0x4a3d22, exposure: 1.06, amb: 0.34, cold: 0.45,
  }, {
    id: LAST_CLIMB, name: 'RISER', ...pipe, ...box(HIGH_SHELF - 0.3, LAST_TOP + 1), checkpoint: LAST_CHECKPOINT, yaw: facing(TOP_HATCH.angle + 180),
    sees: [TANK], fog: 0x121d22, fogDensity: 0.03, sky: 0x9fc0c4, ground: 0x24343a, exposure: 1.08, amb: 0.42, cold: 0.6,
  }, {
    id: TANK, name: 'WATER TANK', quiet: true, ...box(TANK_FLOOR - 0.6, COLUMN_TOP + 0.4, 18), checkpoint: TANK_CHECKPOINT, yaw: facing(TANK_DOOR.angle),
    sees: [RISER, LAST_CLIMB], ownLight: true, reverb: 'vault',
    fog: 0x1f3438, fogDensity: 0.014, sky: 0xc4e4df, ground: 0x6f8f8c, exposure: 1.14, amb: 0.7, cold: 0.6,
  });
  b.claim(HEART, () => climbOut(b));
  b.claim(RISER, () => lowerBore(b));
  b.claim(TANK, () => tank(b));
  b.claim(LAST_CLIMB, () => upperBore(b));
}

// ---------------------------------------------------------------- 11: out of the garden
function climbOut(b: LevelBuilder) {
  for (const { angle, from, to } of LADDERS) {
    const [x, , z] = around(RUNGS_AT, angle, 0);
    b.ladder([x, from, z], [x, to, z], ladderYaw(angle));
  }
  climbDecks(b);
}

// ---------------------------------------------------------------- 12: the tank
/** Drained minutes ago: wet all over, with a line of lime at each height the water used to stand. */
const TANK_SKIN: RingWetOptions = { round: { x: MAIN.x, z: MAIN.z, r: 0 }, wet: 0.62, runs: 0.55, drops: 0.42, soak: 0.2, chips: 0.7, lines: TIDES, crust: 1 };

function tank(b: LevelBuilder) {
  collidersOnly(b, () => tankColliders(b));
  soaked(b, TANK_WET, TANK_SKIN, () => {
    // The lamps stand inside the shell, so nothing in it needs to throw a shadow: only what is out in the room does.
    const shell = new Part(), p = new Part();
    tankWall(shell); tankServices(shell); inspectionLamps(shell); tankDome(shell); roofCollar(shell); tankFloor(shell);
    for (const degrees of MOUTHS) portHousing(shell, degrees);
    shell.place(b, AXIS, 0, { shadow: false });
    tankWays(p); baffles(p); gangway(p); hatchLamp(p); tankColumn(b, p);
    p.place(b, AXIS);
  });
  for (const degrees of MOUTHS) buildPipePort(b, mouthEnds(degrees));
  // The wheel on the hatch. The script hangs it on the leaf, so it leaves with it.
  b.handGear({
    kind: 'valve', pos: HATCH_WHEEL, yaw: outward(GANGWAY.angle), label: 'TURN THE HATCH WHEEL', ratchet: true, signal: TOP_HATCH_OPEN,
    art: { turning: [{ mat: TANK_WET, geometry: valveWheel(0) }] },
  });
  tankExtras(b);
}

/** What the player and the robots feel: the blockout's shapes, simpler than what is drawn over them. */
function tankColliders(b: LevelBuilder) {
  const n = 72, solid = (g: THREE.BufferGeometry) => b.physics.addStaticTrimesh(g);
  // The dish. The last of the water runs down it to a grating round the foot of the main.
  const profile = [[1.97, TANK_FLOOR], [DISH.drain, TANK_FLOOR], [DISH.rim, WALL_FOOT], [TANK_R + 0.08, WALL_FOOT]], floor: Quad[] = [];
  for (let k = 1; k < profile.length; k++) for (let i = 0; i < n; i++) {
    const [[r0, y0], [r1, y1]] = [profile[k - 1], profile[k]], [p, q] = [i * 5, i * 5 + 5];
    floor.push([around(r0, p, y0), around(r0, q, y0), around(r1, q, y1), around(r1, p, y1)]);
  }
  solid(quads(floor));
  solid(tube(MAIN, TANK_R, WALL_FOOT - 0.05, TANK_FLOOR + DOME[0].y0 + 0.02, n, 'in', MOUTHS.map((angle) => ({ angle, facets: 2, y0: WALL_FOOT, y1: WALL_FOOT + 2.3 }))));
  const soffits: Quad[] = [];
  for (const { r0, r1, y0, y1 } of DOME) for (let i = 0; i < 48; i++) {
    const [p, q] = [i * 7.5, i * 7.5 + 7.5];
    soffits.push([around(r0, p, TANK_FLOOR + y0), around(r0, q, TANK_FLOOR + y0), around(r1, q, TANK_FLOOR + y1), around(r1, p, TANK_FLOOR + y1)]);
  }
  blockMesh(b, 'tank', quads(soffits));
  for (const k of [1, 2]) blockMesh(b, 'tide', tube(MAIN, DOME[k].r0, TANK_FLOOR + DOME[k - 1].y1 - 0.02, TANK_FLOOR + DOME[k].y0 + 0.02, 48, 'in'));
  for (const fin of FINS) blockMesh(b, 'cover', finGeometry(fin));

  // The main: a door, the filter stack, the top hatch, the roof.
  const { from, to } = FILTERS, door = TANK_DOOR, hatch = TOP_HATCH;
  blockMesh(b, 'main', tube(MAIN, SKIN.outer, TANK_FLOOR - 0.3, from, FACETS, 'out', [{ angle: door.angle, facets: 4, y0: TANK_FLOOR - 0.3, y1: door.floor + door.height }]));
  blockMesh(b, 'main', tube(MAIN, SKIN.outer, to, COLUMN_TOP, FACETS, 'out', [{ angle: hatch.angle, facets: 4, y0: hatch.floor, y1: hatch.floor + hatch.height }]));
  solid(tube(MAIN, SKIN.outer, from - 0.02, to + 0.02, FACETS, 'out'));
  frame(b, door); frame(b, hatch);
  wayUp(b);
  for (const degrees of MOUTHS) {
    buildPipeMouth(b, mouthEnds(degrees));
    const corner = (r: number, off: number): [number, number] => { const [x, , z] = around(r, degrees + off, 0); return [x, z]; };
    blockMesh(b, 'dish', slabGeometry([corner(TANK_R - 0.02, -5.4), corner(17.8, -4), corner(17.8, 4), corner(TANK_R - 0.02, 5.4)], WALL_FOOT - 0.006, 0.3));
  }
}

/** Posts and a lintel round an opening four facets wide in the main. */
function frame(b: LevelBuilder, { angle, floor, height }: typeof SIDE_HATCH) {
  const radial = (deep: number, high: number, wide: number, r: number, degrees: number, y: number) => {
    const [x, , z] = around(r, degrees, 0);
    return new THREE.BoxGeometry(deep, high, wide).rotateY(-degrees * Math.PI / 180).translate(x, y, z);
  };
  for (const side of [-1, 1]) blockMesh(b, 'drum', radial(0.3, height + 0.1, 0.16, 1.87, angle + side * (HALF + 1.4), floor + height / 2));
  blockMesh(b, 'drum', radial(0.42, 0.2, 1.86, 1.78, angle, floor + height + 0.08));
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
    railing(b, [onGangway(1.2, far, y), onGangway(landing - 0.05, far, y), onGangway(landing - 0.05, near, y), onGangway((landing + inner) / 2, near, y), onGangway(inner + 0.02, near, y)], { parapet: 0 });
  }
  const [px, , pz] = onGangway(2.66, 1.32, 0);
  blockMesh(b, 'interactive', new THREE.BoxGeometry(0.62, 1.62, 0.2).rotateY(outward(GANGWAY.angle)).translate(px, y + 0.81, pz));
}

function tankExtras(b: LevelBuilder) {
  const { pickups, sounds } = b.data, lift = 0.3;
  const floor = (r: number, deg: number) => around(r, deg, dishHeight(r) + lift);
  pickups.push({ kind: 'cells', pos: floor(8.8, 232), amount: 25 }, { kind: 'health', pos: floor(8.6, 305), amount: 25 }, { kind: 'cells', pos: floor(8.4, 44), amount: 25 },
    { kind: 'health', pos: around(11.9, 74, LOW_SHELF + lift), amount: 25 }, { kind: 'cells', pos: around(11.9, 30, LOW_SHELF + lift), amount: 25 },
    { kind: 'cells', pos: around(11.9, -100, HIGH_SHELF + lift), amount: 25 });
  // The lamp over the hatch: amber, the way on, seen from the door below.
  const above = TOP_HATCH.floor + TOP_HATCH.height + 0.62;
  b.lamp(around(3.7, TOP_HATCH.angle, above - 0.1), 0xffb673, 30, 13);
  const from = around(2.5, TOP_HATCH.angle, above + 0.1), to = around(11.6, TOP_HATCH.angle, HIGH_SHELF);
  const dir = new THREE.Vector3(...to).sub(new THREE.Vector3(...from)), len = dir.length();
  b.lamp(from, AMBER, 420, len * 1.6, { spot: { dir: dir.normalize().toArray(), angle: 0.24, len, beam: 0.4, motes: true } });
  for (const [deg, r] of TANK_DRIPS) {
    const y = domeHeight(r) - 0.35;
    b.waterFlow({ kind: 'drip', from: around(r, deg, y), to: around(r, deg, dishHeight(r) + 0.02), width: 0.05, period: 1.3 + (deg % 7) * 0.23, phase: deg / 360 });
  }
  sounds.push({ kind: 'trickle', pos: around(2.6, 30, TANK_FLOOR) }, { kind: 'drip', pos: around(8, 110, TANK_FLOOR) }, { kind: 'drip', pos: around(8, 290, TANK_FLOOR) });
}

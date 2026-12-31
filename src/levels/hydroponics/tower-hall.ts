import * as THREE from 'three';
import { slabGeometry as hallSlab } from '../shared/blockout';
import { hullMonitor } from '../../game/furniture';
import { type LevelBuilder, type V3 } from '../../game/level';
import { at } from '../../render/models';
import { GardenPlanter } from '../shared/garden-planter';
import { distantGrowTower, growTower, growTowerMaterials, hallGrowStrip, hallIceCluster, hallTower } from './grow-tower';
import { hallSkin } from './hall-ring';
import { NURSERY, TOWER_OPENING, TOWER_SILL, TOWER_X, TOWER_Z } from './nursery';
import {
  BASIN, BASIN_FLOOR, BASIN_ICE, BRIDGE_MARKERS, BRIDGE_WIDTH, BRIDGE_X, CHANNEL_FLOOR, CHANNEL_RAMP, CHANNEL_X, CHANNEL_Z,
  DECK, DECK_LIGHTS, EAST_RAMP, EAST_STAIR, GARDEN_AIRLOCK, GARDEN_DOOR, GARDEN_PORTAL, GARDEN_Z, GRATES, HALL, HALL_CARD, HALL_CARD_POS, HALL_FLOOR, WEST_LANDING,
  SECRET, TENDING_DECK, TOWER_EXITS_OPEN, TOWER_HALL, TOWER_SHUTTER, TOWER_TRANSFER, TOWERS, WEST_RAMP, WEST_STAIR, towerFoot, type Plan,
} from './tower-layout';
import { towerGrips } from './tower-rails';
import { AMBER, COLD, DARK, FLOOR, HULL, SAGE, SILVER, STEEL, beam, box, grateSpan, guardrail, lightFixture, rod } from './tower-structure';
import { buildGardenApproach, finishVault } from './tower-architecture';
import { buildSilverWall } from './tower-drum';
import { finishBasin, finishChannel } from './tower-drainage';
import { towerFloorMaterial } from './tower-floor';
import { dressTowerHall } from './tower-dress';
import { lateIce } from './tower-late-ice';
import { buildPassage } from './tower-passage';
import { lantern } from '../kit/fixtures';
import { buildWalls, stationMats } from './tower-walls';
import { HULL_OPENING, JACKET_HALL_DOOR, JACKET_LANE, LANE_HALL_ENTRY, LANE_HALL_PORTAL } from './jacket-layout';
import { HEADER, HEADER_DOOR, HEADER_PORTAL, HEADER_Z } from './pump-layout';

export { hallSlab };

export const towerRoof = (_x: number, z: number) =>
  HALL_FLOOR + 22 + 12 * Math.sin(Math.PI * THREE.MathUtils.clamp((z + 139) / 56, 0, 1)) ** 0.86;

/** Triangles of crops in view. The twelve towers' plants are cards past 15 m, so this is what stands close. */
const CROP_CAP = 300_000;
/** Under jade light: the garden's green with the yellow taken out. */
const CROP_TINT = [0.66, 0.9, 0.98] as const;
/** The airlock breathes the hall's air. */
export const HALL_AIR = { fog: 0x2f4640, fogDensity: 0.0082, sky: 0xcfe8e0, ground: 0x4a5f58, exposure: 1.72, amb: 0.78, cold: 1, rich: 0.4 };

function passage(b: LevelBuilder) {
  const hallMouth = -99.4;
  const floor: Plan = [
    [TOWER_X, TOWER_Z - 2], [55.5, TOWER_Z - 2], [55.5, hallMouth - 2], [60.03, hallMouth - 2],
    [60.03, hallMouth + 2], [59.5, hallMouth + 2], [59.5, TOWER_Z + 2], [TOWER_X, TOWER_Z + 2],
  ];
  b.shell(floor, HALL_FLOOR, {
    wall: DARK, floor: FLOOR, ceil: DARK, ceilAt: () => HALL_FLOOR + 3.18, conduit: false, concave: true, res: 1,
    open: [
      { at: [TOWER_X, TOWER_Z], w: TOWER_OPENING.w, h: TOWER_OPENING.h, y0: TOWER_SILL - HALL_FLOOR },
      { at: [60.03, hallMouth], w: 4, h: 3.18 },
    ],
  });
  b.box([TOWER_X - 0.02, HALL_FLOOR - 0.4, TOWER_Z - 1.61], [53.25, TOWER_SILL, TOWER_Z + 1.61], FLOOR);
  b.ramp([53.7, HALL_FLOOR, TOWER_Z], [53.25, TOWER_SILL, TOWER_Z], 3.22, FLOOR, 0.16, false, false);
  buildPassage(b, TOWER_X, TOWER_Z, hallMouth);
}

function floorAndBasin(b: LevelBuilder) {
  // The connected cutout leaves the original wall footprint solid while the channel empties into the basin.
  // Its shoulders carry the ramp landings so the ends are flush with the surrounding floor.
  const cut: Plan = [
    [67, -123], [140, -123], [140, -119], [110.5, -119], [113, -117], [113, -97],
    [109.5, -97], [109.5, -94.5], [90.5, -94.5], [87, -97],
    [87, -117], [90.5, -117], [90.5, -119], [67, -119],
  ];
  b.solid(FLOOR, hallSlab(HALL, HALL_FLOOR, 0.4, [cut]));
  b.solid(FLOOR, hallSlab(BASIN, BASIN_FLOOR, 0.54));
  // The deck's edge round the pit: a steel channel with a worn nosing. The slab itself draws none.
  cut.forEach(([x, z], i) => {
    const [x2, z2] = cut[(i + 1) % cut.length]!;
    if (x === x2 && (x === 67 || x === 140)) return; // the channel's ramps run in here
    beam(b, [x, HALL_FLOOR - 0.215, z], [x2, HALL_FLOOR - 0.215, z2], 0.07, 0.4, DARK);
    beam(b, [x, HALL_FLOOR - 0.04, z], [x2, HALL_FLOOR - 0.04, z2], 0.1, 0.055, STEEL);
  });

  for (const [a, end] of [WEST_RAMP, EAST_RAMP, CHANNEL_RAMP]) {
    const width = a === CHANNEL_RAMP[0] ? 4 : 3.5;
    b.ramp(a, end, width, FLOOR, 0.36, false, STEEL);
    b.physics.fillUnderRamp(a, end, width);
    // Channel stringers carry each slab's edges; they stop short of the foot and the head, and below the tread.
    const dx = end[0] - a[0], dz = end[2] - a[2], run = Math.hypot(dx, dz);
    for (const side of [-1, 1]) {
      const at = (t: number): V3 => [a[0] + dx * t - side * dz / run * (width / 2 + 0.03),
        a[1] + (end[1] - a[1]) * t - 0.27, a[2] + dz * t + side * dx / run * (width / 2 + 0.03)];
      beam(b, at(0.06), at(0.985), 0.1, 0.42, DARK);
      // The outboard ramps already meet the basin walls. Leave the low approaches and the
      // side entries at the second visit's ice level clear.
      if (side === 1 || a === CHANNEL_RAMP[0]) {
        const edge = (t: number): V3 => [a[0] + dx * t - side * dz / run * (width / 2 - 0.035),
          THREE.MathUtils.lerp(a[1], end[1], t), a[2] + dz * t + side * dx / run * (width / 2 - 0.035)];
        guardrail(b, edge((BASIN_ICE + 0.65 - a[1]) / (end[1] - a[1])), edge(1), true);
      }
    }
  }

  for (let i = 0; i < BASIN.length; i++) {
    const [x, z] = BASIN[i], [x2, z2] = BASIN[(i + 1) % BASIN.length];
    if (i === 0) continue;
    const h = HALL_FLOOR - BASIN_FLOOR - 0.4;
    beam(b, [x, BASIN_FLOOR + h / 2, z], [x2, BASIN_FLOOR + h / 2, z2], 0.13, h, HULL, true);
  }
  // The sill wall runs the full width of the mouth, under the channel ramp too: the space below the ramp's top
  // is closed, with nothing behind it but the void under the channel floor. It tucks under the channel floor's
  // edge and stands 2 cm proud of its face, so no face of the two shares a plane.
  b.box([89.45, BASIN_FLOOR, -119.12], [110.55, CHANNEL_FLOOR - 0.02, -118.98], HULL);
  const [x0, x1, x2, x3] = CHANNEL_X;
  b.box([x1, CHANNEL_FLOOR - 0.4, -123], [x2, CHANNEL_FLOOR, -119], FLOOR);
  b.ramp([x1, CHANNEL_FLOOR, CHANNEL_Z], [x0, HALL_FLOOR, CHANNEL_Z], 4, FLOOR, 0.3, false);
  b.ramp([x2, CHANNEL_FLOOR, CHANNEL_Z], [x3, HALL_FLOOR, CHANNEL_Z], 4, FLOOR, 0.3, false);
  b.box([127.4, CHANNEL_FLOOR - 0.35, -128], [130.6, CHANNEL_FLOOR, -122.98], FLOOR);
  b.data.triggers.push({ id: 'secret_tower-channel', min: [127.4, CHANNEL_FLOOR, -128], max: [130.6, CHANNEL_FLOOR + 2.6, -125], once: true });
  b.data.pickups.push({ kind: 'cells', pos: [SECRET[0], SECRET[1] + 0.28, SECRET[2]], amount: 25 });
  b.data.pickups.push({ kind: `card_${HALL_CARD}`, pos: HALL_CARD_POS });
  for (const [a, end] of GRATES) {
    grateSpan(b, [a, HALL_FLOOR, -123], [end, HALL_FLOOR, -123],
      [a, HALL_FLOOR, -119], [end, HALL_FLOOR, -119], false);
    b.physics_box([(a + end) / 2, HALL_FLOOR - 0.085, CHANNEL_Z], [(end - a) / 2, 0.085, 2]);
    b.surface([a, HALL_FLOOR - 0.15, -123], [end, HALL_FLOOR, -119], 'grate');
    for (const x of [a + 0.045, end - 0.045]) {
      guardrail(b, [x, HALL_FLOOR, -123], [x, HALL_FLOOR, -119], true);
    }
  }
  for (const [a, end] of [[71.5, 86.8], [123.18, 137]]) {
    guardrail(b, [a, HALL_FLOOR, CHANNEL_Z + 2.18], [end, HALL_FLOOR, CHANNEL_Z + 2.18], true);
  }
  finishChannel(b);
  finishBasin(b);
  for (const [a, end] of [[91, 98], [102, 108.8]]) {
    const x = (a + end) / 2;
    guardrail(b, [a, HALL_FLOOR, -94.43], [end, HALL_FLOOR, -94.43], true);
    hallGrowStrip(b, new THREE.BoxGeometry(end - a, 0.06, 0.09).translate(x, HALL_FLOOR - 0.13, -94.48), x, 0.72);
  }
}

function deck(b: LevelBuilder) {
  const w = 2.5;
  const offsets = (sign: number): Plan => DECK.map(([x, z], i) => {
    const prev = DECK[Math.max(0, i - 1)], next = DECK[Math.min(DECK.length - 1, i + 1)];
    const dx = next[0] - prev[0], dz = next[1] - prev[1], l = Math.hypot(dx, dz);
    return [x - w * sign * dz / l, z + w * sign * dx / l];
  });
  const near = offsets(-1), far = offsets(1);
  // Both stairs cut diagonally into the deck. Each arrives through a plated landing that leaves its
  // flight open until the last tread, where the player walks straight onto the landing: the west one
  // in the middle of the west run, the east one in the last bay.
  const atZ = (a: Plan[number], end: Plan[number], z: number): Plan[number] =>
    [THREE.MathUtils.lerp(a[0], end[0], (z - a[1]) / (end[1] - a[1])), z];
  const [n0, n1] = WEST_LANDING.map((z) => atZ(near[1], near[2], z));
  const [f0, f1] = WEST_LANDING.map((z) => atZ(far[1], far[2], z));
  b.physics.addStaticTrimesh(hallSlab([near[0], near[1], n0, f0, far[1], far[0]], TENDING_DECK, 0.65));
  b.physics.addStaticTrimesh(hallSlab([n1, ...near.slice(2, -1), ...far.slice(2, -1).reverse(), f1], TENDING_DECK, 0.65));
  const deckPoint = ([x, z]: [number, number]): V3 => [x, TENDING_DECK, z];
  const rail = (a: Plan[number], end: Plan[number]) => guardrail(b, deckPoint(a), deckPoint(end), true);
  const left = BRIDGE_X - BRIDGE_WIDTH / 2, right = BRIDGE_X + BRIDGE_WIDTH / 2;
  const y = TENDING_DECK;
  for (let i = 1; i < near.length; i++) {
    const a = deckPoint(near[i - 1]), end = deckPoint(near[i]);
    const c = deckPoint(far[i - 1]), d = deckPoint(far[i]);
    if (i === near.length - 1) stairLanding(b, [near[i - 1], near[i], far[i], far[i - 1]], EAST_STAIR);
    else if (i === 2) {
      grateSpan(b, a, deckPoint(n0), c, deckPoint(f0));
      stairLanding(b, [n0, n1, f1, f0], WEST_STAIR);
      grateSpan(b, deckPoint(n1), end, deckPoint(f1), d);
    } else grateSpan(b, a, end, c, d);
    const last = near.length - 1;
    if (i === last) {
      // Extend the east landing to the gable. The two rails turn onto its shoulders at the deck edge.
      const northZ = HEADER_Z - 2.4, southZ = HEADER_Z + 2.4;
      const north = atZ(near[i - 1], near[i], northZ), south = atZ(near[i - 1], near[i], southZ);
      const gableNorth: Plan[number] = [144, northZ], gableSouth: Plan[number] = [144, southZ];
      b.solid(FLOOR, hallSlab([north, south, gableSouth, gableNorth], y, 0.64));
      rail(near[i - 1], north); rail(north, gableNorth);
      rail(gableSouth, south); rail(south, near[i]);
    } else rail(near[i - 1], near[i]);

    if (i === 2) {
      rail(far[i - 1], f0);
      rail(f1, far[i]);
    } else if (i === 5) {
      // Match the bridge's full opening, including room to turn onto it from either direction.
      const [a, end] = [far[i - 1], far[i]];
      const atX = (x: number): Plan[number] => [x, THREE.MathUtils.lerp(a[1], end[1], (x - a[0]) / (end[0] - a[0]))];
      rail(a, atX(left));
      rail(atX(right), end);
    } else if (i !== last) rail(far[i - 1], far[i]);
    if (i === last) rail(far[i], near[i]);
  }
  for (const [a, end] of [WEST_STAIR, EAST_STAIR]) {
    b.ramp(a, end, 3.8, null, 0.38, false, false);
    b.physics.fillUnderRamp(a, end, 3.8);
    // The flight uses a continuous collision plane. The treads tell the player they're running up steps.
    const [x, y, z] = a, dx = end[0] - x, dz = end[2] - z, steps = 24;
    const yaw = Math.atan2(dx, dz), run = Math.hypot(dx, dz);
    // The flush landing plate makes the turn space visible at the foot of the flight.
    const apron: Plan = [[-2.08, 0], [-2.08, -2.65], [-1.75, -2.98], [1.75, -2.98], [2.08, -2.65], [2.08, 0]]
      .map(([side, along]) => [x + (dz * side + dx * along) / run, z + (-dx * side + dz * along) / run]);
    b.geo(FLOOR, hallSlab(apron, y + 0.012, 0.016));
    const treadDepth = run / steps;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const position: V3 = [x + dx * t, y + (end[1] - y) * t - 0.099, z + dz * t];
      box(b, STEEL, [3.82, 0.19, treadDepth + 0.017], position, 0.012, yaw);
      box(b, FLOOR, [3.62, 0.024, treadDepth * 0.76], [position[0], position[1] + 0.101,
        position[2]], 0, yaw);
    }
    for (const side of [-1.94, 1.94]) {
      const sx = dz / run * side, sz = -dx / run * side;
      const start: V3 = [x + sx, y, z + sz], finish: V3 = [end[0] + sx, end[1], end[2] + sz];
      beam(b, [start[0], start[1] - 0.27, start[2]], [finish[0], finish[1] - 0.27, finish[2]], 0.16, 0.41, DARK);
      beam(b, [start[0], start[1] - 0.36, start[2]], [finish[0], finish[1] - 0.36, finish[2]], 0.20, 0.10, STEEL);
    }
  }

  const westJamb: Plan[number] = [64.76, -90.3], eastJamb: Plan[number] = [69.24, -90.3];
  b.solid(FLOOR, hallSlab([near[0], far[0], eastJamb, westJamb], y, 0.64));
  rail(near[0], westJamb);
  rail(far[0], eastJamb);
  b.physics_box([BRIDGE_X, y - 0.33, -112.6], [BRIDGE_WIDTH / 2, 0.33, 21.6]);
  b.surface([left, y - 0.66, -134.2], [right, y, -91], 'grate');
  grateSpan(b, [left, y, -132.6], [left, y, -91.08], [right, y, -132.6], [right, y, -91.08]);
  b.solid(FLOOR, hallSlab([[left, -91.02], [right, -91.02], [105.2, -87.8], [105.2, -82.74],
    [94.8, -82.74], [94.8, -87.8]], TENDING_DECK, 0.65));
  for (const x of [left, right]) {
    guardrail(b, [x, y, -132.54], [x, y, -91.08], true);
    const side = x < BRIDGE_X ? 1 : -1;
    for (const z of BRIDGE_MARKERS) {
      // Amber is for the way on: a caged lantern on a bracket off the rail.
      box(b, DARK, [0.26, 0.03, 0.2], [x - side * 0.12, y + 0.9, z], 0.01);
      box(b, DARK, [0.05, 0.16, 0.05], [x - side * 0.03, y + 0.82, z], 0.01);
      lantern({ color: AMBER, strength: 5, frost: 0.3, lamp: x === left || z === BRIDGE_MARKERS[3] ? [13, 7] : undefined }, 0.32).place(b, [x - side * 0.15, y + 0.915, z]);
    }
    const outer = x < BRIDGE_X ? 94.8 : 105.2;
    guardrail(b, [x, y, -91.08], [outer, y, -87.75], true);
    guardrail(b, [outer, y, -87.75], [outer, y, -83.18], true);
  }
  box(b, FLOOR, [BRIDGE_WIDTH, 0.16, 1.62], [BRIDGE_X, y - 0.082, -133.40]);
  box(b, FLOOR, [BRIDGE_WIDTH, 0.17, 0.24], [BRIDGE_X, y - 0.087, -91.07]);
  // Under-deck lights hang level with the bottom of the trusses.
  for (const [x, z, mount, run] of DECK_LIGHTS) {
    lightFixture(b, { at: [x, TENDING_DECK - mount, z], drop: 0.6 - mount, face: [0, -1, 0],
      along: run === 'x' ? [1, 0, 0] : [0, 0, 1], size: [1.5, 0.16],
      emit: (g) => b.glow(g, COLD, 1.5), lamp: [COLD, x === 64 ? 13 : 31, 13] });
  }
}

/** A plated deck bay with a stair arriving through it: the plate stops at the flight's sides and resumes past its
 * last tread. A rail guards the opening where the flight has dropped half a metre below the deck. */
function stairLanding(b: LevelBuilder, bay: Plan, [start, end]: [V3, V3]) {
  const dx = end[0] - start[0], dz = end[2] - start[2], run = Math.hypot(dx, dz), climb = (end[1] - start[1]) / run;
  const advance = ([x, z]: [number, number]) => (dx * (x - end[0]) + dz * (z - end[2])) / run + 0.22;
  const across = ([x, z]: [number, number]) => (dz * (x - end[0]) - dx * (z - end[2])) / run;
  function clip(poly: Plan, distance: (p: [number, number]) => number): Plan {
    return poly.flatMap((a, i) => {
      const c = poly[(i + 1) % poly.length], da = distance(a), dc = distance(c);
      if ((da < 0) === (dc < 0)) return da < 0 ? [] : [a];
      const t = da / (da - dc);
      const crossing: [number, number] = [THREE.MathUtils.lerp(a[0], c[0], t), THREE.MathUtils.lerp(a[1], c[1], t)];
      return da < 0 ? [crossing] : [a, crossing];
    });
  }
  const below = clip(bay, (p) => -advance(p));
  const notched = [clip(bay, advance), clip(below, (p) => across(p) - 2.03), clip(below, (p) => -across(p) - 2.03)];
  for (const polygon of notched) if (polygon.length >= 3) b.solid(FLOOR, hallSlab(polygon, TENDING_DECK, 0.24));
  const end2 = (along: number, side: number, out: number): [number, number] =>
    [end[0] + (dx * along + dz * side * out) / run, end[2] + (dz * along - dx * side * out) / run];
  const [p, q] = [bay[2], bay[3]];
  const lip = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const at = ([x, z]: [number, number]): V3 => [x, TENDING_DECK, z];
  const lipAt = (t: number): [number, number] => [THREE.MathUtils.lerp(p[0], q[0], t), THREE.MathUtils.lerp(p[1], q[1], t)];
  // How far along the flight's own line (measured from its last tread) each side meets the lip, and where on the lip.
  const meets = (side: number, out: number) => {
    const [ox, oz] = end2(0, side, out), ux = dx / run, uz = dz / run, lx = q[0] - p[0], lz = q[1] - p[1];
    const det = ux * lz - uz * lx, rx = p[0] - ox, rz = p[1] - oz;
    return { along: (rx * lz - rz * lx) / det, t: (rx * uz - rz * ux) / det };
  };
  // The flight meets the lip at an angle, so one side runs in under the deck and the other stops short of it. Nothing
  // may stand between a side's rail and the walkway: each flight rail hands over to the deck's rail at the lip.
  const cuts: number[] = [];
  for (const side of [-1, 1]) {
    const { along, t } = meets(side, 1.94);
    cuts.push(THREE.MathUtils.clamp(t, 0, 1));
    const stop = Math.min(along, 0), foot = end2(-run, side, 1.94), head = end2(stop, side, 1.94);
    guardrail(b, [foot[0], start[1], foot[1]], [head[0], end[1] + stop * climb, head[1]], true);
    if (along > 0.05) {
      // This side stops short: a plate fills the corner out to the flight, and its edge carries the rail on.
      const corner = end2(-0.2, side, 2.03), reach = lipAt(meets(side, 2.03).t);
      const [cx, cz] = end2(-0.2, -side, 2.03);
      const [lx, lz] = [q[0] - p[0], q[1] - p[1]], ex = cx - corner[0], ez = cz - corner[1];
      const s = ((p[0] - corner[0]) * lz - (p[1] - corner[1]) * lx) / (ex * lz - ez * lx);
      b.solid(FLOOR, hallSlab([corner, [corner[0] + ex * s, corner[1] + ez * s], reach], TENDING_DECK, 0.24));
      if (along > 0.3) guardrail(b, at(end2(0, side, 1.94)), at(lipAt(t)), true);
    } else if (along < -0.5 / climb - 0.4) {
      // This side runs in under the deck: guard the well until the flight is within a step or two of the deck.
      guardrail(b, at(end2(along, side, 2.08)), at(end2(-0.5 / climb, side, 2.08)), true);
    }
  }
  cuts.sort((a, c) => a - c);
  for (const [from, to] of [[0, cuts[0]], [cuts[1], 1]]) if ((to - from) * lip > 0.15) guardrail(b, at(lipAt(from)), at(lipAt(to)), true);
}

function drumAndExits(b: LevelBuilder) {
  buildSilverWall(b);
  buildGardenApproach(b);
  b.doorFrame([143.28, TENDING_DECK, HEADER_Z], 'z', HEADER_PORTAL.w, HEADER_PORTAL.h, COLD, 1.3);
  b.data.doors.push({ id: HEADER_DOOR, pos: [143.28, TENDING_DECK + HEADER_PORTAL.h / 2, HEADER_Z],
    size: [0.3, HEADER_PORTAL.h, HEADER_PORTAL.w], axis: 'z', card: HALL_CARD, lockedUntil: TOWER_EXITS_OPEN });
  const [jx, jy, jz] = LANE_HALL_ENTRY, { w, h } = LANE_HALL_PORTAL;
  b.doorFrame(LANE_HALL_ENTRY, 'x', w, h, COLD, 1.3);
  b.data.doors.push({ id: JACKET_HALL_DOOR, pos: [jx, jy + h / 2, jz], size: [w, h, 0.3], axis: 'x', card: HALL_CARD, lockedUntil: TOWER_EXITS_OPEN });
  // The bulkhead behind the frame, cut to the doorway.
  // It stands tall enough to back the leaf when that slides up.
  const backing = TENDING_DECK + 6.9;
  for (const [x0, x1, y0] of [[64.54, jx - w / 2, 0], [jx + w / 2, 69.9, 0], [jx - w / 2, jx + w / 2, h]]) {
    b.box([x0, TENDING_DECK + y0, -90.45], [x1, backing, -90.15], HULL);
  }
  for (const x of [64.62, 69.82]) b.box([x - 0.13, TENDING_DECK, -90.62], [x + 0.13, backing + 0.1, -90.08], STEEL);
  b.box([64.49, backing, -90.64], [69.95, backing + 0.2, -90.06], STEEL);
}

function towerHull(b: LevelBuilder, x: number, y: number, z: number, h: number) {
  b.physics.addStaticHull(new Float32Array(Array.from({ length: 8 }, (_, i) => {
    const a = i * Math.PI / 4, px = x + 1.75 * Math.cos(a), pz = z + 1.75 * Math.sin(a);
    return [px, y - 0.02, pz, px, y + h, pz];
  }).flat()));
}

function bay(b: LevelBuilder, garden: GardenPlanter) {
  const plan: Plan = [[76, -139], [78, -152], [118, -152], [121, -139]];
  b.shell(plan, HALL_FLOOR - 2, {
    wall: DARK, floor: FLOOR, ceil: HULL, ceilAt: () => HALL_FLOOR + 25, res: 3, conduit: false,
    // Open to the floor: below the glazing the hall's own dressed wall is the divider.
    open: [{ at: [98, -139], w: 43.8, h: 30.5, y0: 0 }],
  });
  for (const [row, z] of [-143, -149].entries()) for (let i = 0; i < 5; i++) {
    distantGrowTower(b, garden, [81 + 8 * i + row * 1.8, HALL_FLOOR - 2, z], 14 + ((i * 3 + row * 4) % 9), 60 + row * 5 + i);
  }
  const glass = b.derive('tower-partition', 'steel', () => new THREE.MeshStandardMaterial({
    color: 0xc1cfd2, transparent: true, opacity: 0.13, roughness: 0.2, metalness: 0.3, depthWrite: false,
  }));
  b.box([76.1, HALL_FLOOR + 4, -139.06], [120, HALL_FLOOR + 25.9, -138.98], glass);
  for (let x = 76.1; x <= 120; x += 5.48) {
    b.box([x - 0.15, HALL_FLOOR + 4, -139.22], [x + 0.15, HALL_FLOOR + 26.2, -138.82], STEEL, false);
  }
  // The bay's grow bars are bare emitters. Their lamps sit on the bars.
  hallGrowStrip(b, new THREE.BoxGeometry(41.5, 0.15, 0.09).translate(98, HALL_FLOOR + 22.6, -142), 98, 1.65);
  b.lamp([96, HALL_FLOOR + 22.45, -142], COLD, 160, 31);
  hallGrowStrip(b, new THREE.BoxGeometry(37.5, 0.17, 0.14).translate(99, HALL_FLOOR + 7.5, -151.6), 99, 1.1);
  b.lamp([106, HALL_FLOOR + 7.5, -151.45], COLD, 135, 27);
}

export const buildTowerHall = (b: LevelBuilder) => hallSkin(b, towerRoof, () => build(b));
function build(b: LevelBuilder) {
  for (const [name, color, metalness, roughness] of [
    [HULL, 0x464d53, 0.30, 0.8], [DARK, 0x202529, 0.32, 0.77],
    [STEEL, 0x687077, 0.45, 0.60], [SILVER, 0xb2b9c1, 0.52, 0.47],
  ] as const) {
    b.derive(name, 'steel', () => new THREE.MeshStandardMaterial({ color, metalness, roughness }));
  }
  b.derive(FLOOR, 'steel', () => towerFloorMaterial(stationMats(), towerRoof));
  b.data.zones.push({
    id: TOWER_TRANSFER, name: 'TOWER TRANSFER', quiet: true, min: [52.71, HALL_FLOOR - 0.08, -101.5], max: [60, HALL_FLOOR + 3.3, -85],
    checkpoint: [56.6, HALL_FLOOR, -87.2], yaw: -Math.PI / 2, sees: [`${NURSERY}@${TOWER_SHUTTER}`, TOWER_HALL],
    reverb: 'corridor', fog: 0x2a3a3c, fogDensity: 0.024, exposure: 1.5, amb: 0.8, cold: 1,
  }, {
    id: TOWER_HALL, name: 'TOWER HALL', min: [60, BASIN_FLOOR - 1, -153], max: [144.7, towerRoof(100, -111) + 0.2, -82],
    checkpoint: [62.2, HALL_FLOOR, -99.4], yaw: -Math.PI / 2, sees: [TOWER_TRANSFER, `${GARDEN_AIRLOCK.zone}@${GARDEN_DOOR}`, `${HEADER}@${HEADER_DOOR}`, `${JACKET_LANE}@${JACKET_HALL_DOOR}`],
    reverb: 'hall', ...HALL_AIR,
  });
  passage(b);
  b.shell(HALL, HALL_FLOOR, {
    wall: HULL, floor: FLOOR, ceil: HULL, ceilAt: towerRoof, noFloor: true, concave: true, conduit: false, res: 2.5,
    open: [
      { at: [60, -99.4], w: 4, h: 3.17 },
      { at: [98, -139], w: 43.8, h: 22.1, y0: 4 },
      HEADER_PORTAL,
      HULL_OPENING,
      { at: [GARDEN_PORTAL.x, GARDEN_Z], w: GARDEN_PORTAL.w, h: GARDEN_PORTAL.top - GARDEN_PORTAL.sill, y0: GARDEN_PORTAL.sill - HALL_FLOOR },
    ],
  });
  floorAndBasin(b);
  // The Jacket Lane's box covers the pocket beside the drum, so the hall keeps its own walls there.
  b.claim(TOWER_HALL, () => {
    deck(b);
    drumAndExits(b);
    buildWalls(b, towerRoof);
  });
  finishVault(b, towerRoof);
  growTowerMaterials(b);
  const garden = new GardenPlanter(77, CROP_TINT);
  b.claim(TOWER_HALL, () => bay(b, garden));
  TOWERS.forEach(([x, z, h], i) => {
    towerHull(b, x, towerFoot(i), z, h);
    b.claim(TOWER_HALL, () => growTower(b, garden, hallTower(i)));
  });
  b.claim(TOWER_HALL, () => dressTowerHall(b, garden));
  b.claim(TOWER_HALL, () => lateIce(b, towerRoof));
  b.foliage({ pos: [100, HALL_FLOOR, -116], garden: garden.plants, frozen: 0.42, cap: CROP_CAP });
  for (const [a, end] of towerGrips.links) {
    const from = towerGrips.grips[a], to = towerGrips.grips[end];
    beam(b, from, to, 0.12, 0.11, DARK);
  }
  TOWERS.forEach(([x, z], i) => {
    for (const height of [10, 16]) {
      const y = HALL_FLOOR + height;
      if (height === 16 && ![1, 2, 3, 4, 7, 8].includes(i)) continue;
      for (const dx of [-2.42, 2.42]) for (const dz of [-2.42, 2.42]) {
        const anchor = 0.505;
        const inner: V3 = [x + dx * anchor, y + 0.85, z + dz * anchor];
        const outer: V3 = [x + dx * 0.72, y + 0.45, z + dz * 0.72];
        b.geo(DARK, rod(inner, [x + dx, y + 0.08, z + dz], 0.075, 6));
        if ((i + (dx === dz ? 1 : 0)) % 3 === 0) hallIceCluster(b,
          [inner[0], inner[1] - 0.09, inner[2]], outer, 300 + i * 13 + height + dx * dz, 0.44);
      }
    }
  });
  // A handhold is bare rail between two pale collars, so the Harvester's fingers close on the bar. Where beams meet, a block.
  towerGrips.grips.forEach((at, i) => {
    const [x, y, z] = at, [p, q, more] = towerGrips.neighbors[i].map((n) => new THREE.Vector3(...towerGrips.grips[n]).sub(new THREE.Vector3(...at)).normalize());
    if (!p || !q || more || p.dot(q) > -0.99) { b.geo(SILVER, new THREE.BoxGeometry(0.255, 0.10, 0.255).translate(x, y, z)); return; }
    const turn = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), p));
    for (const end of [-0.19, 0.19]) b.geo(SILVER, new THREE.BoxGeometry(0.17, 0.16, 0.05).translate(0, 0, end).applyMatrix4(turn).translate(x, y, z));
  });
  for (const [i, [x, z]] of [[90, -129], [108, -127], [117, -111], [85, -112]].entries()) {
    b.waterFlow({ kind: 'mist', from: [x - 5, HALL_FLOOR + 21.9, z], to: [x + 6, HALL_FLOOR + 23.9, z - 3],
      width: 7.6, tint: 0xb3c7cb, opacity: 0.51, phase: i * 1.71, mistBatch: 'Tower crown mist' });
  }
  for (const [i, z] of [-114, -105, -98].entries()) {
    b.waterFlow({ kind: 'mist', from: [90.5, BASIN_FLOOR + 0.21, z], to: [109.5, BASIN_FLOOR + 0.62, z + 1],
      width: 2.7, tint: 0xafc5cc, opacity: 0.61, phase: 1.1 + i * 1.43, mistBatch: 'Basin mist' });
  }
  // Wall lights in the pit: one on the channel's sill wall, one on the south wall's panelling.
  for (const [x, y, z, facing] of [[95, BASIN_FLOOR + 3.75, -118.85, 1], [107.5, BASIN_FLOOR + 3.9, -94.62, -1]]) {
    lightFixture(b, { at: [x, y, z], face: [0, 0, facing], along: [1, 0, 0], size: [1.2, 0.12],
      emit: (g) => hallGrowStrip(b, g, x, 1.5), lamp: [COLD, 44, 19] });
  }
  for (const pos of [[91, BASIN_FLOOR + 0.8, -102], [113, HALL_FLOOR + 10, -126], [72, HALL_FLOOR + 4, -101]] as V3[]) {
    b.data.sounds.push({ kind: 'ice', pos });
  }
  hullMonitor(b, 60.55, HALL_FLOOR + 1.65, -102.55, Math.PI / 2, 0.94, 'DECK 3');
}

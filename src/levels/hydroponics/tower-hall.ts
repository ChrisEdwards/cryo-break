import * as THREE from 'three';
import { hullMonitor } from '../../game/furniture';
import { type LevelBuilder, type V3 } from '../../game/level';
import type { FoliagePlanting } from '../../render/foliage';
import { at, cyl, rod } from '../../render/models';
import { distantGrowTower, finishedGrowTower, growTowerMaterials, hallGrowStrip } from './grow-tower';
import { NURSERY, TOWER_OPENING, TOWER_SILL, TOWER_X, TOWER_Z } from './nursery';
import {
  BASIN, BASIN_FLOOR, BRIDGE_WIDTH, BRIDGE_X, CHANNEL_FLOOR, CHANNEL_RAMP, CHANNEL_X, CHANNEL_Z,
  DECK, DRUM, EAST_RAMP, EAST_STAIR, GARDEN_Z, GRATES, HALL, HALL_ENTRY, HALL_FLOOR,
  SECRET, TENDING_DECK, TOWER_HALL, TOWER_SHUTTER, TOWER_TRANSFER, TOWERS, WEST_RAMP, WEST_STAIR, towerFoot, type Plan,
} from './tower-layout';
import { towerGrips } from './tower-rails';

const HULL = 'tower-shell', FLOOR = 'tower-floor', STEEL = 'tower-steel', SILVER = 'tower-silver';
const DARK = 'tower-dark', JADE = 'tower-jade', WALK = 'tower-walk';
const COLD = 0x9cf2cc, AMBER = 0xffba67;

function outline(path: THREE.Path, points: Plan) {
  points.forEach(([x, z], i) => i ? path.lineTo(x, -z) : path.moveTo(x, -z));
  path.closePath();
}

export function hallSlab(points: Plan, y: number, depth: number, holes: Plan[] = []) {
  const shape = new THREE.Shape();
  outline(shape, points);
  shape.holes = holes.map((points) => {
    const hole = new THREE.Path();
    outline(hole, points);
    return hole;
  });
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y - depth, 0);
}

function beam(b: LevelBuilder, a: V3, end: V3, width: number, depth: number, material: string, solid = false) {
  const start = new THREE.Vector3(...a), finish = new THREE.Vector3(...end);
  const line = finish.clone().sub(start);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(start, finish, new THREE.Vector3(0, 1, 0)));
  const mid = start.addScaledVector(line, 0.5);
  const geometry = new THREE.BoxGeometry(width, depth, line.length()).applyQuaternion(q).translate(mid.x, mid.y, mid.z);
  b.geo(material, geometry);
  if (solid) b.physics.addStaticBox(mid, new THREE.Vector3(width / 2, depth / 2, line.length() / 2), q);
}

const roof = (_x: number, z: number) =>
  HALL_FLOOR + 22 + 12 * Math.sin(Math.PI * THREE.MathUtils.clamp((z + 139) / 56, 0, 1)) ** 0.86;

function vault(b: LevelBuilder) {
  // Each rib is one continuous arch from its springing at the north wall to the curved south wall.
  for (const x of [65, 74, 84, 95, 106, 117, 128, 138]) {
    const cuts = HALL.flatMap(([ax, az], i) => {
      const [bx, bz] = HALL[(i + 1) % HALL.length];
      return (ax > x) !== (bx > x) ? [THREE.MathUtils.lerp(az, bz, (x - ax) / (bx - ax))] : [];
    });
    const n = Math.min(...cuts), s = Math.max(...cuts);
    const sections = 20;
    const points: V3[] = Array.from({ length: sections + 1 }, (_, i) => {
      const z = THREE.MathUtils.lerp(n, s, i / sections);
      return [x, roof(x, z) - 0.42, z];
    });
    for (let i = 1; i < points.length; i++) {
      beam(b, points[i - 1], points[i], 1.06, 1.15, STEEL);
    }
    for (const z of [n + 0.18, s - 0.18]) {
      b.geo(DARK, new THREE.BoxGeometry(1.45, 9.5, 0.75).translate(x, roof(x, z) - 4.9, z));
    }
  }
}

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
  b.box([TOWER_X - 0.02, HALL_FLOOR - 0.4, TOWER_Z - 1.61], [53.25, TOWER_SILL, TOWER_Z + 1.61], WALK);
  b.ramp([53.7, HALL_FLOOR, TOWER_Z], [53.25, TOWER_SILL, TOWER_Z], 3.22, WALK, 0.16, false, false);
  for (const [x, z] of [[56.9, -87.4], [57.4, -98.2]]) {
    b.glow(new THREE.BoxGeometry(0.8, 0.04, 0.11).translate(x, HALL_FLOOR + 3.1, z), COLD, 0.95);
    b.lamp([x, HALL_FLOOR + 2.95, z], COLD, 6, 5);
  }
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

  for (const [a, end] of [WEST_RAMP, EAST_RAMP, CHANNEL_RAMP]) {
    b.ramp(a, end, a === CHANNEL_RAMP[0] ? 4 : 3.5, WALK, 0.36, false);
  }

  for (let i = 0; i < BASIN.length; i++) {
    const [x, z] = BASIN[i], [x2, z2] = BASIN[(i + 1) % BASIN.length];
    if (i === 0) continue;
    const h = HALL_FLOOR - BASIN_FLOOR - 0.4;
    beam(b, [x, BASIN_FLOOR + h / 2, z], [x2, BASIN_FLOOR + h / 2, z2], 0.13, h, HULL, true);
  }
  for (const [a, end] of [[89.45, 98], [102, 110.55]]) {
    b.box([a, BASIN_FLOOR, -119.12], [end, CHANNEL_FLOOR, -119], HULL);
    b.box([a, CHANNEL_FLOOR, -119.12], [end, HALL_FLOOR - 0.4, -119], DARK, false);
    // Leave the mouth physically open above the channel, and the floor edge readable above the drops.
  }
  const [x0, x1, x2, x3] = CHANNEL_X;
  b.box([x1, CHANNEL_FLOOR - 0.4, -123], [x2, CHANNEL_FLOOR, -119], FLOOR);
  b.ramp([x1, CHANNEL_FLOOR, CHANNEL_Z], [x0, HALL_FLOOR, CHANNEL_Z], 4, WALK, 0.3, false);
  b.ramp([x2, CHANNEL_FLOOR, CHANNEL_Z], [x3, HALL_FLOOR, CHANNEL_Z], 4, WALK, 0.3, false);
  for (const [a, end] of [[x0, 127.4], [130.6, x3]]) b.box([a, CHANNEL_FLOOR - 0.4, -123.18], [end, HALL_FLOOR - 0.395, -123], HULL);
  for (const [a, end] of [[x0, 89.5], [110.5, x3]]) b.box([a, CHANNEL_FLOOR - 0.4, -119], [end, HALL_FLOOR - 0.395, -118.85], HULL);
  b.box([127.4, CHANNEL_FLOOR - 0.35, -128], [130.6, CHANNEL_FLOOR, -122.98], FLOOR);
  b.box([127.2, CHANNEL_FLOOR, -128], [127.4, HALL_FLOOR - 0.395, -123.18], HULL);
  b.box([130.6, CHANNEL_FLOOR, -128], [130.8, HALL_FLOOR - 0.395, -123.18], HULL);
  b.box([127.4, CHANNEL_FLOOR, -128.2], [130.6, HALL_FLOOR - 0.395, -128], HULL);
  b.data.triggers.push({ id: 'secret_tower-channel', min: [127.4, CHANNEL_FLOOR, -128], max: [130.6, CHANNEL_FLOOR + 2.6, -125], once: true });
  b.data.pickups.push({ kind: 'cells', pos: [SECRET[0], SECRET[1] + 0.28, SECRET[2]], amount: 25 });
  for (const [a, end] of GRATES) {
    for (let x = a + 0.075; x < end; x += 0.235) {
      b.box([x - 0.06, HALL_FLOOR - 0.15, -123], [x + 0.06, HALL_FLOOR, -119], STEEL, false);
    }
    b.physics_box([(a + end) / 2, HALL_FLOOR - 0.085, CHANNEL_Z], [(end - a) / 2, 0.085, 2]);
  }
  stairLandingRails(b);
  for (const [a, end] of [[91, 98], [102, 108.8]]) {
    const x = (a + end) / 2;
    hallGrowStrip(b, new THREE.BoxGeometry(end - a, 0.06, 0.09).translate(x, HALL_FLOOR - 0.13, -94.48), x, 0.72);
  }
}

function stairLandingRails(b: LevelBuilder) {
  // Guard the open channel behind each landing, with the grate crossings outside the rails.
  const y = HALL_FLOOR, z = CHANNEL_Z + 2.18;
  for (const [a, end] of [[71.5, 86.8], [123.18, 137]]) {
    b.geo(SILVER, rod([a, y + 1.07, z], [end, y + 1.07, z], 0.045, 10));
    b.geo(STEEL, rod([a, y + 0.52, z], [end, y + 0.52, z], 0.032, 8));
    b.box([a, y + 0.03, z - 0.07], [end, y + 0.15, z - 0.02], STEEL, false);
    const bays = Math.ceil((end - a) / 2.1);
    for (let i = 0; i <= bays; i++) {
      const x = THREE.MathUtils.lerp(a + 0.07, end - 0.07, i / bays);
      b.box([x - 0.045, y + 0.041, z - 0.045], [x + 0.045, y + 1.04, z + 0.045], STEEL, false);
      b.box([x - 0.09, y - 0.012, z - 0.13], [x + 0.09, y + 0.041, z + 0.13], DARK, false);
    }
    b.physics_box([(a + end) / 2, y + 0.55, z], [(end - a) / 2, 0.55, 0.05]);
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
  b.solid(WALK, hallSlab([...near, ...far.reverse()], TENDING_DECK, 0.65));
  for (const [a, end] of [WEST_STAIR, EAST_STAIR]) {
    b.ramp(a, end, 3.8, WALK, 0.38, false, false);
    // The flight uses a continuous collision plane. The treads tell the player they're running up steps.
    const [x, y, z] = a, dx = end[0] - x, dz = end[2] - z, steps = 24;
    const yaw = Math.atan2(dx, dz), run = Math.hypot(dx, dz);
    // The flush landing plate makes the turn space visible at the foot of the flight.
    const apron: Plan = [[-2.08, 0], [-2.08, -2.65], [-1.75, -2.98], [1.75, -2.98], [2.08, -2.65], [2.08, 0]]
      .map(([side, along]) => [x + (dz * side + dx * along) / run, z + (-dx * side + dz * along) / run]);
    b.geo(WALK, hallSlab(apron, y + 0.012, 0.016));
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      b.geo(STEEL, at(new THREE.BoxGeometry(3.8, 0.22, run / steps),
        x + dx * t, y + (end[1] - y) * t - 0.10, z + dz * t, 0, yaw));
    }
  }

  b.box([139.62, TENDING_DECK - 0.64, -112.4], [143.83, TENDING_DECK, -107.6], WALK);
  b.box([65.22, TENDING_DECK - 0.64, -92.1], [69.2, TENDING_DECK, -90.3], WALK);
  b.box([64.54, TENDING_DECK, -90.45], [69.9, TENDING_DECK + 3.55, -90.15], HULL);
  const left = BRIDGE_X - BRIDGE_WIDTH / 2, right = BRIDGE_X + BRIDGE_WIDTH / 2;
  b.box([left, TENDING_DECK - 0.66, -134.2], [right, TENDING_DECK, -91], WALK);
  b.solid(WALK, hallSlab([[left, -91.02], [right, -91.02], [105.2, -87.8], [105.2, -82.74],
    [94.8, -82.74], [94.8, -87.8]], TENDING_DECK, 0.65));
  for (const x of [left, right]) {
    b.box([x - 0.07, TENDING_DECK - 0.4, -131.7], [x + 0.07, TENDING_DECK + 0.17, -91.08], SILVER, false);
    b.glow(new THREE.BoxGeometry(0.05, 0.035, 40.56).translate(x, TENDING_DECK + 0.18, -111.4), AMBER, 0.9);
  }
  for (const [x, z] of [[98.2, -126], [101.8, -126], [64, -101.5], [139, -107], [73, -128.5], [125, -132]]) {
    b.glow(new THREE.BoxGeometry(1.5, 0.045, 0.16).translate(x, TENDING_DECK - 0.73, z), COLD, 1.5);
    b.lamp([x, TENDING_DECK - 0.95, z], COLD, 31, 13);
  }
}

function door(b: LevelBuilder, [x, y, z]: V3, axis: 'x' | 'z', color: number, lit = false) {
  const w = lit ? 4.75 : 3.5, h = lit ? 4 : 3.05;
  const center: V3 = [x, y + h / 2, z];
  b.doorFrame([x, y, z], axis, w, h, color, lit ? 5 : 1.3);
  const size = axis === 'x' ? [w, h, 0.3] : [0.3, h, w];
  b.geo(lit ? DARK : STEEL, new THREE.BoxGeometry(...size).translate(...center));
  for (const sign of [-1, 1]) {
    const off = sign * w * 0.23;
    const dims = axis === 'x' ? [w * 0.44, h * 0.85, 0.39] : [0.39, h * 0.85, w * 0.44];
    b.geo(lit ? JADE : DARK, new THREE.BoxGeometry(...dims).translate(x + (axis === 'x' ? off : 0), center[1], z + (axis === 'z' ? off : 0)));
  }
}

function drumAndExits(b: LevelBuilder) {
  for (let i = 1; i < DRUM.length; i++) {
    const [x, z] = DRUM[i - 1], [x2, z2] = DRUM[i];
    // Offset towards the hall, in front of the backing shell.
    beam(b, [x, HALL_FLOOR + 10.6, z - 0.18], [x2, HALL_FLOOR + 10.6, z2 - 0.18], 0.49, 21.2, SILVER);
  }
  door(b, [100, TENDING_DECK, GARDEN_Z - 0.52], 'x', AMBER, true);
  door(b, [143.28, TENDING_DECK, -110], 'z', COLD);
  door(b, [67, TENDING_DECK, -90.7], 'x', COLD);
  b.lamp([100, TENDING_DECK + 4.1, GARDEN_Z - 2.35], AMBER, 210, 23);
  b.lamp([100, TENDING_DECK + 1.9, GARDEN_Z - 3.5], 0xffce89, 43, 11);
  b.geo(DARK, at(cyl(0.75, 20.2, 12), 108.4, HALL_FLOOR + 10.1, -84.55));
  b.geo(JADE, at(cyl(0.15, 10.9, 8), 107.18, TENDING_DECK + 5.85, -85.1));
  hallGrowStrip(b, new THREE.BoxGeometry(0.095, 10.25, 0.09).translate(107.18, TENDING_DECK + 5.65, -85.235), 107.18, 2.25);
  for (const y of [HALL_FLOOR + 1, TENDING_DECK + 0.4, TENDING_DECK + 5, TENDING_DECK + 10.5]) {
    b.geo(STEEL, at(cyl(0.86, 0.2, 12), 108.4, y, -84.55));
  }
}

function towerHull(b: LevelBuilder, x: number, y: number, z: number, h: number) {
  b.physics.addStaticHull(new Float32Array(Array.from({ length: 8 }, (_, i) => {
    const a = i * Math.PI / 4, px = x + 1.75 * Math.cos(a), pz = z + 1.75 * Math.sin(a);
    return [px, y - 0.02, pz, px, y + h, pz];
  }).flat()));
}

function bay(b: LevelBuilder) {
  const plan: Plan = [[76, -139], [78, -152], [118, -152], [121, -139]];
  b.shell(plan, HALL_FLOOR - 2, {
    wall: DARK, floor: FLOOR, ceil: HULL, ceilAt: () => HALL_FLOOR + 25, res: 3, conduit: false,
    open: [{ at: [98, -139], w: 43.8, h: 24.5, y0: 6 }],
  });
  for (const [row, z] of [-143, -149].entries()) for (let i = 0; i < 5; i++) {
    distantGrowTower(b, [81 + 8 * i + row * 1.8, HALL_FLOOR - 2, z], 14 + ((i * 3 + row * 4) % 9), 8123 + row * 41 + i * 17);
  }
  const glass = b.derive('tower-partition', 'steel', () => new THREE.MeshStandardMaterial({
    color: 0xa0dbd0, transparent: true, opacity: 0.13, roughness: 0.2, metalness: 0.3, depthWrite: false,
  }));
  b.box([76.1, HALL_FLOOR + 4, -139.06], [120, HALL_FLOOR + 25.9, -138.98], glass);
  for (let x = 76.1; x <= 120; x += 5.48) {
    b.box([x - 0.15, HALL_FLOOR + 4, -139.22], [x + 0.15, HALL_FLOOR + 26.2, -138.82], STEEL, false);
  }
  hallGrowStrip(b, new THREE.BoxGeometry(41.5, 0.15, 0.09).translate(98, HALL_FLOOR + 22.6, -142), 98, 1.65);
  b.lamp([96, HALL_FLOOR + 20, -145], COLD, 160, 31);
  hallGrowStrip(b, new THREE.BoxGeometry(37.5, 0.17, 0.14).translate(99, HALL_FLOOR + 7.5, -151.6), 99, 1.1);
  b.lamp([106, HALL_FLOOR + 8, -151.4], COLD, 135, 27);
}

export function buildTowerHall(b: LevelBuilder) {
  for (const [name, color, metalness, roughness] of [
    [HULL, 0x25393a, 0.30, 0.8], [DARK, 0x0e191c, 0.32, 0.77], [FLOOR, 0x1b2b2f, 0.28, 0.83],
    [JADE, 0x315450, 0.34, 0.7], [WALK, 0x334143, 0.4, 0.76], [STEEL, 0x536e70, 0.45, 0.66],
    [SILVER, 0x93aba9, 0.44, 0.52],
  ] as const) {
    b.derive(name, 'steel', () => new THREE.MeshStandardMaterial({ color, metalness, roughness }));
  }
  b.data.zones.push({
    id: TOWER_TRANSFER, name: 'TOWER TRANSFER', quiet: true, min: [52.71, HALL_FLOOR - 0.08, -101.5], max: [60, HALL_FLOOR + 3.3, -85],
    checkpoint: [56.6, HALL_FLOOR, -87.2], yaw: -Math.PI / 2, sees: [`${NURSERY}@${TOWER_SHUTTER}`, TOWER_HALL],
    reverb: 'corridor', fog: 0x142427, fogDensity: 0.024, exposure: 1.07, amb: 0.43, cold: 1,
  }, {
    id: TOWER_HALL, name: 'TOWER HALL', min: [60, BASIN_FLOOR - 1, -153], max: [144.7, roof(100, -111) + 0.2, -82],
    checkpoint: [62.2, HALL_FLOOR, -99.4], yaw: -Math.PI / 2, sees: [TOWER_TRANSFER],
    reverb: 'vault', fog: 0x263b3d, fogDensity: 0.012, sky: 0xc4ddd3, ground: 0x42565a, exposure: 1.25, amb: 0.92, cold: 1,
  });
  passage(b);
  b.shell(HALL, HALL_FLOOR, {
    wall: HULL, floor: FLOOR, ceil: DARK, ceilAt: roof, noFloor: true, concave: true, conduit: false, res: 2.5,
    open: [
      { at: [60, -99.4], w: 4, h: 3.17 },
      { at: [98, -139], w: 43.8, h: 22.1, y0: 4 },
    ],
  });
  floorAndBasin(b);
  deck(b);
  drumAndExits(b);
  vault(b);
  growTowerMaterials(b);
  bay(b);
  const sectors: { pos: V3; plantings: FoliagePlanting[] }[] = [83, 100, 117]
    .map((x) => ({ pos: [x, HALL_FLOOR, -116], plantings: [] }));
  TOWERS.forEach(([x, z, h], i) => {
    const foot = towerFoot(i);
    towerHull(b, x, foot, z, h);
    const sector = foot === BASIN_FLOOR ? 1 : x < 100 ? 0 : 2;
    finishedGrowTower(b, i, sectors[sector].plantings);
  });
  for (const sector of sectors) b.foliage({ ...sector, frozen: true, compact: true });
  for (const [a, end] of towerGrips.links) {
    const from = towerGrips.grips[a], to = towerGrips.grips[end];
    beam(b, from, to, 0.12, 0.11, STEEL);
  }
  TOWERS.forEach(([x, z], i) => {
    for (const height of [10, 16]) {
      const y = HALL_FLOOR + height;
      if (height === 16 && ![1, 2, 3, 4, 7, 8].includes(i)) continue;
      for (const dx of [-2.42, 2.42]) for (const dz of [-2.42, 2.42]) {
        const anchor = 0.505;
        b.geo(DARK, rod([x + dx * anchor, y + 0.85, z + dz * anchor], [x + dx, y + 0.08, z + dz], 0.075, 6));
      }
    }
  });
  for (const [x, y, z] of towerGrips.grips) {
    b.geo(SILVER, new THREE.BoxGeometry(0.255, 0.10, 0.255).translate(x, y, z));
  }
  for (const [x, z] of [[90, -129], [108, -127], [117, -111], [85, -112]]) {
    b.waterFlow({ kind: 'mist', from: [x - 7, HALL_FLOOR + 22.3, z], to: [x + 7, HALL_FLOOR + 24, z - 4],
      width: 6.8, tint: 0xb3cfcd, opacity: 0.39, mistBatch: 'Tower crown mist' });
  }
  for (const z of [-114, -105, -98]) {
    b.waterFlow({ kind: 'mist', from: [90, BASIN_FLOOR + 0.55, z], to: [110, BASIN_FLOOR + 1.12, z + 1],
      width: 3.2, tint: 0x9ac7c3, opacity: 0.5, mistBatch: 'Basin mist' });
  }
  for (const [x, y, z] of [[95, BASIN_FLOOR + 3.75, -118.86], [107.5, BASIN_FLOOR + 3.9, -94.67]]) {
    hallGrowStrip(b, new THREE.BoxGeometry(1.2, 0.12, 0.08).translate(x, y, z), x, 1.5);
    b.lamp([x, y, z + (z < -100 ? 0.22 : -0.22)], COLD, 44, 19);
  }
  hullMonitor(b, 60.55, HALL_FLOOR + 1.65, -102.55, Math.PI / 2, 0.94, 'DECK 3');
}

// 09 THE HEART, in blockout: the one warm room on the station. The terraces come down round the pond from the garden
// door to SPARK's dock, and the vault steps up over them the same way, to the irrigation main in the middle.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type LevelBuilder, type V3, type Zone } from '../../game/level';
import { gardenEnvironment } from '../../render/materials/garden-environment';
import { StillWater, waterLight, waterPlan } from '../../render/still-water';
import { blockBox, blockMesh, registerBlockout, slabGeometry, type BlockoutSurface, type Outline } from '../shared/blockout';
import { between, quads, tube } from '../shared/blockout-round';
import {
  AIRLOCK_ZONE, arcBed, ARRIVAL, ARRIVAL_HANG, ARRIVAL_SOLID, BANKS, CAUSEWAY, CORRIDOR, CRADLE, DOCK_DECK, DOCK_LAMP, DOCK_TRAYS, dockAt, drumAt, GROUND,
  HEART, heartRoof, HEART_ARRIVAL, HEART_ARRIVAL_YAW, HEART_CENTER, HEART_PASSAGE, HEART_PLAN, HEART_SECRET, HEART_TOP, ISLANDS, KERB, MAIN, MAIN_LANDING,
  NOOK, NOOK_PRIZE, NORTHWEST_RAMP, PASSAGE_FROM, PATHS, POND, pondOutline, RAILS, rampEnd, SHELVES, SOUTH_RAMP, SOUTHWEST_RAMP, strip, THROAT, TREES,
  TROUGHS, UNDERCROFT, WAKE_PLAN, WAKE_SIGN, WAKE_TERRACE, WALL, WALL_BEDS, WEST_PLAN, WEST_TERRACE, WIRES, type Incline,
} from './heart-layout';
import { plantHeart } from './garden';
import { heartDock } from './heart-dock';
import { heartGround } from './heart-ground';
import { FANS, fanAt, heartShell } from './heart-shell';
import { mainInGarden } from './main-pipe';
import { RISER } from './riser-layout';
import { GARDEN_PORTAL } from './tower-layout';

export const SUN = 0xffcda4, ROSE = 0xffa890;
const AIR: Pick<Zone, 'fog' | 'fogDensity' | 'sky' | 'ground' | 'exposure' | 'rich' | 'amb' | 'cold'> = {
  fog: 0x5a4826, fogDensity: 0.0042, sky: 0xffd9a0, ground: 0x7a5c44, exposure: 1.08, rich: 0.8, amb: 0.24, cold: 0,
};
const PASSAGE_AIR: typeof AIR = { fog: 0x2b2419, fogDensity: 0.03, sky: 0xa98f6a, ground: 0x2a2620, exposure: 0.95, rich: 0, amb: 0.2, cold: 0.2 };

export function buildHeart(b: LevelBuilder) {
  registerBlockout(b);
  b.data.zones.push({
    id: HEART_PASSAGE, name: 'GARDEN AIRLOCK', quiet: true, min: [PASSAGE_FROM, ARRIVAL - 0.5, CORRIDOR.north - 0.3], max: [THROAT.x1 + 0.3, THROAT.roof + 0.3, THROAT.z],
    checkpoint: [PASSAGE_FROM + 1, ARRIVAL, (CORRIDOR.north + CORRIDOR.south) / 2], yaw: -Math.PI / 2, sees: [AIRLOCK_ZONE, HEART], ownLight: true,
    reverb: 'corridor', ...PASSAGE_AIR,
  }, {
    id: HEART, name: 'THE HEART', quiet: true, plan: HEART_PLAN, min: [64, GROUND - 1.5, -83], max: [136, HEART_TOP + 1, -29],
    checkpoint: HEART_ARRIVAL, yaw: HEART_ARRIVAL_YAW, sees: [HEART_PASSAGE, RISER], ownLight: true, reverb: 'ward', ...AIR,
  });
  b.claim(HEART_PASSAGE, () => passage(b));
  b.claim(HEART, () => {
    heartShell(b);
    heartGround(b);
    pond(b);
    mainInGarden(b);
    heartDock(b);
    undercroft(b);
    planters(b);
    plantHeart(b);
    light(b);
    sounds(b);
  });
}

function passage(b: LevelBuilder) {
  const { x1, north, south, roof } = CORRIDOR, y = ARRIVAL;
  blockBox(b, 'floor', [PASSAGE_FROM, y - 0.3, north], [x1, y, south]);
  blockBox(b, 'floor', [THROAT.x0, y - 0.3, south], [THROAT.x1, y, THROAT.z]);
  blockBox(b, 'wall', [PASSAGE_FROM, y - 0.3, north - 0.3], [x1 + 0.3, roof + 0.3, north]);
  blockBox(b, 'wall', [x1, y - 0.3, north], [x1 + 0.3, THROAT.roof + 0.3, THROAT.z]);
  blockBox(b, 'wall', [PASSAGE_FROM, y - 0.3, south], [THROAT.x0, roof + 0.3, south + 0.3]);
  blockBox(b, 'wall', [THROAT.x0 - 0.3, y - 0.3, south + 0.3], [THROAT.x0, THROAT.roof + 0.3, THROAT.z]);
  blockBox(b, 'ceiling', [PASSAGE_FROM, roof, north], [x1, roof + 0.3, south]);
  blockBox(b, 'ceiling', [THROAT.x0, THROAT.roof, south], [THROAT.x1, THROAT.roof + 0.3, THROAT.z]);
  // One small lamp at the far end: enough to run toward.
  const [lx, lz] = [x1 - 0.12, -78.2];
  b.glow(new THREE.BoxGeometry(0.08, 0.16, 0.9).translate(lx, y + 2.25, lz), 0xffb469, 1.6);
  b.lamp([lx - 0.35, y + 2.2, lz], 0xffb469, 9, 8);
}

/** Water running down off the terraces into the pond. */
const CASCADES: { from: V3; to: V3 }[] = ([[98.6, 4.5, -69.1, -68.95], [83.15, 1.05, -57, -57], [107, 4.5, -67.5, -67.35]] as const)
  .map(([x, high, z0, z1]) => ({ from: [x, GROUND + high, z0], to: [x, GROUND + 0.02, z1] }));

/** Warm and alive: clear over the shelving bed at its edge, green where it is deep. */
function pondWater(b: LevelBuilder) {
  const level = GROUND - POND.water, wet = pondOutline(POND.slope * POND.water / POND.depth - 0.01), floor = GROUND - POND.depth;
  const shelf = POND.slope;
  const bed = (x: number, z: number) => {
    const [u, w] = [x - HEART_CENTER[0], z - HEART_CENTER[1]], r = Math.hypot(u, w);
    let edge = 1;
    for (const [px, pz] of wet) { const [q, s] = [px - HEART_CENTER[0], pz - HEART_CENTER[1]], d = Math.hypot(q, s); if ((q * u + s * w) / (d * (r || 1)) > 0.99) edge = Math.max(edge, d); }
    return Math.max(floor, GROUND - POND.depth * Math.min(1, (edge * (1 + shelf) - r) / (edge * shelf)));
  };
  return new StillWater({
    name: 'Pond', plan: waterPlan(wet, HEART_CENTER, 12), bed, level, chop: 0.62, caustics: 1.1, causticColor: 0xffe6b4,
    absorb: { x: 2.6, y: 1.05, z: 0.85 }, body: 0x03191d, murk: 1.0, sky: gardenEnvironment(),
    room: { at: new THREE.Vector3(HEART_CENTER[0], GROUND + 2, HEART_CENTER[1]), size: new THREE.Vector3(35, 20, 26) },
    drips: [...CASCADES.map(({ to: [x, , z] }, i) => ({ x, z, period: 0.42 + i * 0.07, strength: 1.5 })),
      { x: 108.6, z: -52.4, period: 2.9, strength: 0.9 }, { x: 93.7, z: -65.1, period: 3.7, phase: 0.4, strength: 0.8 }, { x: 99.8, z: -46.2, period: 4.3, phase: 0.7, strength: 0.8 }],
  });
}

function pond(b: LevelBuilder) {
  const water = pondWater(b);
  b.live(water.mesh, [HEART_CENTER[0], GROUND + 1, HEART_CENTER[1]], (dt, feet) => water.update(dt, feet));
  // Light off the water plays on the main and on the underside of the deck beside it.
  const glow = waterLight(tube(MAIN, MAIN.r + 0.02, GROUND, GROUND + 5.4, 28, 'out'), { y: GROUND - POND.water, reach: 5, strength: 0.42, scale: 2.2, soft: true, color: SUN, round: { x: MAIN.x, z: MAIN.z, r: MAIN.r } });
  b.live(glow.mesh, [MAIN.x, GROUND + 1, MAIN.z], glow.update);
}

function undercroft(b: LevelBuilder) {
  const { x0, x1, back, roof } = UNDERCROFT, y = GROUND;
  blockBox(b, 'lining', [x0, y, back - 0.3], [NOOK.x1, roof, back]);
  // Closes the ceiling where the way in comes through the terrace.
  blockBox(b, 'cover', [THROAT.x0 - 0.32, roof, back - 0.22], [THROAT.x1 + 0.32, ARRIVAL - 0.32, THROAT.z]);
  for (const [x, z] of [[96.5, -71], [103, -69.9], [109.5, -69.4]]) {
    blockMesh(b, 'cover', new THREE.CylinderGeometry(0.32, 0.4, roof - y, 10).translate(x, (roof + y) / 2, z));
  }
  // A store under the lookout, behind a curtain. Its light shows under the hem.
  const { front, door: [d0, d1] } = NOOK;
  blockBox(b, 'lining', [x1, y, back], [x1 + 0.28, roof, front]);
  blockBox(b, 'lining', [NOOK.x1 - 0.28, y, back - 0.9], [NOOK.x1, roof, front]);
  blockBox(b, 'lining', [x1, y, front], [d0, roof, front + 0.26]);
  blockBox(b, 'lining', [d1, y, front], [NOOK.x1, roof, front + 0.26]);
  blockBox(b, 'lining', [d0, y + 2.9, front], [d1, roof, front + 0.26]);
  blockBox(b, 'cover', [NOOK.x1 - 1.1, y, back + 0.1], [NOOK.x1 - 0.3, y + 1.1, back + 2.4]);
  b.glow(new THREE.BoxGeometry(1.5, 0.08, 0.14).translate((d0 + d1) / 2, y + 2.7, back + 0.2), 0xffc27a, 2.4);
  b.lamp([(d0 + d1) / 2, y + 1.5, back + 2.2], 0xffc27a, 60, 9);
  const [px, py, pz] = NOOK_PRIZE;
  b.data.pickups.push({ kind: 'overcharge', pos: [px, py, pz] }, { kind: 'health', pos: [px - 1.7, py, pz - 0.4], amount: 25 }, { kind: 'cells', pos: [px - 1.7, py, pz + 1], amount: 25 });
  b.data.triggers.push({ id: HEART_SECRET, min: [x1 + 0.3, y - 0.2, back], max: [NOOK.x1 - 0.3, y + 2.4, front - 0.4], once: true });
}

/** Kerbs, trunks, wires and rails: everything solid under the plants. garden.ts plants them. */
function planters(b: LevelBuilder) {
  for (const { at: [x, y, z], height } of TREES) b.physics.addStaticTrimesh(new THREE.CylinderGeometry(0.14, 0.24, height * 0.75, 7).translate(x, y + height * 0.375, z));

  // Empty beds, for the first harvest after everyone wakes.
  for (const x of [81.6, 84.5, 87.4, 90.3]) {
    const wall = HEART_CENTER[1] + 26.2 * Math.sqrt(1 - ((x - HEART_CENTER[0]) / 35.2) ** 2) - 1.3;
    blockBox(b, 'cover', [x - 0.75, WAKE_TERRACE, -37.2], [x + 0.75, WAKE_TERRACE + 0.5, wall]);
    blockBox(b, 'soil', [x - 0.62, WAKE_TERRACE + 0.5, -37.07], [x + 0.62, WAKE_TERRACE + 0.56, wall - 0.13], false);
  }
  for (const side of [-1, 1]) blockBox(b, 'drum', [WAKE_SIGN[0] + side * 0.6 - 0.04, WAKE_TERRACE, WAKE_SIGN[2] + 0.04], [WAKE_SIGN[0] + side * 0.6 + 0.04, WAKE_SIGN[1] + 0.2, WAKE_SIGN[2] + 0.12], false);

  const steel: THREE.BufferGeometry[] = [];
  for (const { line: [a, c] } of RAILS) {
    const swing = (t: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1], a[2] + (c[2] - a[2]) * t];
    steel.push(between(swing(-0.06), swing(1.06), 0.09));
    for (const t of [0.05, 0.95]) { const p = swing(t); steel.push(between(p, [p[0], heartRoof(p[0], p[2]) + 0.1, p[2]], 0.045, 6)); }
  }
  for (const { from, to, y } of WIRES) for (let deg = from; deg < to; deg += 4) {
    const [ax, az] = drumAt(0.972, deg), [cx, cz] = drumAt(0.972, Math.min(to, deg + 4)), [wx, wz] = drumAt(1, deg);
    steel.push(between([ax, y, az], [cx, y, cz], 0.025, 6), between([ax, y, az], [wx, y + 0.06, wz], 0.03, 6));
  }
  blockMesh(b, 'drum', mergeGeometries(steel.map((g) => g.toNonIndexed())), false);
}

function light(b: LevelBuilder) {
  const y = GROUND;
  // One pool of gold under each bank of panels, close enough to leave shade between them.
  for (const [x, up, z, power, reach, color] of [
    [89, 14, -66, 1080, 26, SUN], [109, 13.5, -67, 1200, 26, SUN], [77, 11.5, -55, 980, 22, ROSE], [92, 9.5, -42, 880, 22, SUN], [119.5, 9.6, -40.5, 900, 23, SUN], [125, 9.6, -57, 860, 23, SUN],
  ] as const) b.lamp([x, y + up, z], color, power, reach);
  b.lamp([102, y + 2.4, -73], 0xffb868, 22, 12);
  const [lx, ly, lz] = DOCK_LAMP;
  b.lamp([lx, ly - 0.2, lz], 0xffd0a0, 9, 10);
  const beam = (pos: V3, to: V3, intensity: number, angle: number, strength: number) => {
    const dir = new THREE.Vector3(...to).sub(new THREE.Vector3(...pos)), len = dir.length();
    b.lamp(pos, SUN, intensity, len * 1.4, { spot: { dir: dir.normalize().toArray(), angle, len, beam: strength, motes: true } });
  };
  beam([lx + 1.2, y + 12.6, lz + 1.4], [CRADLE[0] + 0.6, y, CRADLE[2] + 0.8], 800, 0.2, 0.06);
  beam([84.5, y + 15.5, -64], [75.5, WEST_TERRACE, -59], 1300, 0.28, 0.035);
  beam([90, y + 14.6, -46], [87, WAKE_TERRACE, -37.5], 1100, 0.26, 0.035);
}

function sounds(b: LevelBuilder) {
  const y = GROUND, { sounds } = b.data;
  for (const fan of FANS) sounds.push({ kind: 'fan', pos: fanAt(fan) });
  for (const pos of [[104, y + 3, -70.5], [121.5, y + 0.2, -51.5]] as V3[]) sounds.push({ kind: 'drip', pos });
  for (const { from, to } of CASCADES) b.waterFlow({ kind: 'trickle', from, to, width: 0.07, tint: 0xd8e6c8 });
}

// 09 THE HEART, in blockout: the one warm room on the station. The terraces come down round the pond from the garden
// door to SPARK's dock, and the vault steps up over them the same way, to the irrigation main in the middle.
import * as THREE from 'three';
import { type LevelBuilder, type V3, type Zone } from '../../game/level';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { gardenEnvironment } from '../../render/materials/garden-environment';
import { wetStreaks } from '../../render/materials/wet-streaks';
import { StillWater, waterLight, waterPlan } from '../../render/still-water';
import { registerBlockout } from '../shared/blockout';
import { tube } from '../shared/blockout-round';
import {
  AIRLOCK_ZONE, ARRIVAL, CORRIDOR, CRADLE, DOCK_DECK, DOCK_LAMP, GROUND, GROW_PANELS, HEART, HEART_ARRIVAL, HEART_ARRIVAL_YAW, HEART_CENTER, HEART_PASSAGE, HEART_PLAN, HEART_TOP,
  MAIN, PASSAGE_FROM, POND, pondOutline, THROAT, WAKE_TERRACE, WEST_TERRACE,
} from './heart-layout';
import { gardenPassage } from './garden-airlock';
import { plantHeart } from './garden';
import { heartDock } from './heart-dock';
import { heartFittings } from './heart-fittings';
import { day } from './heart-kit';
import { GROUND_WALKS, heartGround, SHORE_DECK } from './heart-ground';
import { FANS, fanAt, heartShell } from './heart-shell';
import { undercroft } from './heart-undercroft';
import { mainInGarden } from './main-pipe';
import { RISER } from './riser-layout';

export const SUN = 0xffd3b0, ROSE = 0xffc4ac;
const AIR: Pick<Zone, 'fog' | 'fogDensity' | 'sky' | 'ground' | 'exposure' | 'rich' | 'amb' | 'cold'> = {
  fog: 0x5a4826, fogDensity: 0.0042, sky: 0xffd9a0, ground: 0x7a5c44, exposure: 1.08, rich: 0.8, amb: 0.24, cold: 0,
};
const PASSAGE_AIR: typeof AIR = { fog: 0x2b2419, fogDensity: 0.008, sky: 0xa98f6a, ground: 0x2a2620, exposure: 0.95, rich: 0, amb: 0.2, cold: 0.2 };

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
  b.claim(HEART_PASSAGE, () => gardenPassage(b));
  b.claim(HEART, () => {
    heartShell(b);
    heartGround(b);
    pond(b);
    mainInGarden(b);
    heartDock(b);
    undercroft(b);
    heartFittings(b);
    plantHeart(b);
    light(b);
    wetFloor(b);
    sounds(b);
  });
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

/** The lamps, drawn out long over the damp decking at the water's edge. */
function wetFloor(b: LevelBuilder) {
  const flat = (plan: [number, number][], y: number) => new THREE.ShapeGeometry(new THREE.Shape(plan.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0);
  const plan = mergeGeometries([flat(DOCK_DECK, GROUND + 0.066), flat(SHORE_DECK, GROUND + 0.022), ...GROUND_WALKS.map((w) => flat(w, GROUND + 0.022))])!;
  const lamps = [
    { pos: { x: DOCK_LAMP[0], y: DOCK_LAMP[1], z: DOCK_LAMP[2] }, color: 0xffb870, strength: 1.6, width: 0.4 },
    ...GROW_PANELS.filter((_, i) => i % Math.ceil(GROW_PANELS.length / 19) === 0).slice(0, 19).map(({ at: [x, y, z], rose }) => ({ pos: { x, y, z }, color: rose ? ROSE : SUN, strength: 3.6, width: 0.7 })),
  ];
  const streaks = wetStreaks(plan, { lamps, block: { x: MAIN.x, z: MAIN.z, r: MAIN.r }, floor: GROUND });
  let shown = -1;
  b.live(streaks.mesh, [DOCK_LAMP[0], GROUND + 1, DOCK_LAMP[2]], (dt) => {
    if (day.value !== shown) { shown = day.value; for (let i = 1; i < lamps.length; i++) streaks.set(i, shown); }
    streaks.update(dt * 0.2);
  });
}

function light(b: LevelBuilder) {
  const y = GROUND;
  // One pool of gold under each bank of panels, close enough to leave shade between them.
  for (const [x, up, z, power, reach, color] of [
    [88.5, 10.6, -65, 1000, 26, SUN], [109, 10.8, -66, 900, 26, SUN], [82.6, 9.6, -56.6, 960, 22, ROSE], [89, 8.4, -42, 1000, 23, SUN], [107, 9.2, -42.5, 960, 23, SUN], [119.5, 9.4, -39.5, 760, 23, SUN], [125, 8.6, -57, 900, 23, SUN],
  ] as const) b.lamp([x, y + up, z], color, power, reach);
  b.lamp([102, y + 2.6, -73.2], 0xffb868, 26, 13);
  const [lx, ly, lz] = DOCK_LAMP;
  b.lamp([lx, ly - 0.2, lz], 0xffc083, 5, 9);
  const beam = (pos: V3, to: V3, intensity: number, angle: number, strength: number) => {
    const dir = new THREE.Vector3(...to).sub(new THREE.Vector3(...pos)), len = dir.length();
    b.lamp(pos, SUN, intensity, len * 1.4, { spot: { dir: dir.normalize().toArray(), angle, len, beam: strength, motes: true } });
  };
  beam([lx + 1.2, y + 12.6, lz + 1.4], [CRADLE[0] + 0.6, y, CRADLE[2] + 0.8], 0.01, 0.24, 0);
  beam([84.5, y + 15.5, -64], [75.5, WEST_TERRACE, -59], 950, 0.28, 0);
  beam([90, y + 14.6, -46], [87, WAKE_TERRACE, -37.5], 900, 0.26, 0);
}

function sounds(b: LevelBuilder) {
  const y = GROUND, { sounds } = b.data;
  for (const fan of FANS) sounds.push({ kind: 'fan', pos: fanAt(fan) });
  for (const pos of [[104, y + 3, -70.5], [121.5, y + 0.2, -51.5]] as V3[]) sounds.push({ kind: 'drip', pos });
  for (const { from, to } of CASCADES) b.waterFlow({ kind: 'trickle', from, to, width: 0.07, tint: 0xd8e6c8 });
}

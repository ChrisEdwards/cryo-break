// 09 THE HEART, in blockout: the one warm room on the station. The terraces come down round the pond from the garden
// door to SPARK's dock, and the vault steps up over them the same way, to the irrigation main in the middle.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type LevelBuilder, type V3, type Zone } from '../../game/level';
import { ladderGeometry } from '../../render/ladder';
import { blockBox, blockMesh, registerBlockout, slabGeometry, type BlockoutSurface, type Outline } from '../shared/blockout';
import { dice, Greenery } from '../shared/blockout-greenery';
import {
  AIRLOCK_ZONE, ARRIVAL, ARRIVAL_HANG, ARRIVAL_SOLID, BALCONY, BANKS, beside, CAUSEWAY, CORRIDOR, CRADLE, DOCK_DECK, DOCK_LAMP, dockAt,
  drumAt, GROUND, HEART, HEART_ARRIVAL, HEART_ARRIVAL_YAW, HEART_CENTER, HEART_PASSAGE, HEART_PLAN, HEART_SECRET, HEART_TOP, inDrum, MAIN, MAIN_LANDING,
  MAIN_RUNGS, MAIN_RUNGS_TOP, MAIN_RUNGS_YAW, NOOK, NOOK_PRIZE, NORTHWEST_RAMP, PASSAGE_FROM, PATHS, POND, pondOutline, rampEnd, SHELVES, SOUTH_RAMP,
  SOUTHWEST_RAMP, strip, THROAT, UNDERCROFT, WAKE_PLAN, WAKE_SIGN, WAKE_TERRACE, WEST_PLAN, WEST_TERRACE, type Incline,
} from './heart-layout';
import { GARDEN_PORTAL } from './tower-layout';

const PANEL = 0xffb54e;
export const SUN = 0xffd594, ROSE = 0xff9c86;
const AIR: Pick<Zone, 'fog' | 'fogDensity' | 'sky' | 'ground' | 'exposure' | 'amb' | 'cold'> = {
  fog: 0xd3ad5e, fogDensity: 0.0098, sky: 0xffe3ae, ground: 0x46602a, exposure: 1.17, amb: 0.5, cold: 0,
};
const PASSAGE_AIR: typeof AIR = { fog: 0x2b2419, fogDensity: 0.03, sky: 0xa98f6a, ground: 0x2a2620, exposure: 0.95, amb: 0.2, cold: 0.2 };

/** The vault's tiers, outermost first. Each rises toward the middle. */
const TIERS = [1, 0.83, 0.57, 0.31];
/** Height of the vault's outer tier above the ground: high over the way in, low and close over the dock's side. */
const eaves = (degrees: number) => {
  const t = degrees * Math.PI / 180, s = Math.sin(t), c = Math.cos(t);
  return 14 + (s < 0 ? -7.5 * s : -4.5 * s) + (c < 0 ? 2 * c : 0);
};
const tierHeight = (tier: number, degrees: number) => {
  const edge = eaves(degrees), r = TIERS[tier];
  return GROUND + edge + (HEART_TOP - GROUND - edge) * (1 - r * r);
};
export function heartRoof(x: number, z: number) {
  const { r, degrees } = inDrum(x, z);
  return tierHeight(Math.max(0, TIERS.filter((edge) => r <= edge).length - 1), degrees);
}

/** Triangles from quads given as four corners, in order round the face. */
function quads(list: [V3, V3, V3, V3][]) {
  const g = new THREE.BufferGeometry(), at = list.flatMap(([a, b, c, d]) => [a, b, c, a, c, d].flat());
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(at.length / 3 * 2), 2));
  g.computeVertexNormals();
  return g;
}
const between = (a: V3, b: V3, r: number, sides = 8) => {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)], run = to.clone().sub(from);
  return new THREE.CylinderGeometry(r, r, run.length(), sides).applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), run.clone().normalize())).translate(...from.lerp(to, 0.5).toArray());
};

export function buildHeart(b: LevelBuilder) {
  registerBlockout(b);
  b.data.zones.push({
    id: HEART_PASSAGE, name: 'GARDEN AIRLOCK', quiet: true, min: [PASSAGE_FROM, ARRIVAL - 0.5, CORRIDOR.north - 0.3], max: [THROAT.x1 + 0.3, THROAT.roof + 0.3, THROAT.z],
    checkpoint: [PASSAGE_FROM + 1, ARRIVAL, (CORRIDOR.north + CORRIDOR.south) / 2], yaw: -Math.PI / 2, sees: [AIRLOCK_ZONE, HEART], ownLight: true,
    reverb: 'corridor', ...PASSAGE_AIR,
  }, {
    id: HEART, name: 'THE HEART', quiet: true, plan: HEART_PLAN, min: [64, GROUND - 1.5, -83], max: [136, HEART_TOP + 1, -29],
    checkpoint: HEART_ARRIVAL, yaw: HEART_ARRIVAL_YAW, sees: [HEART_PASSAGE], ownLight: true, reverb: 'ward', ...AIR,
  });
  b.claim(HEART_PASSAGE, () => passage(b));
  b.claim(HEART, () => {
    shell(b);
    terraces(b);
    pond(b);
    main(b);
    const random = dice(9);
    dock(b, random);
    undercroft(b, random);
    planting(b, random);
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

function shell(b: LevelBuilder) {
  const degrees = HEART_PLAN.map(([x, z]) => inDrum(x, z).degrees);
  const { x, w, top: hatch } = GARDEN_PORTAL, housing = hatch + 4.6;
  // Walls. The hatch and its raised leaf stand behind the flat, so there the wall starts above them.
  HEART_PLAN.forEach(([ax, az], i) => {
    const j = (i + 1) % HEART_PLAN.length, [cx, cz] = HEART_PLAN[j];
    const roof = Math.max(tierHeight(0, degrees[i]), tierHeight(0, degrees[j])) + 0.3;
    const foot = i === HEART_PLAN.length - 2 ? housing - 0.2 : GROUND - 0.4, run = Math.hypot(cx - ax, cz - az);
    blockMesh(b, 'lining', new THREE.BoxGeometry(run + 0.04, roof - foot, 0.32).rotateY(-Math.atan2(cz - az, cx - ax))
      .translate((ax + cx) / 2, (foot + roof) / 2, (az + cz) / 2));
  });
  // The vault: flat tiers joined by risers, stepping up from the wall to the main.
  const step = 9, soffits: [V3, V3, V3, V3][] = [], risers: [V3, V3, V3, V3][] = [];
  const on = (r: number, deg: number, y: number): V3 => { const [px, pz] = drumAt(r, deg); return [px, y, pz]; };
  for (let tier = 0; tier < TIERS.length; tier++) for (let deg = 0; deg < 360; deg += step) {
    const outer = TIERS[tier] + (tier ? 0 : 0.01), inner = TIERS[tier + 1] ?? 0.001, next = deg + step;
    const [h0, h1] = [tierHeight(tier, deg), tierHeight(tier, next)];
    soffits.push([on(outer, deg, h0), on(outer, next, h1), on(inner, next, h1), on(inner, deg, h0)]);
    if (tier + 1 < TIERS.length) risers.push([on(inner, deg, h0), on(inner, next, h1), on(inner, next, tierHeight(tier + 1, next)), on(inner, deg, tierHeight(tier + 1, deg))]);
  }
  blockMesh(b, 'vault', quads(soffits));
  blockMesh(b, 'lining', quads(risers));
  // Spokes carry the vault from the wall in to a ring round the main.
  const spokes: THREE.BufferGeometry[] = [];
  for (const deg of [8, 42, 74, 108, 140, 172, 205, 238, 300, 334]) {
    const a = new THREE.Vector3(...on(0.995, deg, GROUND + eaves(deg) - 1.5)), c = new THREE.Vector3(...on(0.13, deg, HEART_TOP - 2.2));
    const run = c.clone().sub(a), frame = new THREE.Matrix4().lookAt(new THREE.Vector3(), run, new THREE.Vector3(0, 1, 0));
    spokes.push(new THREE.BoxGeometry(0.34, 0.8, run.length()).applyMatrix4(frame).translate(...a.lerp(c, 0.5).toArray()));
  }
  spokes.push(new THREE.TorusGeometry(4.2, 0.28, 6, 28).rotateX(Math.PI / 2).translate(MAIN.x, HEART_TOP - 2.2, MAIN.z));
  blockMesh(b, 'drum', mergeGeometries(spokes.map((g) => g.toNonIndexed())), false);

  // What the garden sees of the airlock: a planted block on the top terrace, with the hatch's housing behind it.
  const y = ARRIVAL, block = y + 4.5, front = CORRIDOR.south + 0.3, [h0, h1] = [x - w / 2 - 0.62, x + w / 2 + 0.62];
  blockBox(b, 'lining', [h0, y, front], [THROAT.x0 - 0.3, block, front + 0.3]);
  blockBox(b, 'lining', [h0, y, -82.1], [h0 + 0.28, block, front]);
  blockBox(b, 'lining', [THROAT.x0 - 0.6, y, front + 0.3], [THROAT.x0 - 0.3, block, THROAT.z]);
  blockBox(b, 'lining', [THROAT.x1 + 0.3, y, -79.95], [THROAT.x1 + 0.6, block, THROAT.z]);
  blockBox(b, 'lining', [THROAT.x0 - 0.3, THROAT.roof + 0.3, THROAT.z - 0.3], [THROAT.x1 + 0.3, block, THROAT.z]);
  blockBox(b, 'cover', [h0 + 0.28, block - 0.3, -81.4], [THROAT.x0 - 0.3, block - 0.02, front]);
  blockBox(b, 'cover', [THROAT.x0 - 0.3, block - 0.3, -81.4], [THROAT.x1 + 0.3, block - 0.02, THROAT.z - 0.3]);
  blockBox(b, 'lining', [h0, block - 0.3, -81.7], [h1, housing, -81.4]);
  for (const side of [h0, h1 - 0.28]) blockBox(b, 'lining', [side, block - 0.3, -82.36], [side + 0.28, housing, -81.7]);
  blockBox(b, 'lining', [h0, housing, -82.36], [h1, housing + 0.2, -81.4]);
}

/** A ramp filled in down to the ground. */
function solidRamp(b: LevelBuilder, ramp: Incline) {
  const [[ax, az], [bx, bz]] = rampEnd(ramp, 'high'), [[cx, cz], [dx, dz]] = rampEnd(ramp, 'low');
  const [hi, lo, foot] = [ramp.high[1], ramp.low[1], GROUND - 0.3];
  const top: V3[] = [[ax, hi, az], [bx, hi, bz], [dx, lo, dz], [cx, lo, cz]], under = top.map(([x, , z]): V3 => [x, foot, z]);
  blockMesh(b, 'path', quads([
    [top[3], top[2], top[1], top[0]], ...top.map((p, i): [V3, V3, V3, V3] => { const j = (i + 1) % 4; return [p, top[j], under[j], under[i]]; }),
  ]));
}
/** A raised floor: pale sides, dark walking surface. */
function platform(b: LevelBuilder, plan: Outline, top: number, foot = GROUND - 0.02, surface: BlockoutSurface = 'earth') {
  blockMesh(b, surface, slabGeometry(plan, top, 0.3));
  if (top - 0.3 > foot) blockMesh(b, 'cover', slabGeometry(plan, top - 0.3, top - 0.3 - foot));
}

function terraces(b: LevelBuilder) {
  blockMesh(b, 'earth', slabGeometry(HEART_PLAN, GROUND, 0.4, [pondOutline()]));
  platform(b, ARRIVAL_SOLID, ARRIVAL);
  platform(b, ARRIVAL_HANG, ARRIVAL, UNDERCROFT.roof);
  platform(b, WEST_PLAN, WEST_TERRACE);
  platform(b, WAKE_PLAN, WAKE_TERRACE);
  for (const ramp of [NORTHWEST_RAMP, SOUTHWEST_RAMP, SOUTH_RAMP]) solidRamp(b, ramp);
  for (const { line, y, width } of PATHS) {
    const curve = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const middle = curve.getSpacedPoints(Math.ceil(curve.getLength() / 1.2)).map(({ x, z }): [number, number] => [x, z]);
    blockMesh(b, 'path', slabGeometry(strip(middle, -width / 2, width / 2), y + 0.022, 0.03), false);
  }
}

function pond(b: LevelBuilder) {
  const rim = pondOutline(), bed = pondOutline(POND.slope), y = GROUND - POND.depth;
  blockMesh(b, 'earth', quads(rim.map(([x, z], i) => {
    const j = (i + 1) % rim.length;
    return [[x, GROUND, z], [bed[i][0], y, bed[i][1]], [bed[j][0], y, bed[j][1]], [rim[j][0], GROUND, rim[j][1]]];
  })));
  blockMesh(b, 'earth', slabGeometry(bed, y, 0.3));
  const [cx, cz] = HEART_CENTER;
  b.waterTank({
    id: 'heart-pond', pos: [cx, GROUND - POND.water, cz], outline: pondOutline(POND.slope * POND.water / POND.depth).map(([x, z]) => [x - cx, z - cz]),
    depth: POND.depth - POND.water - 0.03, tint: 0x93cfae, seed: 4, light: [2, 17, -5], lightColor: SUN,
  });
  platform(b, MAIN_LANDING, GROUND + 0.05, y - 0.1, 'path');
  platform(b, CAUSEWAY, GROUND + 0.04, y - 0.1, 'path');
}

function main(b: LevelBuilder) {
  const { x, z, r } = MAIN, foot = GROUND - POND.depth, height = HEART_TOP + 0.4 - foot;
  blockMesh(b, 'main', new THREE.CylinderGeometry(r, r, height, 28, 1, true).translate(x, foot + height / 2, z));
  const collars = [0.5, 6, 11.5, 17, 22].map((y) => new THREE.CylinderGeometry(r + 0.13, r + 0.13, 0.34, 28).translate(x, GROUND + y, z));
  collars.push(new THREE.CylinderGeometry(r + 0.5, r + 0.5, 0.5, 28).translate(x, HEART_TOP - 0.1, z));
  // The supply pipe that climbs the drum outside the door runs on over the way in, and joins the main here.
  const inlet: V3 = [108.48, 34.08, -82.1], joint: V3 = [x + 0.55, 34.08, z - 1.6], supply = between(inlet, joint, 0.75, 14);
  const along = new THREE.Vector3(...joint).sub(new THREE.Vector3(...inlet));
  for (const t of [0.015, 0.34, 0.67, 0.965]) {
    const a = new THREE.Vector3(...inlet).addScaledVector(along, t - 0.008), c = new THREE.Vector3(...inlet).addScaledVector(along, t + 0.008);
    collars.push(between(a.toArray(), c.toArray(), 0.95, 14));
  }
  blockMesh(b, 'main', supply, false);
  blockMesh(b, 'drum', mergeGeometries(collars.map((g) => g.toNonIndexed())), false);
  // Rungs to be climbed in unit 7, behind a guard until then.
  const [rx, ry, rz] = MAIN_RUNGS;
  ladderGeometry(MAIN_RUNGS_TOP - ry, false, (mat, g) => {
    if (mat !== 'rubber') b.geo(mat, g.rotateY(MAIN_RUNGS_YAW).translate(rx, ry, rz));
  });
  blockBox(b, 'seal', [x - 0.8, ry, rz - 0.34], [x + 0.8, ry + 3.4, rz - 0.2]);
}

function dock(b: LevelBuilder, random: () => number) {
  const y = GROUND + 0.06;
  blockMesh(b, 'path', slabGeometry(DOCK_DECK, y, 0.2));
  const [ax, az] = dockAt(0, 0), [cx, cz] = dockAt(0, 1), yaw = Math.atan2(ax - cx, az - cz);
  // Dock space: x to the right seen from the player's mark, z toward the player.
  const put = (surface: BlockoutSurface, g: THREE.BufferGeometry, right: number, up: number, toward: number, solid = false) => {
    const [px, pz] = dockAt(right, -toward);
    blockMesh(b, surface, g.rotateY(yaw).translate(px, y + up, pz), solid);
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  // The bench, with the cradle standing on it.
  put('path', box(2.5, 0.1, 0.72), -0.15, 0.86, 0, true);
  for (const side of [-1.3, 1]) put('drum', box(0.1, 0.81, 0.6), side, 0.405, 0, true);
  put('drum', box(0.16, 0.14, 0.16), 0, 0.98, 0);
  put('drum', new THREE.TorusGeometry(0.25, 0.035, 6, 18).rotateX(Math.PI / 2), 0, 1.07, 0);
  for (const side of [-1, 1]) put('drum', box(0.05, 0.34, 0.1).rotateZ(side * -0.22), side * 0.31, 1.19, 0);
  // His lamp leans over the cradle from a post.
  put('drum', new THREE.CylinderGeometry(0.05, 0.07, 2.8, 8), 1.28, 1.4, -0.5, true);
  const [px, pz] = dockAt(1.28, 0.5), [lx, ly, lz] = DOCK_LAMP;
  blockMesh(b, 'drum', between([px, y + 2.74, pz], [lx, ly + 0.18, lz], 0.045), false);
  blockMesh(b, 'drum', new THREE.CylinderGeometry(0.09, 0.36, 0.26, 12, 1, true).translate(lx, ly + 0.08, lz), false);
  b.glow(new THREE.CylinderGeometry(0.31, 0.31, 0.04, 14).translate(lx, ly - 0.03, lz), 0xffe3ac, 3.2);
  // Tool rack: shears, a mister, a soil probe, a patched hose.
  put('wall', box(1.5, 1.1, 0.08), 2.35, 1.4, -0.95, true);
  for (const side of [1.7, 3]) put('drum', box(0.08, 1.95, 0.08), side, 0.975, -1.02);
  put('cover', box(0.06, 0.5, 0.05).rotateZ(0.16), 1.85, 1.45, -0.88);
  put('cover', box(0.06, 0.5, 0.05).rotateZ(-0.16), 1.85, 1.45, -0.88);
  put('main', new THREE.CylinderGeometry(0.09, 0.11, 0.34, 8), 2.2, 1.4, -0.82);
  put('cover', new THREE.CylinderGeometry(0.02, 0.02, 0.75, 6), 2.48, 1.42, -0.87);
  put('main', new THREE.TorusGeometry(0.2, 0.045, 6, 14), 2.8, 1.42, -0.87);
  // Chief Briggs's mug, and his badge on its lanyard.
  put('cover', new THREE.CylinderGeometry(0.06, 0.055, 0.14, 10), -0.78, 0.98, 0.12);
  put('cover', new THREE.TorusGeometry(0.04, 0.013, 5, 10), -0.71, 0.98, 0.12);
  put('seal', box(0.025, 0.4, 0.012), 1.16, 1.5, -0.42);
  put('cover', box(0.13, 0.19, 0.02), 1.16, 1.22, -0.42);
  // What he grows: a tray of seedlings, and one further on.
  for (const [right, height] of [[-1.92, 0.22], [-2.86, 0.42]] as const) {
    put('cover', box(0.85, 0.5, 0.6), right, 0.25, 0.1, true);
    put('soil', box(0.75, 0.06, 0.5), right, 0.53, 0.1);
    const green = new Greenery(b, random);
    for (let i = 0; i < 8; i++) {
      const [gx, gz] = dockAt(right + (i % 4 - 1.5) * 0.19, (i < 4 ? -0.02 : -0.24));
      green.clump(i % 3 ? 'leafLight' : 'leaf', [gx, y + 0.56 + height * 0.4, gz], 0.08, height * 0.5, 0.08);
    }
    green.build();
  }
}

function undercroft(b: LevelBuilder, random: () => number) {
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
  const vines = new Greenery(b, random);
  vines.curtain([[d0 - 0.25, y + 3.15, front + 0.46], [d1 + 0.25, y + 3.15, front + 0.46]], [2.25, 2.75], { every: 0.15, size: 0.16, depth: 0.22 });
  vines.build();
  blockBox(b, 'cover', [NOOK.x1 - 1.1, y, back + 0.1], [NOOK.x1 - 0.3, y + 1.1, back + 2.4]);
  b.glow(new THREE.BoxGeometry(1.5, 0.08, 0.14).translate((d0 + d1) / 2, y + 2.7, back + 0.2), 0xffc27a, 2.4);
  b.lamp([(d0 + d1) / 2, y + 1.5, back + 2.2], 0xffc27a, 60, 9);
  const [px, py, pz] = NOOK_PRIZE;
  b.data.pickups.push({ kind: 'overcharge', pos: [px, py, pz] }, { kind: 'health', pos: [px - 1.7, py, pz - 0.4], amount: 25 }, { kind: 'cells', pos: [px - 1.7, py, pz + 1], amount: 25 });
  b.data.triggers.push({ id: HEART_SECRET, min: [x1 + 0.3, y - 0.2, back], max: [NOOK.x1 - 0.3, y + 2.4, front - 0.4], once: true });
}

const arcBed = (r0: number, r1: number, from: number, to: number): Outline => {
  const n = Math.ceil(Math.abs(to - from) / 5), line = (r: number) => Array.from({ length: n + 1 }, (_, i) => drumAt(r, from + (to - from) * i / n));
  return [...line(r0), ...line(r1).reverse()];
};

function planting(b: LevelBuilder, random: () => number) {
  const beds = new Greenery(b, random), canopy = new Greenery(b, random, true);
  // Where each ramp leaves the wall.
  for (const [i, { plan, top }] of BANKS.entries()) beds.bed(plan, GROUND, top, [1.5, 1.2, 1.1][i], ['leafDeep', 'leaf', 'leaf', 'leafLight'], 0.95);
  // Cascades from the terraces to the pond.
  for (const { plan, top } of SHELVES) {
    blockMesh(b, 'cover', slabGeometry(plan, top, top - GROUND + 0.02));
    beds.growth(plan, top, 0.34, ['leaf', 'leafLight', 'leafLight'], 0.42);
  }
  // Against the walls.
  for (const [r, from, to, floor, height] of [
    [0.87, 241, 261, ARRIVAL, 1.6], [0.86, 168, 212, WEST_TERRACE, 1.7], [0.86, 334, 378, GROUND, 1.9], [0.89, 22, 54, GROUND, 1.5], [0.89, 56, 78, GROUND, 1.2],
  ]) beds.bed(arcBed(r, 0.985, from, to), floor - 0.02, floor + 0.5, height, ['leafDeep', 'leaf', 'leaf', 'leafLight'], 0.9);
  // And up them, so the drum's wall is mostly green at eye height and thins out above.
  for (const [from, to, floor, lo, hi] of [
    [244, 262, ARRIVAL, 3, 8], [222, 240, ARRIVAL, 3, 8], [162, 220, WEST_TERRACE, 3.5, 8.5], [136, 160, WEST_TERRACE, 3, 7], [98, 134, WAKE_TERRACE, 2.4, 6.4],
    [62, 98, GROUND, 3.4, 8], [18, 60, GROUND, 2.6, 7], [322, 378, GROUND, 3, 10],
  ]) beds.climb(arcBed(0.985, 0.985, from, to).slice(0, Math.ceil(Math.abs(to - from) / 5) + 1), floor, [lo, hi]);
  // Ground-level islands the path winds past, between the dock and the main.
  const oval = (x: number, z: number, rx: number, rz: number): Outline =>
    Array.from({ length: 14 }, (_, i) => [x + rx * Math.cos(i * Math.PI / 7), z + rz * Math.sin(i * Math.PI / 7)]);
  beds.bed(oval(120.6, -57.2, 2.2, 3.4), GROUND - 0.02, GROUND + 0.5, 1.1, ['leaf', 'leafDeep', 'leafLight'], 0.8);
  beds.bed(oval(109.4, -32.9, 3.4, 1.3), GROUND - 0.02, GROUND + 0.5, 1.3, ['leaf', 'leafDeep'], 0.8);
  // The lip of the balcony, west of the view from the door.
  beds.bed(strip([[104.2, -68.43], [101, -68.9], [94, -70.6]], -1.15, -0.12), ARRIVAL - 0.02, ARRIVAL + 0.42, 0.5, ['leaf', 'leafLight'], 0.5);
  beds.bed(strip([[120.9, -70.76], [116.2, -68.9], [114.4, -68.68]], -1.05, -0.12), ARRIVAL - 0.02, ARRIVAL + 0.4, 0.5, ['leaf', 'leafLight'], 0.5);
  // An island on the west terrace, with the first big tree.
  const island = Array.from({ length: 12 }, (_, i): [number, number] => [70.9 + 1.9 * Math.cos(i * Math.PI / 6), -58.6 + 2.8 * Math.sin(i * Math.PI / 6)]);
  beds.bed(island, WEST_TERRACE - 0.02, WEST_TERRACE + 0.5, 0.8, ['leaf', 'leafDeep'], 0.7);
  for (const [x, y, z, height, spread] of [
    [70.4, WEST_TERRACE + 0.4, -58.6, 5.4, 4.2], [78.4, ARRIVAL + 0.4, -75.2, 4.4, 3.4], [72.2, WEST_TERRACE + 0.4, -43.2, 4.4, 3.6],
    [101.8, WAKE_TERRACE + 0.4, -32, 4, 3.4], [111.4, GROUND + 0.4, -32.6, 5.4, 3.8], [131.4, GROUND + 0.4, -49.4, 7, 4.6], [130.4, GROUND + 0.4, -63, 6.4, 4.4],
    [121.4, GROUND + 0.4, -57.8, 5, 2.8], [91, ARRIVAL + 0.4, -79.4, 5.6, 3.6], [125, GROUND + 0.4, -36.6, 6, 3.6], [84.5, WAKE_TERRACE + 0.2, -32.6, 4.6, 2.8],
  ]) canopy.tree([x, y, z], height, spread);

  // Empty beds, for the first harvest after everyone wakes.
  for (const x of [81.6, 84.5, 87.4, 90.3]) {
    const wall = HEART_CENTER[1] + 26.2 * Math.sqrt(1 - ((x - HEART_CENTER[0]) / 35.2) ** 2) - 1.3;
    blockBox(b, 'cover', [x - 0.75, WAKE_TERRACE, -37.2], [x + 0.75, WAKE_TERRACE + 0.5, wall]);
    blockBox(b, 'soil', [x - 0.62, WAKE_TERRACE + 0.5, -37.07], [x + 0.62, WAKE_TERRACE + 0.56, wall - 0.13], false);
  }

  for (const side of [-1, 1]) blockBox(b, 'drum', [WAKE_SIGN[0] + side * 0.6 - 0.04, WAKE_TERRACE, WAKE_SIGN[2] + 0.04], [WAKE_SIGN[0] + side * 0.6 + 0.04, WAKE_SIGN[1] + 0.2, WAKE_SIGN[2] + 0.12], false);

  // Vines: over the way in, off the balcony, down the terraces, and from the service rails.
  const vines = new Greenery(b, random), block = ARRIVAL + 4.5;
  vines.growth([[97.6, -81], [113.8, -81], [113.8, THROAT.z - 0.2], [109, THROAT.z - 0.2], [108.8, -76], [97.6, -76]], block, 0.8, ['leaf', 'leafLight', 'leafDeep'], 0.8);
  vines.curtain([[114.2, block, THROAT.z + 0.14], [109, block, THROAT.z + 0.14]], [0.8, 1.9]);
  vines.curtain([[108.6, block, -75.65], [97.4, block, -75.65]], [0.8, 3.9]);
  const lip = (from: number, to: number, drop: [number, number]) => {
    const line = beside(BALCONY, 0.16).filter(([x]) => x <= to && x >= from).map(([x, z]): V3 => [x, ARRIVAL - 0.05, z]);
    vines.curtain(line, drop, { depth: 0.2 });
  };
  lip(115, 122, [0.4, 1.6]);
  lip(93, 110, [0.7, 2.9]);
  const rails: { line: [V3, V3]; drop: [number, number] }[] = [
    // Along the west terrace: the main comes and goes behind it.
    { line: [[78.4, GROUND + 9.4, -66.2], [80.2, GROUND + 9.4, -59.2]], drop: [2.2, 5] },
    { line: [[79.4, GROUND + 9.4, -54.2], [76.4, GROUND + 9.4, -49.4]], drop: [1.4, 4.4] },
    // Across the south, behind the pond.
    { line: [[85, GROUND + 10.8, -39.2], [98, GROUND + 10.8, -35.4]], drop: [1.5, 4.6] },
    { line: [[103, GROUND + 10.2, -35.2], [115.5, GROUND + 10.2, -37.4]], drop: [1, 4] },
    // Over the balcony, either side of the main as you come out of the door.
    { line: [[121.6, ARRIVAL + 5, -67.4], [110.6, ARRIVAL + 5, -66]], drop: [0.8, 2.9] },
    { line: [[103.4, ARRIVAL + 5, -66.2], [92, ARRIVAL + 5, -68.4]], drop: [0.8, 3.1] },
    { line: [[123.8, ARRIVAL + 6.4, -66.4], [127.4, ARRIVAL + 6.4, -58.2]], drop: [2.4, 6.4] },
  ];
  const steel: THREE.BufferGeometry[] = [];
  for (const { line: [a, c], drop } of rails) {
    vines.curtain([a, c], drop, { size: 0.21, depth: 0.7 });
    const swing = (t: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1], a[2] + (c[2] - a[2]) * t];
    steel.push(between(swing(-0.06), swing(1.06), 0.09));
    for (const t of [0.05, 0.95]) { const p = swing(t); steel.push(between(p, [p[0], heartRoof(p[0], p[2]) + 0.1, p[2]], 0.045, 6)); }
  }
  blockMesh(b, 'drum', mergeGeometries(steel.map((g) => g.toNonIndexed())), false);

  // Reeds along the shore, clear of the dock, the landing and the causeway.
  const rim = pondOutline(-0.015);
  for (const [i, [x, z]] of rim.entries()) {
    const deg = i * 7.5;
    if ((deg > 5 && deg < 62) || (deg > 268 && deg < 350)) continue;
    for (let n = 0; n < 3; n++) if (random() < 0.62) {
      const h = beds.between(0.35, 0.95);
      beds.clump(random() < 0.6 ? 'leafLight' : 'leaf', [x + beds.between(-0.7, 0.7), GROUND + h * 0.5, z + beds.between(-0.5, 0.5)], beds.between(0.2, 0.42), h * 0.65);
    }
  }
  // In the shade under the balcony, and along the front of the block.
  beds.bed([[91, UNDERCROFT.back], [114.8, UNDERCROFT.back], [114.8, -75.1], [91, -75.1]], GROUND - 0.02, GROUND + 0.45, 1.2, ['leafDeep', 'leafDeep', 'leaf'], 0.75);
  beds.bed([[97.6, -75.78], [108.4, -75.78], [108.4, -74.7], [97.6, -74.7]], ARRIVAL - 0.02, ARRIVAL + 0.45, 1, ['leaf', 'leafLight', 'leafDeep'], 0.6);
  for (const layer of [beds, canopy, vines]) layer.build();
}

function light(b: LevelBuilder) {
  // Grow panels stand in the vault's risers, brightest over the far side, so the room glows toward you from the door.
  const panel = (tier: number, from: number, to: number, color: number, intensity: number) => {
    const list: [V3, V3, V3, V3][] = [], r = TIERS[tier + 1] - 0.006;
    for (let deg = from; deg < to; deg += 4.5) {
      const next = Math.min(to, deg + 4.5), [ax, az] = drumAt(r, deg), [cx, cz] = drumAt(r, next);
      const span = (d: number) => [tierHeight(tier, d) + 0.35, tierHeight(tier + 1, d) - 0.35];
      const [a0, a1] = span(deg), [c0, c1] = span(next);
      list.push([[ax, a0, az], [cx, c0, cz], [cx, c1, cz], [ax, a1, az]]);
    }
    b.glow(quads(list), color, intensity);
  };
  for (const [from, to] of [[12, 40], [44, 72], [76, 106], [110, 138], [142, 170]]) panel(0, from, to, PANEL, 1.25);
  for (const [from, to] of [[10, 40], [44, 106], [110, 170]]) panel(1, from, to, PANEL, 1.6);
  for (const [from, to] of [[0, 40], [140, 180]]) panel(2, from, to, ROSE, 1.5);

  const y = GROUND;
  b.lamp([110, y + 14, -63], SUN, 1150, 36);
  b.lamp([88, y + 14, -63], SUN, 950, 34);
  b.lamp([101, y + 12, -46], SUN, 560, 28);
  b.lamp([80, y + 9.5, -45], ROSE, 300, 24);
  b.lamp([102, y + 2.4, -73], 0xffb868, 22, 12);
  const [lx, ly, lz] = DOCK_LAMP;
  b.lamp([lx, ly - 0.2, lz], 0xffc982, 13, 10);
  const beam = (pos: V3, to: V3, intensity: number, angle: number, strength: number) => {
    const dir = new THREE.Vector3(...to).sub(new THREE.Vector3(...pos)), len = dir.length();
    b.lamp(pos, SUN, intensity, len * 1.4, { spot: { dir: dir.normalize().toArray(), angle, len, beam: strength, motes: true } });
  };
  beam([lx + 1.2, y + 12.6, lz + 1.4], [CRADLE[0] + 0.6, y, CRADLE[2] + 0.8], 800, 0.2, 0.42);
  beam([84.5, y + 15.5, -64], [75.5, WEST_TERRACE, -59], 1300, 0.28, 0.34);
  beam([90, y + 14.6, -46], [87, WAKE_TERRACE, -37.5], 1100, 0.26, 0.34);
}

function sounds(b: LevelBuilder) {
  const y = GROUND, { sounds } = b.data;
  for (const [x, up, z] of [[111, 8, -76], [82, 9, -71], [70, 8, -50], [96, 7, -33], [126, 7, -42]]) sounds.push({ kind: 'fan', pos: [x, y + up, z] });
  for (const pos of [[104, y + 3, -70.5], [121.5, y + 0.2, -51.5]] as V3[]) sounds.push({ kind: 'drip', pos });
  for (const [from, to] of [
    [[98.6, y + 4.5, -69.1], [98.6, y + 0.02, -68.95]], [[83.1, y + 1.05, -57], [83.2, y + 0.02, -57]], [[107, y + 4.5, -67.5], [107, y + 0.02, -67.35]],
  ] as [V3, V3][]) b.waterFlow({ kind: 'trickle', from, to, width: 0.07, tint: 0xd8e6c8 });
}

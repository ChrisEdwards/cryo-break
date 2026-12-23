// The thaw corridor (zone B): pod bay to atrium, over the gap between the vault's deck and the hull's. What stops you, what
// you fight and what you pick up. How it looks: thaw-*.ts.
import * as THREE from 'three';
import { at, torus } from '../../render/models';
import * as F from '../../game/furniture';
import { G_RAIL } from '../../game/physics';
import { type LevelBuilder, type SpawnDef } from '../../game/level';
import { deck, floorPlan } from '../kit/floor';
import { collidersOnly, Part } from '../kit/paint';
import { box } from '../kit/shape';
import { DECK } from './podbay';
import { door } from './doors';
import { buildBreak } from './thaw-break';
import { buildDock, cachePanels, cradle, shutterLeaf } from './thaw-dock';
import { inThaw, thawBounce, thawLamps } from './thaw-light';
import { ALCOVE, ARCH, CACHE, FAR, gable, HALF, HULL, lung, NEAR, PIT, roofAt, SHUTTER, WIDE } from './thaw-plan';
import { buildWalk } from './thaw-walk';

const FLOOR = 'thaw-deck', SWELL = [NEAR, FAR] as const;
const over = (z: number) => z < SWELL[0] && z > SWELL[1];

/** Everything that stops a body, where it has always stood. Over the pit the walls you see lie up to a metre behind that line:
 * there bodies meet a guard shots pass through, and shots go on to the bellows. */
function solids(b: LevelBuilder) {
  // Walls: the pit's edges are cut away above the deck and stood up again as guards.
  const cut = HULL.flatMap(([x, z], i) => { const [x1, z1] = HULL[(i + 1) % HULL.length]!, m = (z + z1) / 2; return over(m) && Math.abs(x) + Math.abs(x1) > 2 * HALF + 0.1 ? [{ at: [(x + x1) / 2, m] as [number, number], w: Math.hypot(x1 - x, z1 - z) + 1.2, h: 12 }] : []; });
  b.shell(HULL.map(([x, z]) => [x, z]), 0, {
    wall: 'hull', floor: 'floor', ceil: 'hullDark', ceilAt: (x, z) => over(z) ? 8.4 : roofAt(x, z), noFloor: true, wallY0: PIT.floor, res: 0.5, conduit: false,
    open: [{ at: [0, -25], w: 3, h: 3.5 }, { at: [0, -60], w: 3, h: 3.5 }, { at: [HALF, CACHE], w: 2, h: 2.3 }, { at: [HALF, ALCOVE], w: 1.6, h: 2.4 }, ...cut] });
  for (const s of [-1, 1]) {
    const line = [[HALF, -33], [WIDE, -35.5], [WIDE, -44.5], [HALF, -47]] as const;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1]!, [cx, cz] = line[i]!, l = Math.hypot(cx - ax, cz - az), nx = -(cz - az) / l, nz = (cx - ax) / l, t = 0.25; // (its face on the line, its thickness behind)
      b.physics.addRail(new THREE.Vector3(s * (ax + nx * t), 0, az + nz * t), new THREE.Vector3(s * (cx + nx * t), 0, cz + nz * t), 5.5, t);
    }
  }
  const lid = (x0: number, x1: number) => { const a = new THREE.Vector3(x0, gable(x0), -40), c = new THREE.Vector3(x1, gable(x1), -40), d = c.clone().sub(a); b.physics.addStaticBox(a.add(c).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.2, 0)), new THREE.Vector3(d.length() / 2, 0.2, (SWELL[0] - SWELL[1]) / 2), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.atan2(d.y, d.x))).setCollisionGroups(G_RAIL); };
  lid(-4.6, 0); lid(0, 4.6);
  // The bellows, for shots, sparks and whatever is thrown. (Its foot keeps behind the guards, or bodies snag on its facets.)
  const pos: number[] = [], N = 14, M = 14, at = (i: number, j: number) => { const side = Math.abs(j / M - 0.5) * 2; return lung(j / M, SWELL[0] + (SWELL[1] - SWELL[0]) * i / N, 0.18 - 0.36 * Math.max(0, side - 0.7) / 0.3).p; }, foot = (i: number, s: number) => { const [x, , z] = at(i, s < 0 ? 0 : M); return [x, 0, z]; };
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) pos.push(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j), ...at(i + 1, j + 1), ...at(i, j + 1));
    for (const s of [-1, 1]) { const j = s < 0 ? 0 : M; pos.push(...foot(i, s), ...foot(i + 1, s), ...at(i + 1, j), ...foot(i, s), ...at(i + 1, j), ...at(i, j)); }
  }
  b.physics.addStaticTrimesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)));
  // Decks, and the pit's floor.
  b.box([-4.5, -0.5, -36], [4.5, 0, -24.5], 'floor'); b.box([-4.5, -0.5, -60.5], [4.5, 0, -44], 'floor');
  b.floorInset([-1.3, -35.6], [1.3, -25.4], 0, 'deckPaint'); b.floorInset([-1.3, -59.6], [1.3, -44.5], 0, 'deckPaint');
  b.box([-4.5, -4, -44], [4.5, PIT.floor, -36], 'concrete');
  // The locker, its shelf, and the cache.
  b.room([3.5, 0, -31], [4.7, 2.6, -29], { wall: 'hullDark', floor: 'floor', ceil: 'hullDark', ribs: 0, open: [{ wall: 'w', c: ALCOVE, w: 1.6, h: 2.4 }] });
  b.box([3.9, 0, -30.8], [4.7, 0.9, -29.2], 'steel', true, 0.04);
  b.room([3.5, 0, -54], [6.5, 2.6, -50], { wall: 'hullDark', floor: 'grate', ceil: 'hullDark', ribs: 0, open: [{ wall: 'w', c: CACHE, w: 2, h: 2.3 }] });
  // The shutter's jambs and header, the arch's posts, the barricade.
  b.box([-2.65, 0, SHUTTER - 0.45], [-2.1, 5.5, SHUTTER + 0.45], 'hullDark'); b.box([2.1, 0, SHUTTER - 0.45], [2.65, 5.5, SHUTTER + 0.45], 'hullDark');
  b.box([-2.1, 3.5, SHUTTER - 0.45], [2.1, 5.5, SHUTTER + 0.45], 'hullDark'); b.doorFrame([0, 0, SHUTTER], 'x', 4.2, 3.5, 0xffffff, 1);
  F.deconArch(b, ARCH, 2.3); b.crate(-1.95, -32.2, 1.0, 1.0); b.crate(1.95, -31.8, 0.8, 0.9);
}

function floors(b: LevelBuilder) {
  floorPlan(b, {
    name: FLOOR, outline: HULL, levels: [0], base: 'tread',
    colors: { tread: 0x3a3e4d, epoxy: 0x3a3f4d, rubber: 0x373842 }, flecks: 0.3,
    zones: [
      { finish: 'rubber', shape: { rect: [-HALF, NEAR, HALF, ARCH - 0.6] }, why: 'The one soft thing on the deck, for people who came out of the ice barefoot' },
      { finish: 'epoxy', shape: { rect: [-1.15, NEAR, 1.15, -25] }, why: 'Where the pod sledge runs' }, { finish: 'epoxy', shape: { rect: [-1.15, -60, 1.15, FAR] }, why: 'Where the pod sledge runs' },
      { finish: 'epoxy', shape: { rect: [-1.15, -35.6, 1.15, NEAR] }, why: 'Where the pod sledge runs' }, { finish: 'epoxy', shape: { rect: [-1.15, FAR, 1.15, -44.4] }, why: 'Where the pod sledge runs' },
    ],
    traffic: [{ path: [[0, -25], [0.3, -30], [0, -35.6]], width: 1.4 }, { path: [[0, -44.4], [0, -60]], width: 1.4 }],
    finish: (m) => { thawBounce().apply(m, '1.7'); }, wet: { film: 0.42, rough: 0.25, sky: 0x7c88b4 },
  });
  const near = HULL.filter(([, z]) => z > PIT.z0), far = HULL.filter(([, z]) => z < PIT.z1);
  deck(b, FLOOR, [...near.slice(0, 3), [WIDE, PIT.z0 + 0.02], [-WIDE, PIT.z0 + 0.02], ...near.slice(3)], 0);
  deck(b, FLOOR, [[WIDE, PIT.z1 - 0.02], ...far, [-WIDE, PIT.z1 - 0.02]], 0);
  // The dashes down the middle, a metre and a half apart.
  const p = new Part(); for (let z = -28.4; z > -59.4; z -= 0.62) if (z > -35.4 || z < -44.6) p.add('yellow', box(0.07, 0.004, 0.36, 0, { open: ['-y'] }).translate(0, 0.003, z), { shadow: false }); inThaw(b, () => p.place(b, [0, 0, 0]));
}

export function buildThaw(b: LevelBuilder) {
  const D = b.data;
  // ---------------- B. THAW CORRIDOR ----------------
  D.zones.push({ id: 'B', name: 'THAW CORRIDOR', min: [-4.1, -4, -60], max: [4.1, 7, -25], reverb: 'corridor', fog: 0x1b2036, fogDensity: 0.012, checkpoint: [0, 0, -27], yaw: 0, sees: ['A@dA', 'C@dB'], exposure: 1.16, rich: 0.4, sky: 0xc9cfe6, ground: 0x3a3f58, amb: 0.3 });
  collidersOnly(b, () => solids(b));
  floors(b);
  inThaw(b, () => { buildWalk(b); buildBreak(b); buildDock(b); shells(b); });
  D.pits.push({ min: [-4, -4, -44], max: [4, -1.2, -36], respawn: [0, 0, -34.5] });
  D.pickups.push({ kind: 'pulse', pos: [4.0, 1.25, -30] });
  // secret S4 cache behind a bolted panel
  D.fracts.push({ id: 'S4panel', min: [2.5, 0, -53], max: [2.75, 2.3, -51], kind: 'panel', hp: 40, secret: 'S4', chunks: cachePanels() });
  D.pickups.push({ kind: 'cells', pos: [4.5, 0.6, -52], amount: 60, flag: 'S4' }, { kind: 'health', pos: [5.2, 0.6, -53], amount: 25 });
  D.triggers.push({ id: 'secret_S4', min: [3.5, 0, -54], max: [6.5, 2.6, -50], once: true });

  // The isolation shutter keeps the coolant and the docked Wasps out of the cross-trench firefight.
  D.doors.push({ id: 'corridor_shutter', pos: [0, 1.75, SHUTTER], size: [4.2, 3.5, 0.3], axis: 'x', openOn: 'corridor_fight', leaf: shutterLeaf() });

  const reserve = ([[1, -53.8, -52.8], [-1, -55.8, -56.9]] as const).map<SpawnDef>(([side, dockZ, canisterZ]) => {
    const dockX = side * 0.95, canisterX = side * 1.65;
    D.canisters.push([canisterX, 0, canisterZ]);
    b.floorInset([canisterX - 0.48, canisterZ - 0.48], [canisterX + 0.48, canisterZ + 0.48], 0.012, 'hazard', null);
    b.geo('steel', at(torus(0.36, 0.025, 6, 24), canisterX, 0.025, canisterZ, Math.PI / 2));
    inThaw(b, () => cradle([dockX, 2.83, dockZ]).place(b, [dockX, 2.83, dockZ]), true);
    b.lamp([canisterX, 2.9, canisterZ], 0x5fe3f0, 1.5, 3);
    return { type: 'wasp', pos: [dockX, 2.27, dockZ], hang: true, yaw: Math.PI };
  });
  D.triggers.push({ id: 'corridor_fight', min: [-4, -0.2, -60], max: [4, 5, -44.05], once: true });
  D.waves.push({ id: 'corridorW', trigger: 'corridor_fight', waves: [[{ type: 'wasp', pos: [0.4, 2.55, -47.5] }]] });
  D.waves.push({ id: 'corridorReserve', trigger: 'corridor_release', waves: [reserve] });

  door(b, 'dB', [0, 0, -60.5], 'x', { window: true });
  thawLamps(b);
}

/** Dark behind every joint, and the only part of the walls the lamps see. */
function shells(b: LevelBuilder) {
  const p = new Part(), slab = { batch: 'shadow-shell', shadow: true } as const, sheet = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => p.add('black', box(x1 - x0, y1 - y0, Math.abs(z1 - z0), 0.002).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), slab);
  for (const s of [-1, 1]) {
    // (the alcove and the cache keep their own light in with their own walls)
    const side = (z0: number, z1: number, x: number, y0: number, y1: number) => sheet(Math.min(s * x, s * (x + 0.04)), Math.max(s * x, s * (x + 0.04)), y0, y1, z0, z1);
    side(-24.8, NEAR, 4.9, -0.1, 5.4); side(NEAR, FAR, 5.5, -0.1, 7.6); side(FAR, -60.3, s > 0 ? 6.7 : 3.1, -0.1, 5.6);
  }
  sheet(-5, 5, 4.86, 4.9, -24.8, NEAR); sheet(-5.5, 5.5, 7.5, 7.54, NEAR, FAR); sheet(-6.7, 6.7, 5.5, 5.54, FAR, -60.3);
  p.place(b, [0, 0, 0]);
  // Black behind the walls and under the thresholds, so that a joint shows dark and not the level outside.
  const dark = new Part(), back = (side: number, z0: number, z1: number, y0 = -0.03, y1 = 4.2, x = 2.74) => dark.add('black', box(0.02, y1 - y0, z0 - z1, 0).translate(side * x, (y0 + y1) / 2, (z0 + z1) / 2), {});
  back(-1, -25, NEAR - 0.2, -0.03, 4.2, 3.06); back(1, -25, -29.02); back(1, -30.98, NEAR - 0.2); back(1, -29.02, -30.98, 2.62);
  back(-1, FAR + 0.2, -60); back(1, FAR + 0.2, CACHE + 1.04); back(1, CACHE - 1.04, -60); back(1, CACHE + 1.04, CACHE - 1.04, 2.4);
  for (const [z0, z1] of [[-25, NEAR], [FAR, -60]] as const) for (const s of [-1, 1]) dark.add('black', box(0.9, 0.02, z0 - z1, 0, { open: ['-y'] }).translate(s * 2.75, -0.03, (z0 + z1) / 2), {});
  dark.place(b, [0, 0, 0]);
}

/** Screens, signs and the cable that still sparks, in their own housings and materials. */
export function dressThaw(b: LevelBuilder) {
  F.chair(b, 0.95, 0, -33.2, 2.4, true);
  F.wallScreen(b, -2.48, 1.7, -49.5, -Math.PI / 2, 'denied', 0.8);
  F.hullMonitor(b, 0, 4.31, SHUTTER + 0.46, Math.PI, 1.0, DECK, { conduit: 0.34 });
  F.sign(b, -2.48, 2.4, -30.4, -Math.PI / 2, 'muster', 1.0);
  F.sign(b, 0, 4.1, -59.97, Math.PI, 'atrium', 1.0);
  F.extinguisher(b, 2.48, 0, -57.5, Math.PI / 2);
  b.data.sounds.push({ kind: 'steam', pos: [0, 3.0, ARCH] });
  F.cable(b, [[-2.48, 3.75, -48.7], [-2.25, 3.5, -48.55], [-2.05, 3.05, -48.4], [-1.98, 2.75, -48.35]], 0.022); // torn conduit feed, still live
  F.cable(b, [[0.42, 5.1, -52.1], [0.5, 4.8, -52.05], [0.36, 4.45, -52], [0.3, 4.15, -52]], 0.018); // and the one over the dock
}

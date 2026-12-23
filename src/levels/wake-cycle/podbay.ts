// Zone A: CRYO-BAY 2, where you wake. Rebuilt around the cryo-stasis unit (cryopod.ts) at full scale:
//   - the nave: a tall ribbed vault, a raised head dais where your pod stands between your wife's (2-08) and your
//     daughter's (2-09), side daises with the bay's sleepers lying back in their pods, a sunken coolant trench under
//     real bar grating down the middle, the maintenance bench with the Arc-Wrench;
//   - the glazing: both long walls are glass from the kick rail to the vault, and through them the stacks of the
//     neighbouring bays (BAY 1 west, BAY 3 east): terraces of sleepers rising away into the cold, a lit riser under
//     every rank, a gantry crane parked over them (the instanced pods and the crane are built live: stacks.ts);
//   - the secret (S1): a service hatch in the west glazing opens onto a bridge over the stacks to rank 2's walkway,
//     where someone hid for a while.
// Your own pod's base is built here; its capsule moves (it swings upright at the thaw) so the script builds it live.
import { door } from './doors';
import * as THREE from 'three';
import * as F from '../../game/furniture';
import { Prop } from '../../game/furniture';
import type { LevelBuilder, V3 } from '../../game/level';
import { at, cbox, cyl } from '../../render/models';
import { collidersOnly } from '../kit/paint';
import { buildFloor, DECKS } from './podbay-floor';
import { bayGlass, inBay } from './podbay-light';
import { buildShell, DAIS, EXIT_LAMP, NAVE, PANES, SPRING, vault } from './podbay-shell';
import { POD, GLASS_P, STAND_P, placePod, podBase, podSolids, sleeperPod, registerPodMaterials, wallDecal, tabletScreen } from './cryopod';
import { BAY_LAMPS, STACKS, stacksHall, walkGrate, walkRail } from './stacks-hall';
export { STACKS };

export { DAIS };
/** the deck Level 1's live screens read (HULL ΔT) */
export const DECK = 'DECK 2';
/** your pod (2-07): the floor point under its hinge line, and its yaw */
export const YOUR_POD = new THREE.Vector3(0, DAIS, -1.6);
/** the pods the stacks draw live (instanced): every rank and column except where the bridge passes and west rank 2 (built here, close up) */
export function stackSlots(): { side: 1 | -1; rank: number; col: number; x: number; y: number; z: number }[] {
  const out: ReturnType<typeof stackSlots> = [];
  for (const side of [-1, 1] as const) STACKS.rankX.forEach((x, rank) => STACKS.cols.forEach((z, col) => {
    if (side < 0 && rank === 2) return; // hero pods along the walkway
    if (side < 0 && rank === 1 && Math.abs(z - STACKS.bridgeZ) < 1) return; // the bridge passes over here
    out.push({ side, rank, col, x: side * x, y: STACKS.rankY[rank]!, z });
  }));
  return out;
}
export function deckSlots() {
  const { y, x, shift, from, to } = DECKS;
  return y.flatMap((floor, k) => ([-1, 1] as const).flatMap((side) => Array.from({ length: 5 }, (_, i) => ({ side, x: side * x[k]!, y: floor, z: from - 0.6 - (shift[k]! + (side > 0 ? 2 : 0)) % 4 - 4 * i })).filter(({ z }) => z > to + 0.4)));
}

/** Bar grating to walk on, `x0,z0` to `x1,z1`. */
function grate(b: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number, along: 'x' | 'z') {
  walkGrate(x0, z0, x1, z1, y, along).place(b, [0, 0, 0]);
  b.physics_box([(x0 + x1) / 2, y - 0.05, (z0 + z1) / 2], [(x1 - x0) / 2, 0.05, (z1 - z0) / 2]);
  b.surface([x0, y - 0.1, z0], [x1, y, z1], 'grate'); // footsteps ring on it
}
/** A guard rail, with a tall invisible collider so that nobody vaults it into the stacks. */
function rail(b: LevelBuilder, a: [number, number], c: [number, number], y: number) {
  walkRail(a, c, y).place(b, [0, 0, 0]);
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
  b.physics.addStaticBox(new THREE.Vector3((a[0] + c[0]) / 2, y + 1.5, (a[1] + c[1]) / 2), new THREE.Vector3(L / 2, 1.5, 0.05), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(c[1] - a[1], c[0] - a[0])));
}

export function buildPodBay(b: LevelBuilder) {
  const D = b.data;
  registerPodMaterials(b);
  D.zones.push({ id: 'A', name: 'CRYO-BAY 2', quiet: true, cold: 0.8, min: [-31, -4.5, -24], max: [31, 16, 1.2], reverb: 'vault', fog: 0x0c1222, fogDensity: 0.012, checkpoint: [0, 0, -6], yaw: 0, sees: ['B@dA', 'C@dB'], exposure: 1.1, sky: 0xaab4d8, ground: 0x1a1d2a, amb: 0.36 });

  // ---------------- the nave: what stops you here, what you see of it in podbay-shell.ts and podbay-floor.ts
  const glass = bayGlass(b);
  collidersOnly(b, () => {
    b.shell(NAVE as [number, number][], 0, { wall: 'hull', floor: 'floor', ceil: 'hullDark', ceilAt: (x) => vault(x), noFloor: true, ribs: 0,
      open: [{ at: [0, -24], w: 3, h: 3.5 }, { at: [-8, STACKS.bridgeZ], w: 1.4, h: 2.2, y0: DAIS }, ...[-1, 1].flatMap((s) => PANES(s).map(({ z, w, h, y0 }) => ({ at: [s * 8, z] as [number, number], w, h, y0 })))] });
    b.box([-8, -0.5, -3], [8, DAIS, 1], 'floor');
    b.box([-8, -0.5, -21], [-4.4, DAIS, -3], 'floor'); b.box([4.4, -0.5, -21], [8, DAIS, -3], 'floor');
    b.box([-4.4, -0.5, -3.5], [4.4, DAIS / 2, -3], 'deckPaint'); // the step down from the head dais
    for (const s of [-1, 1]) b.box([Math.min(s * 4.0, s * 4.4), -0.5, -21], [Math.max(s * 4.0, s * 4.4), DAIS / 2, -3.5], 'deckPaint'); // and off the side daises
    b.box([-4.0, -0.5, -24], [-0.9, 0, -3.5], 'floor'); b.box([0.9, -0.5, -24], [4.0, 0, -3.5], 'floor');
    b.box([-0.9, -0.5, -5], [0.9, 0, -3.5], 'floor'); b.box([-0.9, -0.5, -24], [0.9, 0, -22], 'floor');
    b.box([-8, -0.5, -24], [-4, 0, -21], 'floor'); b.box([4, -0.5, -24], [8, 0, -21], 'floor');
    // Whatever drops through the grating still lands, on a floor you can't see.
    b.box([-0.95, -0.9, -22], [0.95, -0.7, -5], 'concrete');
  });
  for (const s of [-1, 1]) for (const { z, w, h, y0 } of PANES(s)) b.box([s * 8 - 0.02, y0, z - w / 2], [s * 8 + 0.02, y0 + h, z + w / 2], glass, true);
  inBay(b, () => buildShell(b));
  inBay(b, () => buildFloor(b));
  b.physics_box([0, -0.05, -13.5], [0.9, 0.05, 8.5]); b.surface([-0.9, -0.1, -22], [0.9, 0, -5], 'grate'); // footsteps ring on it
  b.lamp([0, -3.6, -13.5], 0xa8ccff, 16, 13, { flicker: 'breathe', seed: 4 }); // cold light up through the grating

  // ---------------- the head dais: your pod between your family's; the manifold header on the front wall
  const yours = new Prop();
  podSolids(yours, 0);
  tabletScreen(yours, 'pod', 'POD 2-07'); // your pod's own unit display (the script drives it)
  placePod(b, podBase(), yours, YOUR_POD.x, YOUR_POD.y, YOUR_POD.z);
  yourPodWalls(b);
  D.fracts.push({ id: 'podGlass', min: [YOUR_POD.x - GLASS_P.w / 2, YOUR_POD.y + GLASS_P.c.y - GLASS_P.h / 2, YOUR_POD.z + GLASS_P.c.z - 0.02], max: [YOUR_POD.x + GLASS_P.w / 2, YOUR_POD.y + GLASS_P.c.y + GLASS_P.h / 2, YOUR_POD.z + GLASS_P.c.z + 0.02], kind: 'glass', hp: 3, round: POD.win.r });
  D.start = [YOUR_POD.x + STAND_P.x, YOUR_POD.y + STAND_P.y, YOUR_POD.z + STAND_P.z]; D.startYaw = 0;
  // the family: 2-09 (your daughter) on your left, 2-08 (your wife) on your right, turned a touch toward you
  sleeperPod(b, { number: '2-09', occupant: 'child', lot: 2, frosted: true, seed: 3 }, -2.55, DAIS, -1.45, -0.16);
  sleeperPod(b, { number: '2-08', occupant: 'adult', lot: 1, frosted: true, seed: 6 }, 2.55, DAIS, -1.45, 0.16);
  collidersOnly(b, () => {
    for (const [y, r] of [[3.3, 0.16], [3.75, 0.12], [4.12, 0.09]] as const) b.pipe([-6.2, y, 0.7], [6.2, y, 0.7], r, 'pipe');
    for (const x of [-2.55, 0, 2.55]) b.pipe([x + 0.4, 3.3, 0.7], [x + 0.4, DAIS, 0.7], 0.07, 'pipe');
    for (const s of [-1, 1]) b.pipe([s * 7.6, 9.8, -1.4], [s * 7.6, 9.8, -21.4], 0.2, 'pipe');
  });
  wallDecal(b, 'bay2', [0, 7.0, 0.985], 4.2, 1.97, '-z');
  wallDecal(b, 'ln2', [-3.2, 4.45, 0.985], 1.6, 0.41, '-z');

  // ---------------- the side daises: the bay's sleepers, lying back
  const side: [number, number, string, 'adult' | 'child'][] = [[-1, -6, '2-01', 'adult'], [-1, -11, '2-02', 'adult'], [-1, -16, '2-03', 'child'], [1, -6, '2-04', 'adult'], [1, -11, '2-05', 'adult'], [1, -16, '2-06', 'adult']];
  side.forEach(([s, z, n, who], i) => sleeperPod(b, { number: n, occupant: who, lot: i % 2 ? 2 : 1, seed: i + 7 }, s * 5.6, DAIS, z, s * Math.PI / 2)); // canopies up and in, toward the aisle

  // ---------------- the maintenance bench (the Arc-Wrench), the night-watch desk, lockers, cables, signs
  workbench().place(b, 3.55, 0, -13, Math.PI / 2);
  b.strip([3.98, 1.62, -13.85], [4.0, 2.3, -13.65], 0x5cf0a0, 1.1);
  D.pickups.push({ kind: 'wrench', pos: [3.4, 1.25, -13] });
  b.bulb(3.99, 2.62, -13, Math.PI / 2, { intensity: 7, dist: 6 });
  F.wallScreen(b, 3.99, 1.85, -12.6, Math.PI / 2, 'crewlog', 0.62); // the chief engineer's log, by the wrench
  F.terminal(b, -3.8, 0.05, -22.6, Math.PI, ['status', 'roster'], { chair: 'pushed' });
  // the deck's hull monitor beside the exit, facing the pods: the first thing it shows you is the standing order
  F.hullMonitor(b, 3.45, 1.95, -24, Math.PI, 1.0, DECK);
  F.lockers(b, 4.6, DAIS, 0.65, 0, 3, 1);
  F.toolCart(b, 2.2, 0, -15.6, 0.3);
  F.cable(b, [[0.9, DAIS + 0.03, -0.4], [1.6, DAIS + 0.02, -2.6], [1.5, 0.19, -3.25], [1.2, 0.03, -4.6], [0.95, 0.03, -5.2]]);
  F.cable(b, [[-3.2, 0.03, -22.2], [-2.6, 0.03, -19], [-2.4, 0.03, -12], [-3.9, 0.2, -11.6], [-4.5, DAIS + 0.03, -11.2]], 0.025);
  F.sign(b, -3.2, 4.3, -23.98, Math.PI, 'cryobay', 1.4);
  F.sign(b, -6.98, 2.9, -0.02, -Math.PI / 4, 'quiet', 1.1);
  F.extinguisher(b, 7.98, DAIS, -16.0, Math.PI / 2);

  // ---------------- light: high pendants on long drops, each pod's own cold glow, the red wake beacon by the exit
  for (const s of [-1, 1]) for (const z of [-7.6, -16.4]) b.lamp([s * 5.4, SPRING - 1.2, z], 0xdbe1f4, 70, 18, { seed: s + z });
  b.lamp([EXIT_LAMP[0], EXIT_LAMP[1] - 0.25, EXIT_LAMP[2] + 0.5], 0xffb673, 9, 8, { seed: 5 }); // the way out
  // your pod's interior light (the script carries it with the capsule while it swings upright)
  b.lamp([YOUR_POD.x, YOUR_POD.y + 2.3, YOUR_POD.z - 0.3], 0x9fd8ff, 2.6, 2.6, { flicker: 'breathe', seed: 9 });
  for (const [x, z] of [[-2.55, -1.45], [2.55, -1.45], [-5.6, -6], [-5.6, -11], [-5.6, -16], [5.6, -6], [5.6, -11], [5.6, -16]]) b.lamp([x + (Math.abs(x) > 4 ? -Math.sign(x) * 0.2 : 0), DAIS + 1.6, z + (Math.abs(x) < 4 ? 0.1 : 0)], 0x8fc8ff, 1.6, 3.2, { flicker: 'breathe', seed: Math.round(x * 7 - z) });
  b.beacon(1.62, 3.75, -24.0, { intensity: 10, dist: 10 });

  // ---------------- the stacks: BAY 1 (west) and BAY 3 (east) seen through the glass
  for (const s of [-1, 1] as const) {
    inBay(b, () => stacksHall(b, s));
    // The bay's number, big, on the back wall.
    wallDecal(b, s < 0 ? 'bay1' : 'bay3', [s * (STACKS.back - 0.02), 9.2, -12], 7, 3.3, s < 0 ? '+x' : '-x');
    for (const [x, y, z] of BAY_LAMPS) b.lamp([s * x, y - 0.4, z], 0xb4c4f0, 22, 14, { seed: x + z * 3 });
  }

  // ---------------- the secret (S1): a service hatch, a bridge over the stacks, a hideout on rank 2's walkway
  const bz = STACKS.bridgeZ, wx = -(STACKS.rankX[2]! - STACKS.walk), wy = DAIS;
  D.fracts.push({ id: 'pod13', min: [-8.14, DAIS, bz - 0.7], max: [-7.86, DAIS + 2.2, bz + 0.7], kind: 'panel', hp: 2, secret: 'S1' });
  wallDecal(b, 'stacks', [-7.84, DAIS + 2.55, bz], 1.5, 0.27, '+x');
  inBay(b, () => {
    grate(b, wx, bz - 0.6, -8.0, bz + 0.6, wy, 'x');
    rail(b, [-8.1, bz - 0.62], [wx, bz - 0.62], wy); rail(b, [-8.1, bz + 0.62], [wx, bz + 0.62], wy);
    grate(b, wx - 0.97, -23.2, wx, -0.8, wy, 'z');
    rail(b, [wx, -0.8], [wx, bz + 0.62], wy); rail(b, [wx, bz - 0.62], [wx, -23.2], wy);
    rail(b, [wx - 0.97, -0.8], [wx, -0.8], wy); rail(b, [wx - 0.97, -23.2], [wx, -23.2], wy);
  });
  // rank 2's sleepers along the walkway, close enough to read their numbers' absence: bay 1 has its own (never mind)
  STACKS.cols.forEach((z, i) => sleeperPod(b, { occupant: i % 4 === 3 ? 'child' : 'adult', lot: i % 3 ? 1 : 2, seed: i }, -STACKS.rankX[2]!, wy, z, -Math.PI / 2)); // facing the walkway and the nave
  // the hideout at the walkway's north end: a bedroll, a lamp spliced into the walkway's conduit, a stash
  F.bedroll(b, wx - 0.5, wy, -2.0, Math.PI / 2);
  b.bulb(wx - 0.05, wy + 2.1, -1.6, -Math.PI / 2, { flicker: 'faulty', intensity: 4 });
  F.cable(b, [[wx - 0.05, wy + 2.05, -1.6], [wx + 0.02, wy + 1.4, -1.4], [wx + 0.02, wy + 0.05, -1.2], [wx - 0.3, wy + 0.04, -0.95]], 0.02);
  D.pickups.push({ kind: 'overcharge', pos: [wx - 0.5, wy + 0.8, -1.4], flag: 'S1' });
  D.triggers.push({ id: 'secret_S1', min: [wx - 1.0, wy - 0.2, -4.5], max: [wx + 0.1, wy + 2.7, -0.8], once: true });
  // a fall into the stacks puts you back on the dais by the hatch
  D.pits.push({ min: [-31, -4.5, -24], max: [-8.4, wy - 1.2, 1], respawn: [-6.8, DAIS, bz + 1.6] });
  D.pits.push({ min: [8.4, -4.5, -24], max: [31, wy - 1.2, 1], respawn: [6.8, DAIS, -18.6] });

  D.dormant.push({ type: 'wasp', pos: [0, 5.5, -19] });
  door(b, 'dA', [0, 0, -24.5], 'x');

  // ---------------- sound
  const snd = (kind: 'pod' | 'fan' | 'drip' | 'spark' | 'steam', ...ps: V3[]) => { for (const pos of ps) D.sounds.push({ kind, pos }); };
  snd('pod', [0, 1.6, -1.6], [-2.55, 1.4, -1.0], [2.55, 1.4, -1.0], ...side.map(([s, z]) => [s * 6.2, 1.4, z] as V3));
  snd('fan', [-7.9, 6, -10], [7.9, 6, -18], [0, 10, 0.6]);
  snd('drip', [7.4, 9.4, -21], [0.3, -0.6, -9]);
  snd('steam', [0, -0.4, -16]);
  snd('spark', [wx - 0.05, wy + 2.1, -1.6]);
  snd('fan', [-20, 6, -12], [20, 6, -12]);
}

/** the bay's maintenance bench: a steel top on a drawer pedestal, a pegboard of tools, a vise, a parts tray, a mug
 *  gone cold eleven years ago. Local frame: front -z, 2 m wide, 0.9 deep, back board at +z */
function workbench(): Prop {
  const p = new Prop();
  p.add('steel', at(cbox(2.0, 0.06, 0.9, 0.012), 0, 0.92, 0));
  p.add('rubber', at(cbox(1.3, 0.008, 0.6, 0.003), -0.25, 0.954, -0.05)); // work mat
  for (const [x, z] of [[-0.94, -0.4], [-0.94, 0.4]]) p.add('gunmetal', at(cbox(0.06, 0.89, 0.06, 0.008), x, 0.445, z));
  p.add('gunmetal', at(cbox(1.2, 0.04, 0.8, 0.008), -0.35, 0.2, 0)); // lower shelf
  // the drawer pedestal on the right
  p.add('podWhite2', at(cbox(0.6, 0.86, 0.82, 0.015), 0.68, 0.45, 0.01));
  for (let i = 0; i < 4; i++) { const y = 0.16 + i * 0.2; p.add('podWhite', at(cbox(0.54, 0.17, 0.02, 0.006), 0.68, y, -0.41)); p.add('steel', at(cbox(0.22, 0.02, 0.03, 0.006), 0.68, y + 0.05, -0.43)); }
  // the back board: pegboard with tools hung on it, a shelf
  p.add('hullDark', at(cbox(2.0, 1.45, 0.06, 0.01), 0, 1.68, 0.44));
  p.add('vent', at(cbox(1.5, 0.9, 0.01, 0.003), -0.15, 1.6, 0.405));
  p.add('gunmetal', at(cbox(2.0, 0.03, 0.25, 0.006), 0, 2.32, 0.3));
  for (const [x, y, w, h, r] of [[-0.75, 1.55, 0.05, 0.34, 0.2], [-0.62, 1.58, 0.04, 0.3, -0.15], [-0.48, 1.6, 0.06, 0.26, 0], [-0.3, 1.5, 0.22, 0.04, 0], [-0.3, 1.7, 0.18, 0.04, 0], [0.0, 1.6, 0.05, 0.36, 0.1]] as const)
    p.add('steel', at(cbox(w, h, 0.02, 0.005), x, y, 0.39, 0, 0, r));
  p.add('emi_ff3a2a_0.5', at(cbox(0.08, 0.05, 0.03, 0.006), -0.62, 1.4, 0.39)); // a red-handled cutter
  // a vise on the left corner, a parts tray, a mug, a coil of cable on the shelf
  p.add('gunmetal', at(cbox(0.16, 0.12, 0.2, 0.01), -0.82, 1.01, -0.3), at(cbox(0.16, 0.1, 0.04, 0.008), -0.82, 1.06, -0.42));
  p.add('steel', at(cyl(0.012, 0.22, 8), -0.82, 1.06, -0.5, Math.PI / 2));
  p.add('podWhite', at(cbox(0.3, 0.04, 0.2, 0.008), 0.25, 0.97, 0.15));
  p.add('podWhite2', at(cyl(0.04, 0.1, 14), 0.55, 1.0, 0.0));
  p.add('hoseBlue', at(cyl(0.16, 0.08, 16), -0.6, 0.26, 0.05));
  p.add('hazard', at(cbox(2.0, 0.02, 0.02, 0.004), 0, 0.89, -0.45));
  p.solid([0, 0.48, 0], [1.0, 0.48, 0.45]);
  return p;
}

/** the walls of your pod's capsule when it stands upright (the live capsule is drawn by the script; these hold you in) */
function yourPodWalls(b: LevelBuilder) {
  const o = YOUR_POD, P = (x: number, y: number, z: number): V3 => [o.x + x, o.y + y, o.z + z];
  const box = (min: V3, max: V3) => b.physics_box([(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2], [(max[0] - min[0]) / 2, (max[1] - min[1]) / 2, (max[2] - min[2]) / 2]);
  const top = POD.PH + POD.top - POD.pivotQ.y, floor = POD.PH + POD.floor - POD.pivotQ.y, front = -POD.D - POD.pivotQ.z, back = POD.D - POD.pivotQ.z;
  const winB = POD.PH + POD.win.y0 - POD.pivotQ.y, winT = POD.PH + POD.win.y1 - POD.pivotQ.y;
  box(P(-0.84, 0.32, front - 0.03), P(0.84, floor, back)); // floor
  for (const k of [-1, 1]) box(P(Math.min(k * 0.64, k * 0.86), floor, front - 0.03), P(Math.max(k * 0.64, k * 0.86), top, back)); // sides
  box(P(-0.86, floor, 0.16), P(0.86, top, back + 0.05)); // the cradle and back
  box(P(-0.86, top - 0.45, front - 0.03), P(0.86, top, back)); // the crown
  for (const k of [-1, 1]) box(P(Math.min(k * 0.5, k * 0.86), floor, front - 0.03), P(Math.max(k * 0.5, k * 0.86), top, front + 0.07)); // window stiles
  box(P(-0.5, winT, front - 0.03), P(0.5, top, front + 0.07)); // header
  box(P(-0.5, 0.32, front - 0.03), P(0.5, winB, front + 0.07)); // sill
}


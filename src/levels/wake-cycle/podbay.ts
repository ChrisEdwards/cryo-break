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
import { at, cbox, cyl, rod, torus } from '../../render/models';
import { box } from '../kit/shape';
import { Part, collidersOnly } from '../kit/paint';
import { POD, GLASS_P, STAND_P, placePod, podBase, podSolids, sleeperPod, registerPodMaterials, wallDecal, tabletScreen } from './cryopod';

/** the deck Level 1's live screens read (HULL ΔT) */
export const DECK = 'DECK 2';
/** the nave's dais height */
export const DAIS = 0.35;
/** your pod (2-07): the floor point under its hinge line, and its yaw */
export const YOUR_POD = new THREE.Vector3(0, DAIS, -1.6);
/** the stacks: ranks of pods rising away from the glazing on each side (hinge-line x and floor y per rank), columns along z */
export const STACKS = {
  glass: 8.3,
  rankX: [9.8, 13.3, 16.8, 20.3, 23.8, 27.3],
  rankY: [-3.85, -1.75, DAIS, 2.45, 4.55, 6.65],
  cols: Array.from({ length: 11 }, (_, i) => -2 - 2 * i),
  back: 30.2, ceil: 12,
  /** the walkway in front of each rank starts this far in front of its hinge line */
  walk: 2.2,
  /** the secret: hatch and bridge at this z, onto rank 2's walkway (west) */
  bridgeZ: -20,
};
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
/** Below the grating bay 2 goes on down: five decks of pods, looking up and in across a well. They stand in every other
 * place, no two decks alike, on open rails: closed ranks would let the first deck hide the four under it. */
export const DECKS = { y: [-3.1, -5.65, -8.2, -10.75, -13.3], x: [2.75, 2.35, 2.05, 1.8, 1.65], shift: [0, 2, 1, 3, 0.5], from: -5, to: -22 };
export function deckSlots() {
  const { y, x, shift, from, to } = DECKS;
  return y.flatMap((floor, k) => ([-1, 1] as const).flatMap((side) => Array.from({ length: 5 }, (_, i) => ({ side, x: side * x[k]!, y: floor, z: from - 0.6 - (shift[k]! + (side > 0 ? 2 : 0)) % 4 - 4 * i })).filter(({ z }) => z > to + 0.4)));
}
const vault = (x: number) => 9.6 + 2.4 * Math.sqrt(Math.max(0, 1 - (x / 8.6) ** 2));

/** bar grating you can see through: bearing bars along `along`, cross rods, a frame; one collider on top */
function barGrate(b: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number, along: 'x' | 'z', collide = true) {
  const p = new Prop(), lx = x1 - x0, lz = z1 - z0, pitch = 0.045, cross = 0.1;
  const n = Math.floor((along === 'z' ? lx : lz) / pitch);
  for (let i = 0; i <= n; i++) {
    const t = i * pitch;
    p.add('steel', along === 'z' ? at(new THREE.BoxGeometry(0.006, 0.035, lz), x0 + t, y - 0.0175, (z0 + z1) / 2) : at(new THREE.BoxGeometry(lx, 0.035, 0.006), (x0 + x1) / 2, y - 0.0175, z0 + t));
  }
  const m = Math.floor((along === 'z' ? lz : lx) / cross);
  for (let i = 0; i <= m; i++) { const t = i * cross; p.add('steel', along === 'z' ? at(new THREE.BoxGeometry(lx, 0.008, 0.008), (x0 + x1) / 2, y - 0.006, z0 + t) : at(new THREE.BoxGeometry(0.008, 0.008, lz), x0 + t, y - 0.006, (z0 + z1) / 2)); }
  for (const [a, c] of [[x0, z0], [x1, z0]] as const) p.add('gunmetal', at(cbox(0.05, 0.05, lz, 0.005), a + (a === x0 ? 0.025 : -0.025), y - 0.025, (z0 + z1) / 2), at(cbox(lx, 0.05, 0.05, 0.005), (x0 + x1) / 2, y - 0.025, c === z0 ? z0 + 0.025 : z1));
  p.add('gunmetal', at(cbox(lx, 0.05, 0.05, 0.005), (x0 + x1) / 2, y - 0.025, z1 - 0.025));
  p.place(b, 0, 0, 0, 0);
  if (collide) b.physics_box([(x0 + x1) / 2, y - 0.05, (z0 + z1) / 2], [lx / 2, 0.05, lz / 2]);
  b.surface([x0, y - 0.1, z0], [x1, y, z1], 'grate'); // footsteps ring on it
}
/** a guard rail from a to b at floor height y (posts every ~1.5 m, top and knee rails, a kick plate); `wall` adds a
 *  tall invisible collider so nobody vaults it into the stacks */
function rail(b: LevelBuilder, a: [number, number], c: [number, number], y: number, wall = true) {
  const p = new Prop(), L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / 1.5));
  for (let i = 0; i <= n; i++) { const t = i / n, x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t; p.add('podWhite', at(cbox(0.06, 1.08, 0.06, 0.01), x, y + 0.54, z)); }
  for (const h of [1.08, 0.55]) p.add('steel', rod([a[0], y + h, a[1]], [c[0], y + h, c[1]], h > 1 ? 0.028 : 0.018, 10));
  p.add('hazard', rod([a[0], y + 0.06, a[1]], [c[0], y + 0.06, c[1]], 0.012, 4));
  p.place(b, 0, 0, 0, 0);
  if (wall) { const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, ang = Math.atan2(c[1] - a[1], c[0] - a[0]); b.physics.addStaticBox(new THREE.Vector3(mx, y + 1.5, mz), new THREE.Vector3(L / 2, 1.5, 0.05), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -ang)); }
}

export function buildPodBay(b: LevelBuilder) {
  const D = b.data;
  registerPodMaterials(b);
  D.zones.push({ id: 'A', name: 'CRYO-BAY 2', quiet: true, cold: 0.8, min: [-31, -4.5, -24], max: [31, 13, 1.2], reverb: 'vault', fog: 0x10202e, fogDensity: 0.024, checkpoint: [0, 0, -6], yaw: 0, sees: ['B@dA', 'C@dB'], exposure: 1.1, sky: 0x9fc0e0, ground: 0x182028, amb: 0.42 });

  // ---------------- the nave shell: glazed long walls, a ribbed barrel vault
  const panes = (s: number) => s < 0
    ? [{ at: [s * 8, -3.5], w: 4.6, h: 8.1, y0: 1.2 }, { at: [s * 8, -8.5], w: 4.6, h: 8.1, y0: 1.2 }, { at: [s * 8, -13.5], w: 4.6, h: 8.1, y0: 1.2 }, { at: [s * 8, -17.1], w: 2.2, h: 8.1, y0: 1.2 }, { at: [s * 8, STACKS.bridgeZ], w: 1.4, h: 2.2, y0: DAIS }]
    : [{ at: [s * 8, -3.5], w: 4.6, h: 8.1, y0: 1.2 }, { at: [s * 8, -8.5], w: 4.6, h: 8.1, y0: 1.2 }, { at: [s * 8, -13.5], w: 4.6, h: 8.1, y0: 1.2 }, { at: [s * 8, -18.5], w: 4.6, h: 8.1, y0: 1.2 }];
  b.shell([[-8, -1], [-6, 1], [6, 1], [8, -1], [8, -21], [5, -24], [-5, -24], [-8, -21]], 0, {
    wall: 'hull', floor: 'floor', ceil: 'hullDark', ceilAt: (x) => vault(x), noFloor: true, ribs: 0, panels: ['padded', 'hull', 'vent', 'hull'], stains: 10,
    open: [{ at: [0, -24], w: 3, h: 3.5 }, ...panes(-1), ...panes(1)] as { at: [number, number]; w: number; h: number; y0?: number }[] });
  for (const z of [-1, -6, -11, -16, -21]) b.ceilingRib(vault, [-8.2, z], [8.2, z], 0.42, 0.55);
  b.ceilingRib(vault, [0, 1], [0, -24], 0.6, 0.22, 'steel');
  for (const x of [-4.2, 4.2]) b.ceilingRib(vault, [x, 1], [x, -24], 0.22, 0.16, 'steel');
  // the glazing: panes, a steel transom across each at 4.8 m, capped mullions (the wall between the openings)
  for (const s of [-1, 1]) {
    for (const op of panes(s)) {
      if (op.h < 4) continue;
      const z0 = op.at[1] - op.w / 2, z1 = op.at[1] + op.w / 2, x = s * 8;
      b.box([x - 0.02, op.y0!, z0], [x + 0.02, op.y0! + op.h, z1], 'glass', true);
      b.box([Math.min(x, x - s * 0.12), 4.75, z0], [Math.max(x, x - s * 0.12), 4.9, z1], 'steel', false);
      b.box([Math.min(x, x - s * 0.18), op.y0! - 0.06, z0], [Math.max(x, x - s * 0.18), op.y0!, z1], 'steel', false); // sill
    }
    // mullion caps at every pane edge
    for (const op of panes(s)) if (op.h > 4) for (const z of [op.at[1] - op.w / 2, op.at[1] + op.w / 2]) b.box([Math.min(s * 8, s * 7.86), 1.2, z - 0.06], [Math.max(s * 8, s * 7.86), 9.3, z + 0.06], 'gunmetal', false);
  }

  // ---------------- floors: the head dais, the side daises, the nave, the trench
  b.box([-8, -0.5, -3], [8, DAIS, 1], 'floor');
  b.box([-8, -0.5, -21], [-4.4, DAIS, -3], 'floor'); b.box([4.4, -0.5, -21], [8, DAIS, -3], 'floor');
  b.box([-4.4, -0.5, -3.5], [4.4, DAIS / 2, -3], 'deckPaint'); // the step down from the head dais
  for (const s of [-1, 1]) b.box([Math.min(s * 4.0, s * 4.4), -0.5, -21], [Math.max(s * 4.0, s * 4.4), DAIS / 2, -3.5], 'deckPaint'); // and off the side daises
  b.box([-4.0, -0.5, -24], [-0.9, 0, -3.5], 'floor'); b.box([0.9, -0.5, -24], [4.0, 0, -3.5], 'floor');
  b.box([-0.9, -0.5, -5], [0.9, 0, -3.5], 'floor'); b.box([-0.9, -0.5, -24], [0.9, 0, -22], 'floor');
  b.box([-8, -0.5, -24], [-4, 0, -21], 'floor'); b.box([4, -0.5, -24], [8, 0, -21], 'floor');
  b.box([-4.4, DAIS - 0.03, -3.05], [4.4, DAIS + 0.004, -3.0], 'hazard', false); b.box([-4.4, DAIS / 2 - 0.03, -3.55], [4.4, DAIS / 2 + 0.004, -3.5], 'hazard', false); // nosings
  b.floorInset([-3.6, -23.4], [-1.4, -5.2], 0.05, 'rubberTile');
  const walkwayTop = b.floorInset([1.4, -23.4], [3.6, -5.2], 0.05, 'rubberTile');
  // the trench: three frosted coolant mains with flow bands, real bar grating over them, and nothing under them but the decks.
  // Whatever drops through still lands, on a floor you can't see.
  collidersOnly(b, () => b.box([-0.95, -0.9, -22], [0.95, -0.7, -5], 'concrete'));
  lowerDecks(b);
  for (const s of [-1, 1]) b.box([Math.min(s * 0.9, s * 0.95), -0.7, -22], [Math.max(s * 0.9, s * 0.95), 0, -5], 'gunmetal', false);
  const bands = new Prop();
  // (the mains keep to the sides, so that you see down between them)
  for (const [x, r] of [[-0.74, 0.11], [0.77, 0.08], [0.55, 0.08]] as const) {
    b.pipe([x, -0.5, -21.8], [x, -0.5, -5.2], r, r > 0.1 ? 'pipe~c' : 'hoseBlue');
    for (let z = -20.5; z > -6; z -= 1.75) bands.add('steel', at(torus(r + 0.005, 0.02, 6, 18), x, -0.5, z)); // clamp bands
  }
  for (let z = -21; z > -6; z -= 3.5) bands.add('gunmetal', at(cbox(1.8, 0.08, 0.1, 0.01), 0, -0.65, z)); // the bearers they lie on
  for (let z = -21; z > -6; z -= 3) b.strip([-0.78, -0.37, z - 0.5], [-0.7, -0.36, z + 0.5], 0x5fe3f0, 2.2); // flow markers over the main
  barGrate(b, -0.9, -22, 0.9, -5, 0, 'z');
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
  // the coolant header across the front wall, a drop line to each of the three pods, the bay number high above
  for (const [y, r] of [[3.3, 0.16], [3.75, 0.12], [4.12, 0.09]] as const) {
    b.pipe([-6.2, y, 0.7], [6.2, y, 0.7], r, y < 3.5 ? 'pipe~c' : 'pipe');
    for (let x = -5.5; x <= 5.6; x += 1.4) bands.add('steel', at(torus(r + 0.01, 0.025, 6, 18), x, y, 0.7, 0, Math.PI / 2));
  }
  bands.place(b, 0, 0, 0, 0);
  for (const x of [-2.55, 0, 2.55]) { b.pipe([x + 0.4, 3.3, 0.7], [x + 0.4, DAIS, 0.7], 0.07, 'hoseBlue'); b.cylinder([x + 0.4, DAIS, 0.7], 0.12, 0.08, 'gunmetal', false, 16); }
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
  F.toolCart(b, 2.2, walkwayTop, -15.6, 0.3);
  F.cable(b, [[0.9, DAIS + 0.03, -0.4], [1.6, DAIS + 0.02, -2.6], [1.5, 0.19, -3.25], [1.2, 0.03, -4.6], [0.95, 0.03, -5.2]]);
  F.cable(b, [[-3.2, 0.03, -22.2], [-2.6, 0.03, -19], [-2.4, 0.03, -12], [-3.9, 0.2, -11.6], [-4.5, DAIS + 0.03, -11.2]], 0.025);
  F.sign(b, -3.2, 4.3, -23.98, Math.PI, 'cryobay', 1.4);
  F.sign(b, -6.98, 2.9, -0.02, -Math.PI / 4, 'quiet', 1.1);
  F.extinguisher(b, 7.98, DAIS, -16.0, Math.PI / 2);

  // ---------------- light: high pendants on long drops, each pod's own cold glow, the red wake beacon by the exit
  b.batten(0, vault(0) - 0.05, -6, 2.4, 'z', { color: 0xcfe0f4, intensity: 14, dist: 15, drop: 4.4 });
  b.batten(0, vault(0) - 0.05, -13, 2.4, 'z', { color: 0xcfe0f4, intensity: 11, dist: 14, flicker: 'faulty', drop: 4.4 });
  b.batten(0, vault(0) - 0.05, -20, 2.4, 'z', { color: 0xcfe0f4, intensity: 14, dist: 15, drop: 4.4 });
  for (const s of [-1, 1]) b.batten(s * 4.2, vault(4.2) - 0.05, -10, 2.0, 'z', { color: 0xb8d0ec, intensity: 6, dist: 10, drop: 3.4 });
  // your pod's interior light (the script carries it with the capsule while it swings upright)
  b.lamp([YOUR_POD.x, YOUR_POD.y + 2.3, YOUR_POD.z - 0.3], 0x9fd8ff, 2.6, 2.6, { flicker: 'breathe', seed: 9 });
  for (const [x, z] of [[-2.55, -1.45], [2.55, -1.45], [-5.6, -6], [-5.6, -11], [-5.6, -16], [5.6, -6], [5.6, -11], [5.6, -16]]) b.lamp([x + (Math.abs(x) > 4 ? -Math.sign(x) * 0.2 : 0), DAIS + 1.6, z + (Math.abs(x) < 4 ? 0.1 : 0)], 0x8fc8ff, 1.6, 3.2, { flicker: 'breathe', seed: Math.round(x * 7 - z) });
  b.beacon(1.62, 3.75, -24.0, { intensity: 10, dist: 10 });

  // ---------------- the stacks: BAY 1 (west) and BAY 3 (east) seen through the glass
  for (const s of [-1, 1] as const) stacksHall(b, s);

  // ---------------- the secret (S1): a service hatch, a bridge over the stacks, a hideout on rank 2's walkway
  const bz = STACKS.bridgeZ, wx = -(STACKS.rankX[2]! - STACKS.walk), wy = DAIS;
  D.fracts.push({ id: 'pod13', min: [-8.14, DAIS, bz - 0.7], max: [-7.86, DAIS + 2.2, bz + 0.7], kind: 'panel', hp: 2, secret: 'S1' });
  wallDecal(b, 'stacks', [-7.84, DAIS + 2.55, bz], 1.5, 0.27, '+x');
  barGrate(b, wx, bz - 0.6, -8.0, bz + 0.6, wy, 'x');
  rail(b, [-8.1, bz - 0.62], [wx, bz - 0.62], wy); rail(b, [-8.1, bz + 0.62], [wx, bz + 0.62], wy);
  barGrate(b, wx - 0.97, -23.2, wx, -0.8, wy, 'z');
  rail(b, [wx, -0.8], [wx, bz + 0.62], wy); rail(b, [wx, bz - 0.62], [wx, -23.2], wy);
  rail(b, [wx - 0.97, -0.8], [wx, -0.8], wy); rail(b, [wx - 0.97, -23.2], [wx, -23.2], wy);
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
  b.pipe([-7.6, 9.8, -1.4], [-7.6, 9.8, -21.4], 0.18, 'pipe'); b.pipe([7.6, 9.6, -1.4], [7.6, 9.6, -21.4], 0.25, 'pipe~c');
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

/** what the pods under the grating stand on: two rails to a file, brackets back to dark walls, and a line of light along each deck */
function lowerDecks(b: LevelBuilder) {
  const p = new Part(), { y, x, from, to } = DECKS, L = from - to, zc = (from + to) / 2, wall = 5.6, deep = y.at(-1)! - 2.4;
  y.forEach((floor, k) => { for (const s of [-1, 1]) {
    for (const [at, w] of [[-0.85, 0.1], [1.75, 0.14]] as const) p.add('steelDark', box(w, 0.16, L, 0.015).translate(s * (x[k]! + at), floor - 0.085, zc));
    for (let z = from - 1.2; z > to; z -= 4) p.add('steelDark', box(wall - x[k]! + 0.85, 0.12, 0.12, 0, { open: ['+x', '-x'] }).translate(s * (wall + x[k]! - 0.85) / 2, floor - 0.23, z));
    p.lens(box(0.03, 0.05, L - 0.4, 0.005).translate(s * (wall - 0.13), floor + 0.5, zc), 0x9fc8ff, 1.5);
  } });
  for (const s of [-1, 1]) p.add('ink', box(0.2, -deep - 0.5, L, 0, { open: ['-z', '+z', '+y', '-y', s > 0 ? '+x' : '-x'] }).translate(s * wall, (deep - 0.5) / 2, zc));
  for (const at of [to, from]) p.add('ink', box(wall * 2, -deep - 0.5, 0.2, 0, { open: ['+y', '-y', '+x', '-x'] }) /* (the corridor's pit sees the back) */.translate(0, (deep - 0.5) / 2, at));
  p.add('black', box(wall * 2, 0.2, L, 0, { open: ['-y', '+x', '-x', '+z', '-z'] }).translate(0, deep - 0.1, zc));
  p.place(b, [0, 0, 0]);
}

/** the stacks hall on one side: terraced ranks with lit risers and guard rails, steel columns, the far walls and signs */
function stacksHall(b: LevelBuilder, s: 1 | -1) {
  const S = STACKS, x = (v: number) => s * v, lo = (a: number, c: number) => Math.min(x(a), x(c)), hi = (a: number, c: number) => Math.max(x(a), x(c));
  const z0 = -23.6, z1 = -0.4;
  S.rankX.forEach((rx, k) => {
    const y = S.rankY[k]!, front = rx - S.walk, back = k < 5 ? S.rankX[k + 1]! - S.walk : S.back;
    // the rank's deck and the riser up to the next one
    b.box([lo(k ? front : S.glass, back), y - 0.25, z0], [hi(k ? front : S.glass, back), y, z1], k ? 'deckPaint' : 'concrete', false);
    if (k < 5) b.box([lo(back - 0.25, back), y, z0], [hi(back - 0.25, back), S.rankY[k + 1]!, z1], 'hullDark', false);
    // a light under the lip of every walkway: the stacks read as lines of cold light stepping up into the fog
    if (k) {
      b.strip([lo(front - 0.02, front + 0.02), y - 0.2, z0 + 0.2], [hi(front - 0.02, front + 0.02), y - 0.12, z1 - 0.2], 0x8fd0ff, 2.6);
      if (!(s < 0 && k === 2)) rail(b, [x(front + 0.05), z0 + 0.2], [x(front + 0.05), z1 - 0.2], y, false);
    }
    // the bases of the pods the stacks will draw live sit on this deck (stacks.ts); their colliders don't matter out here
  });
  // columns rising through the terraces, the back wall, the ends and the ceiling
  for (const cz of [-0.95, -6.9, -13.0, -19.1, -23.05]) b.box([lo(S.back - 0.5, S.back - 0.1), S.rankY[0]!, cz - 0.2], [hi(S.back - 0.5, S.back - 0.1), S.ceil, cz + 0.2], 'steel', false);
  b.box([lo(S.back, S.back + 0.3), -4.2, z0 - 0.3], [hi(S.back, S.back + 0.3), S.ceil + 0.3, z1 + 0.3], 'hullDark');
  for (const zz of [z0 - 0.3, z1]) b.box([lo(S.glass, S.back), -4.2, zz], [hi(S.glass, S.back), S.ceil, zz + 0.3], 'hull', false);
  b.box([lo(S.glass, S.back), S.ceil, z0 - 0.3], [hi(S.glass, S.back), S.ceil + 0.3, z1 + 0.3], 'hullDark', false);
  for (let zz = -2; zz > -23; zz -= 4.4) b.box([lo(S.glass, S.back), S.ceil - 0.6, zz - 0.15], [hi(S.glass, S.back), S.ceil, zz + 0.15], 'gunmetal', false); // roof trusses
  // the crane's runway beams along the hall (the crane itself is live)
  for (const rx of [S.glass + 0.4, S.back - 0.6]) b.box([lo(rx - 0.2, rx + 0.2), S.ceil - 1.3, z0], [hi(rx - 0.2, rx + 0.2), S.ceil - 0.9, z1], 'paintYellow2', false);
  // the bay's number, big, on the back wall; cold lamps hanging over the ranks
  wallDecal(b, s < 0 ? 'bay1' : 'bay3', [x(S.back - 0.02), 9.2, -12], 7, 3.3, s < 0 ? '+x' : '-x');
  for (const [lx, lz] of [[12, -6], [12, -18], [20, -12], [26, -4], [26, -20]]) b.lamp([x(lx), S.ceil - 2.2, lz], 0x8fb8e8, 16, 14, { flicker: 'breathe', seed: lx + lz * 3 });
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


// Level 1 — WAKE CYCLE: geometry, lights, doors, triggers and waves. Its story beats are in ./script.ts.
import * as THREE from 'three';
import { plan, cbox, lathe, at, prof, torus, cyl } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import { KEYS } from '../../game/keys';
import * as F from '../../game/furniture';
import { WALL_T, type LevelBuilder, type V3, type Card } from '../../game/level';
import type { EmitterDef } from '../../audio/emitters';

/** the Spire Lift shaft: car rests at y0, closed landings it passes, the open foundry landing it climbs to, the cap */
export const SPIRE = { x: 0, z: -105, y0: 1.2, landings: [9.2, 17.2, 25.2], foundry: 33.2, top: 41, labels: ['DECK 3 · HABITATION', 'DECK 4 · HYDROPONICS', 'DECK 5 · ARCHIVE — SEALED'] };

export function buildLevel1(b: LevelBuilder) {
  const D = b.data;
  const CY = 0x5fe3f0, AMB = 0xffa030, WHITE = 0xdfe8ff, RED = 0xff2b3a, LB = 0xa9c7ff;
  // only some doors have vision panels: the ones you'd want to see through (into the atrium, onto the ward)
  const door = (id: string, pos: V3, axis: 'x' | 'z', card?: Card, lockedUntil?: string, window = false) => {
    D.doors.push({ id, pos: [pos[0], pos[1] + 1.75, pos[2]], size: axis === 'x' ? [3, 3.5, 0.3] : [0.3, 3.5, 3], axis, card, lockedUntil, window });
    b.doorFrame(pos, axis, 3, 3.5, card ? KEYS[card].color : 0x9fb0c0, card ? 1.3 : 2.5);
  };

  // ---------------- A. POD BAY ----------------
  D.zones.push({ id: 'A', name: 'CRYO-BAY 2', quiet: true, min: [-8, 0, -24], max: [8, 6, 0], reverb: 'hall', fog: 0x14263a, fogDensity: 0.03, checkpoint: [0, 0, -6], yaw: 0, exposure: 1.05, sky: 0x9fc0e0, ground: 0x1a2028, amb: 0.45 });
  // a long hall with chamfered ends under a ribbed barrel vault: the sleepers lie in two rows beneath the arch
  const podVault = (x: number, z: number) => { void z; return 5.2 + 2.3 * Math.sqrt(Math.max(0, 1 - (x / 8.5) ** 2)); };
  b.shell([[-8, -3], [-5.5, 0], [5.5, 0], [8, -2.6], [8, -21], [5, -24], [-5, -24], [-8, -21]], 0, {
    wall: 'hull', floor: 'floor', ceil: 'hullDark', ceilAt: podVault, ribs: 3.6, panels: ['padded', 'padded', 'vent', 'hull'], stains: 10,
    open: [{ at: [0, -24], w: 3, h: 3.5 }, { at: [-8, -19], w: 1.4, h: 2.5 }] });
  for (let z = -3.2; z > -22; z -= 3.6) b.ceilingRib(podVault, [-8.2, z], [8.2, z], 0.32, 0.4);
  b.ceilingRib(podVault, [0, 0], [0, -24], 0.5, 0.18, 'steel');
  // the player's pod (start). Glass front is a fracturable.
  b.box([-1.1, 0, -1.6], [-0.85, 2.6, 0], 'steel'); b.box([0.85, 0, -1.6], [1.1, 2.6, 0], 'steel');
  b.box([-1.1, 2.6, -1.6], [1.1, 2.9, 0], 'steel'); b.box([-1.1, 0, -0.3], [1.1, 2.6, 0], 'hullDark');
  b.strip([-0.85, 2.5, -1.5], [0.85, 2.55, -0.4], CY, 3);
  D.fracts.push({ id: 'podGlass', min: [-0.85, 0, -1.65], max: [0.85, 2.6, -1.55], kind: 'glass', hp: 3 });
  D.start = [0, 0, -0.9]; D.startYaw = 0;
  // inside the pod: a padded cradle behind you, a status readout by your shoulder, a dim interior light on the frost
  b.box([-0.8, 0.3, -0.32], [0.8, 2.3, -0.24], 'padded', false);
  b.box([-0.86, 1.15, -1.5], [-0.84, 2.45, -1.45], 'steel', false); b.box([0.84, 1.15, -1.5], [0.86, 2.45, -1.45], 'steel', false);
  F.wallScreen(b, 0.845, 1.6, -1.15, Math.PI / 2, 'pod', 0.3);
  b.lamp([0, 2.3, -1.05], 0x9fd8ff, 2.2, 2.4, { flicker: 'breathe', seed: 9 });
  // rows of occupied pods
  for (let i = 0; i < 5; i++) {
    const z = -5 - i * 3.6;
    for (const side of [-1, 1]) {
      const x = side * 6.6;
      const secret = side === -1 && i === 4;
      b.lathe([x, 0, z], [[1.02, 0], [1.04, 0.06], [1.0, 0.24], [0.9, 0.32], [0.88, 0.4]], 'steel');
      b.physics_box([x, 0.2, z], [0.85, 0.2, 0.85]);
      b.lathe([x, 2.6, z], [[0.86, 0], [0.98, 0.05], [1.02, 0.16], [0.94, 0.3], [0.55, 0.4], [0.32, 0.46], [0.3, 0.8]], 'steel');
      b.lathe([x, 3.4, z], [[0.34, 0], [0.36, 0.08], [0.2, 0.14], [0.14, 0.4], [0.14, podVault(x, z) - 3.3]], 'pipe', 16);
      if (!secret) b.box([Math.min(side * 7.2, side * 7.75), 0, z - 0.7], [Math.max(side * 7.2, side * 7.75), 3.0, z + 0.7], 'hullDark');
      if (!secret) {
        b.cylinder([x, 0.4, z], 0.82, 2.2, 'glass', false);
        b.physics_box([x, 1.5, z], [0.8, 1.1, 0.8]);
        // frozen occupant silhouette
        b.cylinder([x, 0.55, z], 0.24, 1.6, 'rubber', false, 10);
        b.strip([x - 0.5, 0.42, z - 0.5], [x + 0.5, 0.46, z + 0.5], 0xbfe6ff, 0.9); // pod interior light: pale, not neon
      } else {
        D.fracts.push({ id: 'pod13', min: [x + 0.6, 0.4, z - 0.85], max: [x + 0.8, 2.6, z + 0.85], kind: 'glass', hp: 2, secret: 'S1' });
        b.box([x - 0.9, 0.4, z - 0.95], [x + 0.6, 2.6, z - 0.85], 'hullDark');
        b.box([x - 0.9, 0.4, z + 0.85], [x + 0.6, 2.6, z + 0.95], 'hullDark');
      }
      b.strip([x + 0.98 * -side, 1.0, z - 0.25], [x + 1.02 * -side, 1.5, z + 0.25], secret ? 0x222222 : 0x5cf0a0, 1.2); // vitals readout
    }
  }
  // secret S1 crawlspace
  b.room([-12, 0, -21], [-9, 2.7, -17], { wall: 'hullDark', floor: 'grate', ceil: 'hullDark', ribs: 0, stains: 3, open: [{ wall: 'e', c: -19, w: 1.4, h: 2.5 }] });
  b.bulb(-10.5, 2.4, -17.02, 0, { flicker: 'faulty', intensity: 4 });
  D.pickups.push({ kind: 'overcharge', pos: [-10.5, 0.8, -19], flag: 'S1' });
  D.triggers.push({ id: 'secret_S1', min: [-12, 0, -21], max: [-9, 2.7, -17], once: true });
  // maintenance station with the Arc-Wrench
  b.box([3.2, 0, -11.5], [5.2, 0.95, -9.5], 'steel', true, 0.05);
  b.box([4.8, 0.95, -11.5], [5.2, 2.4, -9.5], 'hullDark');
  b.strip([4.75, 1.6, -11.2], [4.8, 2.2, -9.8], 0x5cf0a0, 1.1);
  D.pickups.push({ kind: 'wrench', pos: [4.2, 1.25, -10.5] });
  D.dormant.push({ type: 'wasp', pos: [0, 3.2, -19] });
  // ceiling lights & dressing
  // night cycle: the bay runs on its cool standby troffers (one with a failing starter), a warm work lamp over the
  // maintenance bench, and the red sweep of the wake alarm by the exit
  b.batten(0, 7.45, -5, 2.4, 'z', { color: 0xcfe0f4, intensity: 10, dist: 11, drop: 1.45 });
  b.batten(0, 7.45, -12, 2.4, 'z', { color: 0xcfe0f4, intensity: 8, dist: 10, flicker: 'faulty', drop: 1.45 });
  b.batten(0, 7.45, -19, 2.4, 'z', { color: 0xcfe0f4, intensity: 10, dist: 11, drop: 1.45 });
  b.bulb(4.79, 2.9, -10.5, Math.PI / 2, { intensity: 7, dist: 6 });
  b.beacon(1.62, 3.75, -24.0, { intensity: 10, dist: 10 });
  b.pipe([-7.6, 5.4, -2.4], [-7.6, 5.4, -21.4], 0.18, 'pipe'); b.pipe([7.6, 5.0, -2.1], [7.6, 5.0, -21.4], 0.25, 'pipe'); b.pipe([7.3, 5.6, -1.8], [7.3, 5.6, -21.7], 0.12, 'pipe');
  b.box([-8, 0, -24], [8, 0.05, 0], 'floor', false);
  b.floorInset([-1.9, -23.4], [1.9, -2.2], 0.05, 'rubberTile'); // studded walkway down the middle of the bay
  for (const z of [-5, -8.6, -12.2, -15.8, -19.4]) for (const x of [-4.6, 4.6]) b.floorInset([x - 0.5, z - 0.9], [x + 0.5, z + 0.9], 0.05, 'deckPaint', null); // service bays in front of each pod

  door('dA', [0, 0, -24.5], 'x');

  // ---------------- B. THAW CORRIDOR ----------------
  D.zones.push({ id: 'B', name: 'THAW CORRIDOR', min: [-2.5, -4, -60], max: [2.5, 4.5, -25], reverb: 'corridor', fog: 0x1a1c16, fogDensity: 0.03, checkpoint: [0, 0, -27], yaw: 0, exposure: 1.0, sky: 0xc0c8a8, ground: 0x201a10, amb: 0.35 });
  // the corridor pinches at the ends and bulges around the trench, under a gabled roof
  const gable = (x: number, z: number) => { void z; return 4.5 + 1.0 * Math.max(0, 1 - Math.abs(x) / 4.5); };
  b.shell([[-2.5, -25], [2.5, -25], [2.5, -33], [4, -35.5], [4, -44.5], [2.5, -47], [2.5, -60], [-2.5, -60], [-2.5, -47], [-4, -44.5], [-4, -35.5], [-2.5, -33]], 0, {
    wall: 'hull', floor: 'floor', ceil: 'hullDark', ceilAt: gable, noFloor: true, wallY0: -3.5, ribs: 3, panels: ['paintTeal', 'paintTeal', 'vent'], stains: 10,
    open: [{ at: [0, -25], w: 3, h: 3.5 }, { at: [0, -60], w: 3, h: 3.5 }, { at: [2.5, -52], w: 2, h: 2.3 }, { at: [2.5, -30], w: 1.6, h: 2.4 }] });
  b.ceilingRib(gable, [0, -25], [0, -60], 0.35, 0.3, 'steel');
  for (let z = -27; z > -60; z -= 4) b.ceilingRib(gable, [-4.2, z], [4.2, z], 0.25, 0.3);
  b.box([-4.5, -0.5, -36], [4.5, 0, -24.5], 'floor');
  b.box([-4.5, -0.5, -60.5], [4.5, 0, -44], 'floor');
  b.floorInset([-1.3, -35.6], [1.3, -25.4], 0, 'deckPaint'); b.floorInset([-1.3, -59.6], [1.3, -44.5], 0, 'deckPaint');
  b.decal('decalOil', [0.8, 0.008, -31], 'y', 1.4, 1.1, 0.4); b.decal('decalScuff', [-0.5, 0.008, -49], 'y', 2.2, 1.6, 1.2); b.decal('decalLeak', [1.2, 0.008, -56.5], 'y', 1.6, 1.4, 2);
  b.box([-4.5, -4, -44], [4.5, -3.5, -36], 'concrete');
  // the pit is a maintenance trench: sodium wall-packs light it orange from below
  b.wallpack(-3.95, -1.2, -40, -Math.PI / 2, { intensity: 10, dist: 8 }); b.wallpack(3.95, -1.6, -38, Math.PI / 2, { intensity: 6, dist: 7, flicker: 'dying' });
  D.pits.push({ min: [-4, -4, -44], max: [4, -1.2, -36], respawn: [0, 0, -34.5] });
  b.box([-4, -0.15, -36.3], [4, 0.02, -36], 'hazard', false); b.box([-4, -0.15, -44], [4, 0.02, -43.7], 'hazard', false);
  // locker alcove with the Pulse Repeater
  b.room([3.5, 0, -31], [4.7, 2.6, -29], { wall: 'hullDark', floor: 'floor', ceil: 'hullDark', ribs: 0, open: [{ wall: 'w', c: -30, w: 1.6, h: 2.4 }] });
  b.box([3.9, 0, -30.8], [4.7, 0.9, -29.2], 'steel', true, 0.04);
  b.bulb(4.69, 2.2, -30, Math.PI / 2, { intensity: 5, dist: 4 });
  D.pickups.push({ kind: 'pulse', pos: [4.0, 1.25, -30] });
  // secret S4 cache behind a bolted panel
  D.fracts.push({ id: 'S4panel', min: [2.5, 0, -53], max: [2.75, 2.3, -51], kind: 'panel', hp: 40, secret: 'S4' });
  b.room([3.5, 0, -54], [6.5, 2.6, -50], { wall: 'hullDark', floor: 'grate', ceil: 'hullDark', ribs: 0, stains: 3, open: [{ wall: 'w', c: -52, w: 2, h: 2.3 }] });
  D.pickups.push({ kind: 'cells', pos: [4.5, 0.6, -52], amount: 60, flag: 'S4' }, { kind: 'health', pos: [5.2, 0.6, -53], amount: 25 });
  D.triggers.push({ id: 'secret_S4', min: [3.5, 0, -54], max: [6.5, 2.6, -50], once: true });
  b.bulb(6.49, 2.2, -52, Math.PI / 2, { flicker: 'dying', intensity: 6, dist: 5 });
  // corridor dressing
  // bare battens down the corridor: one has given up, one stutters right where the robots come at you
  for (const [z, fl] of [[-28, 'hum'], [-33, 'hum'], [-47, 'faulty'], [-52, 'dying'], [-57, 'hum']] as const) b.batten(0, 5.5, z, 1.6, 'z', { flicker: fl, intensity: fl === 'dying' ? 7 : 9, dist: 9, drop: 1.3 });
  b.pipe([-2.2, 3.9, -25], [-2.2, 3.9, -60], 0.16, 'pipe'); b.pipe([2.2, 4.1, -25], [2.2, 4.1, -60], 0.2, 'pipe'); b.pipe([2.0, 0.4, -44], [2.0, 0.4, -60], 0.1, 'pipe');

  D.canisters.push([1.6, 0, -55.5], [-1.7, 0, -57.5]);
  D.triggers.push({ id: 'corridor_fight', min: [-2.5, 0, -48], max: [2.5, 4, -44], once: true });
  D.waves.push({ id: 'corridorW', trigger: 'corridor_fight', waves: [[{ type: 'wasp', pos: [-1, 2.5, -54] }, { type: 'wasp', pos: [1, 3, -56] }, { type: 'wasp', pos: [0, 2.8, -58] }]] });

  door('dB', [0, 0, -60.5], 'x', undefined, undefined, true);

  // ---------------- C. GRAND ATRIUM: HALCYON's core hall, the hub every keyed door opens off ----------------
  // Sunken reactor well (terraced, lit step lips) under the core hologram, bridges from the entry to the core and on to a
  // raised command dais (consoles, holo-table, the amber exit door). Status boards on the walls, radial girders overhead.
  const AC = -81; // hall centre z
  // neon accents are trim, not floodlights: everything emissive in the hall runs at 40% so the hue survives tone mapping
  const dim = (k: number) => k * 0.4;
  D.zones.push({ id: 'C', name: 'GRAND ATRIUM', min: [-20, -3, -101], max: [20, 14, -61], reverb: 'hall', fog: 0x221a16, fogDensity: 0.016, checkpoint: [0, 0, -64], yaw: 0, exposure: 1.15, sky: 0xffd8b0, ground: 0x2a1e14, amb: 0.5 });
  // an octagonal hall under a ribbed dome; at its crown an oculus looks straight out into space over the core
  const OCUL = 4.6;
  const dome = (x: number, z: number) => { const r2 = x * x + (z - AC) ** 2; return r2 < OCUL * OCUL ? 23 : 14 + 5.5 * Math.sqrt(Math.max(0, 1 - r2 / (26 * 26))); };
  const OCT: [number, number][] = [[-16, -61], [16, -61], [20, -65], [20, -97], [16, -101], [-16, -101], [-20, -97], [-20, -65]];
  b.shell(OCT, 0, {
    wall: 'hull', floor: 'floor', ceil: 'hullDark', ceilAt: dome, res: 0.5, ribs: 5, noFloor: true, panels: ['vent', 'padded', 'hullDark', 'vent', 'paintTeal'], wainscot: 'hullDark', stains: 18,
    open: [{ at: [0, -61], w: 3, h: 3.5 }, { at: [0, -101], w: 3, h: 3.5, y0: 1.2 }, { at: [-20, AC], w: 3, h: 3.5 }, { at: [20, AC], w: 3, h: 3.5 }] });
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, R = k % 2 ? 23 : 27; b.ceilingRib(dome, [Math.cos(a) * (OCUL + 0.6), AC + Math.sin(a) * (OCUL + 0.6)], [Math.cos(a) * R, AC + Math.sin(a) * R], 0.4, 0.5, 'hullDark', 0.5); }
  for (const R of [9, 15]) for (let k = 0; k < 48; k++) { const a0 = (k / 48) * Math.PI * 2, a1 = ((k + 1) / 48) * Math.PI * 2; b.ceilingRib(dome, [Math.cos(a0) * R, AC + Math.sin(a0) * R], [Math.cos(a1) * R, AC + Math.sin(a1) * R], 0.3, 0.3, 'steel', 2); }
  // the oculus: a steel collar, a window frame, and the sky beyond (stars and the gas giant the station orbits)
  b.geo('steel', at(torus(OCUL + 0.15, 0.3, 10, 64), 0, dome(OCUL + 0.5, AC) - 0.1, AC, Math.PI / 2));
  for (let k = 0; k < 6; k++) b.geo('hullDark', at(cbox(OCUL * 2.05, 0.18, 0.14, 0.02), 0, 22.6, AC, 0, (k / 6) * Math.PI));
  { const g = new THREE.CircleGeometry(OCUL + 0.4, 48); g.rotateX(Math.PI / 2); g.translate(0, 22.85, AC); b.raw('sky', g); }
  b.lamp([0, 22, AC], 0xbfd4ff, 260, 30, { spot: { dir: [0, -1, 0], angle: 0.2, len: 22, beam: 0.12, motes: true }, seed: 3 }); // planet-light through the oculus
  // main deck (y 0) with the well cut out of it
  {
    const sh = new THREE.Shape(); OCT.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath();
    const hole = new THREE.Path(); hole.absarc(0, -AC, 11, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false, curveSegments: 72 });
    g.rotateX(-Math.PI / 2); g.translate(0, -0.5, 0);
    b.solid('floor', g);
  }
  // deck finishes: rubber walkways from each door to the well rim, painted service bays in the corners, grime
  for (const sg of [-1, 1]) b.floorInset([Math.min(sg * 11.6, sg * 19.6), AC - 1.1], [Math.max(sg * 11.6, sg * 19.6), AC + 1.1], 0, 'rubberTile', null);
  b.floorInset([-1.1, -69.8], [1.1, -61.4], 0, 'rubberTile', null);
  b.floorInset([-19.4, -71], [-15.2, -66.2], 0, 'deckPaint'); b.floorInset([15.2, -71], [19.4, -66.2], 0, 'deckPaint');
  b.floorInset([-19.4, -96.5], [-15.6, -84], 0, 'deckPaint'); b.floorInset([15.6, -96.5], [19.4, -84], 0, 'deckPaint');
  for (const [x, z, k, sz, r] of [[-6, -66, 'decalOil', 1.8, 0.3], [9, -69, 'decalScuff', 3, 1], [-14, -78, 'decalScuff', 3.5, 2], [13, -90, 'decalOil', 1.4, 2.2], [-16, -92, 'decalLeak', 2, 0.6], [4, -62.5, 'decalScuff', 2.6, 0.2]] as const) b.decal(k, [x, 0.012, z], 'y', sz, sz * 0.8, r);
  // reactor well: five 0.4 m terraces down to y -2.4 (walkable steps for player and robots)
  const WELL: [number, number][] = [[11, 0], [11, -0.4], [10, -0.4], [10, -0.8], [9, -0.8], [9, -1.2], [8, -1.2], [8, -1.6], [7, -1.6], [7, -2.0], [6, -2.0], [6, -2.4], [0, -2.4]];
  b.physics.addStaticTrimesh(at(lathe(WELL, 72), 0, 0, AC));
  for (let k = 0; k < 6; k++) {
    const r = 11 - k, yt = -0.4 * k;
    b.geo('steel', at(lathe([[r, yt], [r, yt - 0.4]], 72), 0, 0, AC)); // riser
    b.geo('floor', at(lathe([[r, yt - 0.4], [k === 5 ? 0 : r - 1, yt - 0.4]], 72), 0, 0, AC)); // tread
    b.glow(at(lathe([[r - 0.01, yt - 0.05], [r - 0.01, yt - 0.11]], 72), 0, 0, AC), 0xcfdcea, dim(2)); // step lip: pale safety light, not neon
  }
  // energy channels radiating across the well floor into the core
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; b.glow(at(cbox(2.9, 0.03, 0.1, 0.01), Math.cos(a) * 4.55, -2.385, AC + Math.sin(a) * 4.55, 0, -a), LB, dim(4)); }
  // core pedestal rising from the well floor, top flush with the bridges
  b.solid('steel', at(lathe([[3.0, -2.4], [3.0, -1.1], [3.35, -0.9], [3.35, -0.12], [3.2, 0], [0, 0]], 64), 0, 0, AC));
  for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; b.geo('hullDark', at(cbox(0.42, 1.15, 0.12, 0.02), Math.cos(a) * 3.12, -1.75, AC + Math.sin(a) * 3.12, 0, -a)); }
  b.glow(at(lathe([[3.365, -0.55], [3.365, -0.42]], 64), 0, 0, AC), LB, dim(4));
  b.glowRing([0, 0, AC], 2.55, 2.85, LB, dim(3)); b.glowRing([0, 0, AC], 1.15, 1.3, LB, dim(4));
  // bridges: entry -> core -> dais. No rails: lit edges, girders below
  const bridge = (z0: number, z1: number, pz: number) => {
    b.box([-1.5, -0.35, z0], [1.5, 0, z1], 'grate');
    b.box([-1.62, -0.7, z0], [-1.42, -0.3, z1], 'steel', false); b.box([1.42, -0.7, z0], [1.62, -0.3, z1], 'steel', false);
    b.strip([-1.64, -0.13, z0], [-1.6, -0.05, z1], 0xffe0b0, dim(2.5)); b.strip([1.6, -0.13, z0], [1.64, -0.05, z1], 0xffe0b0, dim(2.5));
    for (const x of [-1.05, 1.05]) b.column(x, pz, -2.0, -0.35, 0.4, 'steel');
  };
  bridge(-77.95, -70.05, -74.3); bridge(-91.95, -84.05, -87.7);
  // light pylons flanking each bridge end
  for (const [x, z] of [[-3.6, -69.2], [3.6, -69.2], [-3.6, -92.8], [3.6, -92.8]]) {
    b.solid('hullDark', at(lathe([[0.5, 0], [0.5, 0.35], [0.38, 0.5], [0.3, 3.4], [0.42, 3.6], [0.42, 3.9], [0.25, 4.05], [0, 4.05]], 8), x, 0, z), 'hull');
    // bollard lantern: a frosted warm-white band at the top, not a neon tube
    b.glow(at(lathe([[0.425, 3.62], [0.425, 3.88]], 8), x, 0, z), LIGHT.halogen, 1.6);
  }
  // command dais (+1.2) with chamfered front, front stairs, side stairs
  b.solid('floor', plan([[-14, 101], [14, 101], [14, 97], [9, 95], [-9, 95], [-14, 97]], 1.2, 0.04), 'hull');
  b.strip([-9, 0.95, -94.97], [9, 1.03, -94.9], AMB, dim(4));
  for (const sg of [-1, 1]) {
    b.glow(at(cbox(5.39, 0.08, 0.06, 0.01), sg * 11.5, 0.99, -95.98, 0, sg * 0.3805), AMB, dim(4));
    for (let k = 0; k < 3; k++) { const x0 = sg * 14, x1 = sg * (15.8 - k * 0.6); b.box([Math.min(x0, x1), 0.4 * k, -98.9], [Math.max(x0, x1), 0.4 * (k + 1), -97.1], 'grate'); b.strip([Math.min(x1, x1 - sg * 0.04), 0.4 * k + 0.33, -98.9], [Math.max(x1, x1 - sg * 0.04), 0.4 * (k + 1), -97.1], CY, dim(3)); }
  }
  for (let x = -8.25; x <= 8.3; x += 1.5) if (Math.abs(x) > 3.3) b.geo('steel', at(cbox(0.12, 1.0, 0.08, 0.02), x, 0.55, -94.96));
  for (let k = 0; k < 3; k++) { const zf = -93.2 - 0.6 * k; b.box([-3, 0.4 * k, -95], [3, 0.4 * (k + 1), zf], 'grate'); b.strip([-3, 0.4 * k + 0.33, zf], [3, 0.4 * (k + 1), zf + 0.04], CY, dim(3)); }
  // wall consoles along the back of the dais, facing the core
  for (const sg of [-1, 1]) for (let i = 0; i < 6; i++) {
    const x = sg * (5.6 + i * 1.25), col = [CY, 0x5cf0a0, AMB][i % 3];
    b.geo('hullDark', at(prof([[-0.4, 0], [0.3, 0], [0.32, 0.72], [0.05, 1.05], [-0.4, 1.12]], 1.15, 0.02), x, 1.2, -100.35, 0, Math.PI));
    b.glow(at(prof([[0.325, 0.735], [0.34, 0.745], [0.07, 1.075], [0.055, 1.065]], 1.0, 0), x, 1.2, -100.35, 0, Math.PI), col, 2.5);
    b.physics_box([x, 1.76, -100.39], [0.58, 0.56, 0.36]);
  }
  // planning table at the front of the dais: a slab console projecting a flat holographic plan of the deck
  b.box([-1.25, 1.2, -98.35], [1.25, 1.95, -96.85], 'hullDark', true, 0.04);
  b.box([-1.35, 1.95, -98.45], [1.35, 2.05, -96.75], 'steel', true, 0.02);
  b.strip([-1.2, 2.051, -98.3], [1.2, 2.056, -96.9], 0x203850, 0.6); // projector glass
  for (const x of [-1.32, 1.32]) b.strip([x - 0.015, 1.97, -98.4], [x + 0.015, 2.03, -96.8], LB, dim(3));
  D.screens.push({ kind: 'holo', pos: [0, 2.45, -97.8], w: 2.3, h: 1.4, yaw: 0 });
  // catwalk ring at +6
  const cw = (min: V3, max: V3) => { b.box(min, max, 'grate'); };
  { // catwalk ring: the hall's plan with the deck's rectangle cut out
    const sh = new THREE.Shape(); OCT.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(-17, 64); hole.lineTo(-17, 98); hole.lineTo(17, 98); hole.lineTo(17, 64); hole.closePath(); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, 5.7, 0);
    b.solid('grate', g); void cw;
  }
  const rail = (min: V3, max: V3) => { b.box(min, max, 'steel'); b.strip([min[0], max[1], min[2]], [max[0], max[1] + 0.04, max[2]], 0xffb040, dim(1.2)); };
  rail([-14, 6, -64.08], [14, 7.05, -63.92]); rail([-17, 6, -98.08], [17, 7.05, -97.92]);
  rail([-17.08, 6, -98], [-16.92, 7.05, -64]); rail([16.92, 6, -98], [17.08, 7.05, -64]);
  for (const x of [-18.5, 18.5]) for (let z = -95; z < -60; z += 10) b.column(x, z, 0, 5.7, 0.5, 'steel');
  for (let x = -15; x <= 15; x += 10) { b.column(x, -62.5, 0, 5.7, 0.5, 'steel', Math.PI / 2); b.column(x, -99.5, 0, 5.7, 0.5, 'steel', Math.PI / 2); }
  b.ramp([-15.25, 0, -77], [-15.25, 6, -64], 2.5, 'grate'); b.ramp([15.25, 0, -77], [15.25, 6, -64], 2.5, 'grate');
  // grav lifts (deck -> side catwalks, dais -> north catwalk)
  const lift = (from: V3, to: V3) => { D.lifts.push({ from, to }); const y = from[1]; b.lathe([from[0], y, from[2]], [[1.15, 0], [1.15, 0.06], [1.05, 0.12], [0.9, 0.12], [0.88, 0.08], [0, 0.08]], 'steel'); b.glowRing([from[0], y + 0.08, from[2]], 0.55, 0.85, CY, dim(5)); b.glowRing([from[0], y + 0.08, from[2]], 0.2, 0.3, CY, dim(5)); };
  lift([-13, 0, -88], [-18.5, 6, -88]); lift([13, 0, -88], [18.5, 6, -88]); lift([-6, 1.2, -96.6], [-6, 6, -99.5]); lift([6, 1.2, -96.6], [6, 6, -99.5]);
  // status boards: HALCYON over the exit, resident grids on the side walls
  D.screens.push({ kind: 'halcyon', pos: [0, 9.6, -100.58], w: 13, h: 4.6, yaw: 0 });
  b.box([-6.8, 7.1, -100.8], [6.8, 7.3, -100.5], 'steel', false); b.box([-6.8, 11.9, -100.8], [6.8, 12.1, -100.5], 'steel', false);
  b.box([-6.8, 7.3, -100.8], [-6.6, 11.9, -100.5], 'steel', false); b.box([6.6, 7.3, -100.8], [6.8, 11.9, -100.5], 'steel', false);
  b.strip([-6.5, 7.02, -100.52], [6.5, 7.08, -100.46], LB, dim(2));
  for (const sg of [-1, 1]) {
    const xw = sg * 20, xi = sg * 19.7;
    D.screens.push({ kind: 'pods', pos: [sg * 19.88, 9.6, AC], w: 9, h: 3.6, yaw: -sg * Math.PI / 2 });
    b.box([Math.min(xw, xi), 7.6, AC - 4.7], [Math.max(xw, xi), 7.8, AC + 4.7], 'steel', false); b.box([Math.min(xw, xi), 11.4, AC - 4.7], [Math.max(xw, xi), 11.6, AC + 4.7], 'steel', false);
    b.box([Math.min(xw, xi), 7.8, AC - 4.7], [Math.max(xw, xi), 11.4, AC - 4.5], 'steel', false); b.box([Math.min(xw, xi), 7.8, AC + 4.5], [Math.max(xw, xi), 11.4, AC + 4.7], 'steel', false);
    // sodium wall-packs under the catwalk: warm working light along the side walls
    for (const z of [-71, -91]) b.wallpack(sg * 19.98, 4.9, z, sg * Math.PI / 2, { intensity: 14, dist: 12, flicker: sg > 0 && z === -91 ? 'faulty' : 'hum' });
    // floor guide lines from the side doors to the well rim, and from the entry to the bridge
    b.strip([Math.min(sg * 19.9, sg * 11.05), 0, AC - 1.35], [Math.max(sg * 19.9, sg * 11.05), 0.02, AC - 1.2], CY, dim(1.5));
    b.strip([Math.min(sg * 19.9, sg * 11.05), 0, AC + 1.2], [Math.max(sg * 19.9, sg * 11.05), 0.02, AC + 1.35], CY, dim(1.5));
    b.strip([Math.min(sg * 1.2, sg * 1.35), 0, -70], [Math.max(sg * 1.2, sg * 1.35), 0.02, -61.2], CY, dim(1.5));
  }
  for (const x of [-10, 10]) b.bulb(x, 3.2, -61.02, 0, { intensity: 6, dist: 6 });
  // overhead: radial girders converging on a ring around the core shaft
  b.geo('steel', at(torus(5.6, 0.35, 8, 64), 0, 13.3, AC, Math.PI / 2));
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, L = k % 2 ? 25 : 20 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), mid = (5.6 + L) / 2;
    b.geo('hullDark', at(cbox(L - 5.6, 0.7, 0.45, 0.04), Math.cos(a) * mid, 13.3, AC + Math.sin(a) * mid, 0, -a));
  }
  b.cylinder([0, 13.2, AC], 2.6, 0.8, 'hullDark', false, 40); b.glowRing([0, 13.15, AC], 2.0, 2.45, LB, dim(3));
  // cover on the deck
  const crate = (x: number, z: number, h = 1.2, w = 1.6) => b.crate(x, z, h, w);
  crate(-8, -65.5); crate(8, -66.5, 1.0, 2.0); crate(-12.5, -71, 1.4, 1.4); crate(12.2, -72, 1.0, 1.4); crate(-16, -86, 1.2, 1.6); crate(16, -86, 1.0, 1.6);
  D.canisters.push([4.6, -2.4, AC], [-4.6, -2.4, AC]);
  // lighting: lavender core, cyan well uplights, red-orange dais, cool ceiling, warm sides
  // lighting: mercury high-bays hang from the girders and cut visible shafts through the haze; halogen floods on the
  // catwalk rake the core; the AI's own lavender glow comes up out of the well; tungsten work light on the dais
  for (const [x, z] of [[-10, -70.8], [10, -70.8], [-10, -91.2], [10, -91.2]]) b.highbay(x, dome(x, z), z, dome(x, z) - 11.8, { intensity: 520, angle: 0.42, beam: 0.13, flicker: x > 0 && z < -90 ? 'faulty' : 'hum' });
  b.flood([-16.5, 7.4, -63.5], [0.75, -0.42, -0.5], { intensity: 420, angle: 0.22, len: 18, beam: 0.1, mount: 6 });
  b.flood([16.5, 7.4, -98.5], [-0.75, -0.42, 0.5], { intensity: 420, angle: 0.22, len: 18, beam: 0.1, mount: 6 });
  b.lamp([0, 9, AC], LB, 32, 22, { flicker: 'breathe', seed: 2 }); b.lamp([-6.5, -1.3, AC], LB, 9, 9); b.lamp([6.5, -1.3, AC], LB, 9, 9);
  b.lamp([0, 4, -98], LIGHT.tungsten, 14, 11); b.lamp([0, 9.6, -98], 0x7fa0ff, 10, 12, { flicker: 'breathe', seed: 5 });
  b.pipe([-19.5, 12.5, -65.6], [-19.5, 12.5, -96.4], 0.4, 'pipe'); b.pipe([19.5, 12.0, -65.6], [19.5, 12.0, -96.4], 0.3, 'pipe');
  D.waves.push({ id: 'atriumIntro', trigger: 'enter_C', waves: [[{ type: 'wasp', pos: [-6, 4, -80] }, { type: 'wasp', pos: [6, 5, -84] }, { type: 'bulwark', pos: [-3, 1.2, -98] }]] });
  D.triggers.push({ id: 'enter_C', min: [-20, 0, -70], max: [20, 8, -61], once: true });
  D.triggers.push({ id: 'lockdown', min: [-14, -3, -95], max: [14, 8, -66], once: true });
  D.waves.push({ id: 'purge', trigger: 'lockdown_go', onDone: 'purge_done', arrive: true, waves: [
    [{ type: 'wasp', pos: [-10, 11, -75] }, { type: 'wasp', pos: [10, 11, -75] }, { type: 'wasp', pos: [-10, 11, -88] }, { type: 'wasp', pos: [10, 11, -88] }, { type: 'wasp', pos: [0, 12, -70] }, { type: 'wasp', pos: [0, 12, -94] }],
    [{ type: 'bulwark', pos: [-12, 0, -95] }, { type: 'bulwark', pos: [12, 0, -95] }, { type: 'strider', pos: [0, 6, -99.5] }, { type: 'wasp', pos: [0, 10, -66] }],
    [{ type: 'prime', pos: [0, 0, -65.5] }],
  ] });

  door('dCD', [-20.5, 0, AC], 'z', undefined, undefined, true);
  door('dCE', [20.5, 0, AC], 'z', 'cyan');
  door('dCG', [0, 1.2, -101.5], 'x', 'amber', 'purge_done');

  // ---------------- D. MED-DECK ----------------
  D.zones.push({ id: 'D', name: 'MED-DECK', min: [-46, 0, -93], max: [-21, 5, -69], reverb: 'ward', fog: 0x9fb4b0, fogDensity: 0.012, checkpoint: [-23, 0, -81], yaw: Math.PI / 2, exposure: 1.45, sky: 0xeef8f4, ground: 0x8a9a94, amb: 1.1 });
  // the ward under a coffered ceiling (a recessed bay over each bed row); the operating theatre under its own dome
  const medCeil = (x: number, z: number) => {
    if (x < -33) { const d2 = (x + 37.5) ** 2 + (z + 81) ** 2; return 5 + 2.6 * Math.sqrt(Math.max(0, 1 - d2 / 49)); }
    const cz = ((z + 1000) % 6) - 3, cxx = Math.abs(x + 27.5);
    return 5 + (Math.abs(cz) < 2.3 && cxx < 4.6 ? 0.45 : 0);
  };
  b.shell([[-46, -93], [-21, -93], [-21, -69], [-46, -69]], 0, {
    wall: 'tileWhite', floor: 'lino', ceil: 'hull', ceilAt: medCeil, res: 0.5, wainscot: 'paintCream', stains: 8,
    open: [{ at: [-21, -81], w: 3, h: 3.5 }, { at: [-27, -93], w: 2.2, h: 2.3 }] });
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; b.ceilingRib(medCeil, [-37.5 + Math.cos(a) * 1.2, -81 + Math.sin(a) * 1.2], [-37.5 + Math.cos(a) * 6.9, -81 + Math.sin(a) * 6.9], 0.16, 0.2, 'steel', 0.4); }
  // partition between ward and theatre (2 openings)
  const part = (z0: number, z1: number) => { b.box([-33.3, 0, z0], [-32.7, 5, z1], 'tileWhite'); b.box([-33.34, 0.3, z0], [-32.66, 1.1, z1], 'paintCream', false); };
  part(-93, -88.5); part(-85.5, -76.5); part(-73.5, -69);
  // ward beds with glass partitions
  for (const z of [-73, -79, -85, -91]) {
    for (const x of [-30.5, -24.5]) {
      if (z === -85 && x === -24.5) continue;
      b.box([x - 1.0, 0, z - 0.5], [x + 1.0, 0.65, z + 0.5], 'steel', true, 0.04);
      b.box([x - 0.95, 0.65, z - 0.45], [x + 0.95, 0.8, z + 0.45], 'rubber', false, 0.06);
      b.strip([x - 1.0, 1.9, z - 0.55], [x - 0.95, 2.3, z - 0.45], 0x5cf0a0, 2.5);
    }
  }
  for (const z of [-76, -88]) for (const x of [-30.5, -24.5]) D.fracts.push({ id: `wardGlass${x}${z}`, min: [x - 1.4, 0, z - 0.05], max: [x + 1.4, 2.4, z + 0.05], kind: 'glass', hp: 1 });
  // clinical 6500 K panels over the ward, a red emergency sweep at the entrance
  for (const [z, fl] of [[-73, 'hum'], [-79, 'hum'], [-85, 'faulty'], [-91, 'hum']] as const) b.troffer(-27.5, medCeil(-27.5, z), z, 1.2, 'x', { color: LIGHT.daylight, intensity: 9, dist: 8, flicker: fl });
  b.beacon(-21.8, 5, -78.4, { intensity: 8, dist: 8, under: true });
  // theatre: gallery + ramp + surgical table
  b.box([-46, 2.5, -93], [-42, 2.8, -69], 'grate');
  b.box([-42.05, 2.8, -93], [-41.95, 3.8, -82], 'steel'); b.box([-42.05, 2.8, -79], [-41.95, 3.8, -69], 'steel');
  for (let z = -91; z > -70; z -= 6) b.box([-42.3, 0, z - 0.2], [-41.9, 2.5, z + 0.2], 'steel');
  b.ramp([-40.5, 0, -89], [-40.5, 2.8, -80.5], 2.4, 'grate', 0.3, { pos: 0, neg: 2.2 }); // west side open at the top: gallery entrance
  b.box([-42, 2.5, -80.5], [-39.3, 2.8, -79], 'grate');
  b.box([-38.5, 0, -82], [-35.5, 0.9, -80], 'steel', true, 0.05);
  b.cylinder([-37, 0.9, -81], 0.45, 0.3, 'hullDark', true);
  D.pickups.push({ kind: 'card_cyan', pos: [-37, 1.6, -81], lockedUntil: 'theatre_done' });
  b.lamp([-37, 4.5, -81], 0xfff6e8, 140, 10, { shootable: true, spot: { dir: [0, -1, 0], angle: 0.55, len: 4.4, beam: 0.18 } });
  // the viewing gallery is lit only by the monitors' standby glow
  b.lamp([-44, 4.4, -75], 0x7fd8c0, 6, 8, { flicker: 'breathe', seed: 1 }); b.lamp([-44, 4.4, -88], 0x7fd8c0, 6, 8, { flicker: 'breathe', seed: 4 });
  D.waves.push({ id: 'ward', trigger: 'enter_D', waves: [[{ type: 'bulwark', pos: [-27.5, 0, -90] }, { type: 'wasp', pos: [-27, 3, -84] }, { type: 'wasp', pos: [-28, 3, -76] }]] });
  D.triggers.push({ id: 'enter_D', min: [-33, 0, -93], max: [-21, 5, -69], once: true });
  D.triggers.push({ id: 'theatre', min: [-46, 0, -93], max: [-33.5, 5, -69], once: true });
  D.waves.push({ id: 'theatreW', trigger: 'theatre', onDone: 'theatre_done', waves: [
    [{ type: 'wasp', pos: [-38, 4.2, -72] }, { type: 'wasp', pos: [-38, 4.2, -90] }, { type: 'wasp', pos: [-44, 4.3, -81] }],
    [{ type: 'bulwark', pos: [-44, 2.8, -91] }, { type: 'wasp', pos: [-36, 4, -76] }, { type: 'wasp', pos: [-36, 4, -86] }],
  ] });
  D.pickups.push({ kind: 'health', pos: [-31, 0.5, -70.5], amount: 25 }, { kind: 'cells', pos: [-22.5, 0.5, -92], amount: 40 });
  D.canisters.push([-33.9, 0, -78], [-44.5, 2.8, -84]);
  // secret S2: loose grate -> maintenance passage -> Volt-Lance
  D.fracts.push({ id: 'S2grate', min: [-28.1, 0, -93.3], max: [-25.9, 2.3, -93.05], kind: 'panel', hp: 30, secret: 'S2' });
  b.room([-29.5, 0, -99], [-24.5, 2.6, -94], { wall: 'hullDark', floor: 'grate', ceil: 'hullDark', ribs: 0, stains: 3, open: [{ wall: 's', c: -27, w: 2.2, h: 2.3 }] });
  b.box([-27.6, 0, -98.6], [-26.4, 0.9, -97.4], 'steel', true, 0.05);
  D.pickups.push({ kind: 'lance', pos: [-27, 1.25, -98], flag: 'S2' });
  D.triggers.push({ id: 'secret_S2', min: [-29.5, 0, -99], max: [-24.5, 2.6, -94.5], once: true });
  b.bulb(-27, 2.3, -98.98, Math.PI, { intensity: 8, dist: 5 });

  // ---------------- E. COLD STORAGE ----------------
  D.zones.push({ id: 'E', name: 'COLD STORAGE', min: [21, 0, -94], max: [47, 10, -68], reverb: 'vault', fog: 0x5a7a98, fogDensity: 0.04, checkpoint: [23, 0, -81], yaw: -Math.PI / 2, exposure: 1.3, sky: 0xd8ecff, ground: 0x4a6078, amb: 0.85 });
  // a warehouse: chamfered west corners, a sawtooth roof whose steep faces are glazed light panels
  const saw = (x: number, z: number) => { void z; const u = (x - 21) / 6.5; return 10 + 1.8 * (u - Math.floor(u)); };
  b.shell([[25, -68], [47, -68], [47, -94], [25, -94], [21, -90], [21, -72]], 0, {
    wall: 'hullDark', floor: 'concrete', ceil: 'hullDark', ceilAt: saw, res: 0.5, ribs: 4, panels: ['padded', 'padded', 'vent', 'padded'], wainscot: 'hullDark', stains: 12,
    open: [{ at: [21, -81], w: 3, h: 3.5 }, { at: [44, -68], w: 2.2, h: 2.6 }] });
  for (const xb of [27.5, 34, 40.5]) { b.strip([xb - 0.06, 10.15, -93.6], [xb - 0.01, 11.6, -68.4], LIGHT.mercury, 0.9); for (let z = -92; z > -69; z -= 3) b.box([xb - 0.12, 10, z - 0.06], [xb, 11.8, z + 0.06], 'steel', false); }
  D.iceFloors.push({ min: [28, -0.1, -90], max: [40, 0.3, -72] });
  b.surface([28, 0, -90], [40, 0.06, -72], 'ice');
  b.box([28, 0, -90], [40, 0.06, -72], 'ice', false);
  b.floorInset([21.6, -93.4], [26.5, -68.6], 0, 'floor'); b.floorInset([43.4, -93.4], [46.6, -68.6], 0, 'deckPaint');
  // gantry on the east wall + access ramp
  b.box([43, 4.7, -94], [47, 5, -68], 'grate');
  b.box([42.92, 5, -94], [43.08, 6.05, -84], 'steel'); b.box([42.92, 5, -81], [43.08, 6.05, -68], 'steel');
  for (let z = -92; z > -69; z -= 6) b.box([42.9, 0, z - 0.2], [43.3, 4.7, z + 0.2], 'steel');
  b.ramp([41.75, 0, -72], [41.75, 5, -83.5], 2.5, 'grate', 0.3, { pos: 0, neg: 3 }); // east side open at the top: gantry entrance
  // pod racks (columns) + hanging pods
  for (const x of [31, 37]) for (const z of [-75, -81, -87]) {
    b.column(x, z, 0, 10, 0.7, 'steel');
    F.cassette(b, x, 3.2, z + 1.4, 2.4, (x + z) % 4 === 0 ? 0xff6a4a : 0x5fe3f0); b.cylinder([x, 7.9, z + 1.4], 0.12, 1.6, 'steel', false, 8);
  }
  for (const x of [31, 37]) b.box([x - 0.2, 9.4, -94], [x + 0.2, 9.8, -68], 'steel', false);
  // platforming route to the amber card: lift -> pod tops -> crane platform
  D.lifts.push({ from: [24.5, 0, -91], to: [28.5, 4.4, -91] });
  b.lathe([24.5, 0, -91], [[1.15, 0], [1.15, 0.06], [1.05, 0.12], [0.9, 0.12], [0.88, 0.08], [0, 0.08]], 'steel'); b.glowRing([24.5, 0.08, -91], 0.55, 0.85, CY, 5); b.glowRing([24.5, 0.08, -91], 0.2, 0.3, CY, 5);
  b.box([27.5, 3.9, -92], [29.5, 4.4, -90], 'hullDark', true, 0.05);
  b.box([30.8, 4.7, -91.8], [32.4, 5.1, -90.2], 'ice', true, 0.05);
  b.box([33.8, 5.5, -92.2], [36.2, 5.8, -89.8], 'grate'); b.box([34.9, 5.8, -91.1], [35.1, 9.8, -90.9], 'steel', false);
  b.strip([33.8, 5.45, -92.2], [36.2, 5.5, -89.8], AMB, 1.2);
  D.pickups.push({ kind: 'card_amber', pos: [35, 6.6, -91] });
  // scatter-blaster frozen in ice
  b.box([23.4, 0, -77.4], [25, 0.8, -75.6], 'steel', true, 0.05);
  D.fracts.push({ id: 'scatterIce', min: [23.3, 0.8, -77.5], max: [25.1, 1.9, -75.5], kind: 'ice', hp: 30 });
  D.pickups.push({ kind: 'scatter', pos: [24.2, 1.2, -76.5] });
  D.canisters.push([30, 0, -78], [34, 0, -84], [38.5, 0, -76], [28.5, 0, -86], [39, 0, -89], [44.5, 5, -78]);
  D.pickups.push({ kind: 'cells', pos: [46, 0.5, -70], amount: 60 }, { kind: 'health', pos: [46, 5.4, -92], amount: 25 });
  // lights: cold white spotlights through fog
  // mercury-vapour high-bays: cold shafts through the freezing fog. One is dying. A sodium pack lights the gantry.
  for (const [x, z, fl] of [[28, -74, 'hum'], [40, -74, 'hum'], [28, -88, 'dying'], [40, -88, 'hum']] as const) b.highbay(x, saw(x, z), z, saw(x, z) - 8.6, { intensity: 320, angle: 0.48, beam: 0.2, flicker: fl, fill: 10 });
  b.wallpack(46.98, 8, -80, Math.PI / 2, { intensity: 12, dist: 10 });
  b.flood([35, 9.2, -93.5], [0, -0.75, 0.66], { mount: saw(35, -93.5), color: LIGHT.halogen, intensity: 110, angle: 0.25, len: 6, beam: 0.12 });
  D.triggers.push({ id: 'enter_E', min: [26, 0, -94], max: [47, 10, -68], once: true });
  D.waves.push({ id: 'coldA', trigger: 'enter_E', waves: [
    [{ type: 'bulwark', pos: [38, 0, -82] }, { type: 'wasp', pos: [34, 4, -76] }, { type: 'wasp', pos: [34, 4, -86] }, { type: 'wasp', pos: [40, 4, -80] }],
    [{ type: 'strider', pos: [45, 5, -88] }, { type: 'bulwark', pos: [44, 0, -73] }, { type: 'wasp', pos: [30, 6, -90] }, { type: 'wasp', pos: [30, 6, -72] }],
  ] });
  // secret S3 behind frozen coolant
  D.fracts.push({ id: 'S3ice', min: [42.9, 0, -68.1], max: [45.1, 2.6, -67.4], kind: 'ice', hp: 40, secret: 'S3' });
  b.room([41.5, 0, -67], [46.5, 2.8, -63], { wall: 'hull', floor: 'floor', ceil: 'hullDark', ribs: 0, stains: 3, open: [{ wall: 'n', c: 44, w: 2.2, h: 2.6 }] });
  D.pickups.push({ kind: 'health', pos: [43, 0.5, -64], amount: 25 }, { kind: 'cells', pos: [45, 0.5, -64], amount: 60, flag: 'S3' });
  D.triggers.push({ id: 'secret_S3', min: [41.5, 0, -67], max: [46.5, 2.8, -63], once: true });
  b.bulb(44, 2.4, -63.02, 0, { intensity: 7, dist: 5, flicker: 'faulty' });

  // ---------------- G. SPIRE LIFT ----------------
  // A freight shaft, not a room. The floor is the lift car (game/spirelift.ts), and when it goes, it really climbs:
  // past sealed landings, a ladder, guide-rail brackets and the descending counterweight, up to the foundry's glow.
  D.zones.push({ id: 'G', name: 'SPIRE LIFT', min: [-3, 1.2, -108], max: [3, 6.2, -102], reverb: 'corridor', fog: 0x1a120a, fogDensity: 0.03, checkpoint: [0, 1.2, -104], yaw: 0, exposure: 1.05, sky: 0xffc890, ground: 0x201408, amb: 0.4 });
  {
    const { y0, top, foundry, landings } = SPIRE, T = WALL_T;
    // the car rests on the pit sill: this collider is what you stand on before the car is built / under it at the bottom
    b.physics_box([0, y0 - 0.25, -105], [3, 0.25, 3]);
    // east / west walls (full height)
    b.box([-3 - T, y0 - T, -108 - T], [-3, top + T, -102 + T], 'concrete');
    b.box([3, y0 - T, -108 - T], [3 + T, top + T, -102 + T], 'concrete');
    // north wall with the counterweight recess down its middle
    b.box([-3, y0 - T, -108 - T], [-1.4, top + T, -108], 'concrete'); b.box([1.4, y0 - T, -108 - T], [3, top + T, -108], 'concrete');
    b.box([-1.4, y0 - T, -109.4], [1.4, top + T, -108.9], 'concrete');
    b.box([-1.9, y0 - T, -109.4], [-1.4, top + T, -108.5], 'concrete'); b.box([1.4, y0 - T, -109.4], [1.9, top + T, -108.5], 'concrete');
    for (const x of [-1.15, 1.15]) b.box([x - 0.06, y0, -108.9], [x + 0.06, top, -108.75], 'steel', false); // counterweight guides
    // south wall: the entrance at the bottom, the foundry landing near the top, closed landings between
    b.box([-3, y0 - T, -102], [-1.5, top + T, -102 + T], 'concrete'); b.box([1.5, y0 - T, -102], [3, top + T, -102 + T], 'concrete');
    b.box([-1.5, y0 + 3.5, -102], [1.5, foundry, -102 + T], 'concrete'); b.box([-1.5, foundry + 3.5, -102], [1.5, top + T, -102 + T], 'concrete');
    // the cap: hoist beams, the sheave, and the motor room slab
    b.box([-3, top, -108], [3, top + T, -102], 'concrete');
    for (const z of [-106.2, -103.8]) b.box([-3, top - 0.45, z - 0.15], [3, top, z + 0.15], 'hullDark', false);
    b.geo('steel', at(cyl(0.9, 0.3, 28), 0, top - 1.1, -105, 0, 0, Math.PI / 2)); b.geo('hullDark', at(cyl(0.18, 1.2, 12), 0, top - 1.1, -105, 0, 0, Math.PI / 2));
    // entrance sill: hazard edge where the car meets the landing
    b.box([-1.5, y0 - 0.2, -102.5], [1.5, y0, -101.5], 'steel'); b.box([-1.5, y0, -102.12], [1.5, y0 + 0.006, -101.88], 'hazard', false);
    // T-section guide rails on the side walls with brackets every 2 m (these whip past as the car climbs)
    for (const sx of [-1, 1]) {
      const xw = sx * 3, xi = sx * 2.78;
      b.box([Math.min(xw, sx * 2.93), y0, -105.2], [Math.max(xw, sx * 2.93), top, -104.8], 'steel', false);
      b.box([Math.min(sx * 2.93, xi), y0, -105.04], [Math.max(sx * 2.93, xi), top, -104.96], 'steel', false);
      for (let y = y0 + 1; y < top - 0.5; y += 2) b.box([Math.min(xw, sx * 2.88), y - 0.07, -105.38], [Math.max(xw, sx * 2.88), y + 0.07, -104.62], 'hullDark', false);
    }
    // horizontal seams: a steel band at every pour line
    for (let y = y0 + 3.5; y < top; y += 3.5) {
      for (const sx of [-1, 1]) b.box([Math.min(sx * 3, sx * 2.97), y - 0.06, -108], [Math.max(sx * 3, sx * 2.97), y + 0.06, -102], 'hullDark', false);
      b.box([-3, y - 0.06, -108], [-1.4, y + 0.06, -107.97], 'hullDark', false); b.box([1.4, y - 0.06, -108], [3, y + 0.06, -107.97], 'hullDark', false);
    }
    // maintenance ladder up the east wall by the landings: rails and a rung every 30 cm
    b.box([2.8, y0, -103.45], [3, top, -103.4], 'steel', false); b.box([2.8, y0, -102.9], [3, top, -102.85], 'steel', false);
    for (let y = y0 + 0.3; y < top; y += 0.3) b.geo('steel', at(cyl(0.016, 0.6, 6), 2.83, y, -103.15, Math.PI / 2));
    // conduit up the west wall with a junction box every 5 m, and caged shaft lights in the corners
    b.geo('pipe', at(cyl(0.045, top - y0, 8), -2.92, (y0 + top) / 2, -103));
    for (let y = y0 + 4; y < top; y += 5) b.box([-3, y - 0.18, -103.18], [-2.8, y + 0.18, -102.82], 'hullDark', false);
    for (let y = y0 + 6, i = 0; y < top - 1; y += 6, i++) {
      const sx = i % 2 ? 1 : -1;
      b.box([Math.min(sx * 3, sx * 2.9), y - 0.1, -107.7], [Math.max(sx * 3, sx * 2.9), y + 0.1, -107.4], 'steel', false);
      b.strip([Math.min(sx * 2.9, sx * 2.86), y - 0.06, -107.64], [Math.max(sx * 2.9, sx * 2.86), y + 0.06, -107.46], LIGHT.sodium, 2.2);
    }
    // landings the car passes: closed doors in steel frames, a hazard sill, a work-light
    for (const ly of landings) {
      b.box([-1.75, ly, -102.12], [-1.5, ly + 3.5, -102], 'steel', false); b.box([1.5, ly, -102.12], [1.75, ly + 3.5, -102], 'steel', false);
      b.box([-1.75, ly + 3.5, -102.12], [1.75, ly + 3.75, -102], 'steel', false);
      b.box([-1.5, ly, -102.06], [-0.01, ly + 3.5, -102], 'hullDark', false); b.box([0.01, ly, -102.06], [1.5, ly + 3.5, -102], 'hullDark', false);
      b.box([-1.75, ly - 0.25, -102.3], [1.75, ly, -102], 'hazard', false);
      b.bulb(-2.4, ly + 2.8, -102, 0, { color: LIGHT.sodium, intensity: 6, dist: 7, flicker: ly > 20 ? 'faulty' : 'hum' });
    }
    // the foundry landing is open: a vestibule full of furnace light, and the loader waiting in it
    b.box([-1.5, foundry - 0.3, -102.5], [1.5, foundry, -98.5], 'grate'); b.box([-1.5, foundry + 3.5, -102], [1.5, foundry + 3.8, -98.5], 'hullDark');
    for (const sx of [-1, 1]) b.box([Math.min(sx * 1.5, sx * 2), foundry - 0.3, -102], [Math.max(sx * 1.5, sx * 2), foundry + 3.8, -98.5], 'hullDark');
    b.strip([-1.5, foundry, -98.6], [1.5, foundry + 3.5, -98.5], 0xff6a20, 2.6);
    b.box([-1.2, foundry, -100.1], [0.6, foundry + 2.6, -99.0], 'hullDark', false);            // the loader's hull, in silhouette
    b.box([-0.3, foundry + 1.7, -101.3], [0.25, foundry + 2.1, -99.6], 'hullDark', false);       // its arm, reaching for the shaft
    b.box([-0.45, foundry + 1.2, -101.5], [0.4, foundry + 1.75, -101.25], 'hullDark', false);    // the claw
    b.box([-1.5, foundry - 0.12, -102.5], [1.5, foundry + 0.006, -102.2], 'hazard', false);
    b.lamp([0, foundry + 1.8, -101.0], 0xff7a30, 26, 16, { flicker: 'breathe', seed: 3 });
    // the whole car floor inside the gate line (the car spans z -107.5..-102.5; the gate is at -102.5)
    D.triggers.push({ id: 'exit', min: [-2.6, y0 - 0.3, -107.6], max: [2.6, y0 + 5, -102.85], once: true });
  }
  // ---------------- SET DRESSING: a station that was lived and worked in ----------------
  // A. night-watch desk at the far end of the bay (roster: everyone ASLEEP but you), lockers, tool cart, cabling
  F.terminal(b, -3.8, 0.05, -22.6, Math.PI, ['status', 'roster'], { chair: 'pushed' });
  F.lockers(b, 4.4, 0.05, -0.27, 0, 4, 2);
  F.toolCart(b, 2.9, 0.05, -13.6, 0.3);
  F.cable(b, [[1.05, 0.08, -1.7], [1.9, 0.07, -2.6], [2.3, 0.07, -6], [2.5, 0.07, -9.8], [3.2, 0.3, -10.6]]);
  F.cable(b, [[-3.2, 0.07, -22.2], [-2.6, 0.07, -19], [-2.4, 0.07, -12], [-5.3, 0.07, -11.6], [-5.7, 0.25, -12.2]], 0.025);
  F.sign(b, -3.2, 4.3, -23.98, Math.PI, 'cryobay', 1.4);
  F.sign(b, -6.73, 2.2, -1.53, -0.877, 'quiet', 1.1); // on the chamfer by the pods
  F.extinguisher(b, 7.98, 0.05, -14, Math.PI / 2);
  F.wallScreen(b, 4.78, 1.95, -10.5, Math.PI / 2, 'crewlog', 0.62); // the chief engineer's log, by the wrench
  F.bedroll(b, -11.3, 0, -19.2, 0); // somebody hid in the crawlspace and lived here for a while
  // B. a barricade that didn't hold, wall screen refusing the override, signage
  b.crate(-1.95, -32.2, 1.0, 1.0); b.crate(1.95, -31.8, 0.8, 0.9); F.chair(b, 0.95, 0, -33.2, 2.4, true);
  F.wallScreen(b, -2.48, 1.7, -49.5, -Math.PI / 2, 'denied', 0.8);
  F.sign(b, -2.48, 2.4, -30.4, -Math.PI / 2, 'muster', 1.0);
  F.sign(b, 0, 4.1, -59.97, Math.PI, 'atrium', 1.0);
  F.extinguisher(b, 2.48, 0, -57.5, Math.PI / 2);
  // C. security desk facing the entrance, chairs at the dais consoles (some knocked over in a hurry), benches, signs
  F.terminal(b, -4.6, 0, -64.2, Math.PI, ['map', 'fault'], { chair: 'pushed' });
  for (const sg of [-1, 1]) for (let i = 0; i < 6; i++) {
    if ((i + (sg > 0 ? 1 : 0)) % 3 === 2) continue; // some seats are gone
    const x = sg * (5.6 + i * 1.25);
    F.chair(b, x + (i % 2 ? 0.15 : -0.1), 1.2, -99.35 + (i % 3) * 0.12, Math.PI + (i - 2.5) * 0.15 * sg, i === 4 && sg < 0);
  }
  F.bench(b, -19.3, 0, -80, -Math.PI / 2); F.bench(b, 19.3, 0, -71, Math.PI / 2);
  F.sign(b, -19.98, 2.6, AC - 3.1, -Math.PI / 2, 'medDeck', 1.2); F.sign(b, 19.98, 2.6, AC + 3.1, Math.PI / 2, 'coldStore', 1.2);
  F.sign(b, -6, 2.4, -61.02, 0, 'poster', 1.0); F.sign(b, 6, 2.4, -61.02, 0, 'deck2', 0.8);
  // D. nurse station with the sedation order, a gurney with a loose restraint, med cabinets, theatre monitor
  F.terminal(b, -22.3, 0, -71.5, Math.PI / 2, ['sedation', 'vitals'], { chair: 'ok' });
  F.gurney(b, -24.3, 0, -85.2, 0.45);
  F.medCabinet(b, -28.6, 0, -69.26, 0); F.medCabinet(b, -26.2, 0, -69.26, 0);
  F.wallScreen(b, -33.32, 2.2, -81, Math.PI / 2, 'vitals', 0.9);
  F.sign(b, -21.02, 2.6, -84.5, Math.PI / 2, 'oxygen', 0.9); F.sign(b, -32.68, 1.8, -80, -Math.PI / 2, 'eyewash', 0.7);
  F.wallScreen(b, -29.48, 1.4, -96.4, -Math.PI / 2, 'note', 0.6); // Halversen's hidden note in the S2 passage
  // E. racks of cryo cassettes, the manifest (two missing), cold warning
  F.shelving(b, 21.4, 0, -74.4, -Math.PI / 2, 2.4, 3); F.shelving(b, 21.4, 0, -77.3, -Math.PI / 2, 2.4, 5); F.shelving(b, 21.4, 0, -86.8, -Math.PI / 2, 2.4, 7);
  F.wallScreen(b, 46.98, 6.4, -86, Math.PI / 2, 'inventory', 1.0);
  F.chair(b, 45.6, 5, -84.6, 1.2, true);
  F.sign(b, 21.02, 2.7, -84.2, -Math.PI / 2, 'hazardCold', 1.1);
  F.toolCart(b, 45.2, 0, -90.5, 1.4);
  // PURPOSE: the atrium was the crew's commons, with a hydroponic garden under magenta grow-lights along the south wall
  F.planter(b, -10, 0, -62.1, 0, 7.6, 5.7, 2); F.planter(b, 10, 0, -62.1, 0, 7.6, 5.7, 5);
  // the ward: privacy curtains half-drawn round the beds
  for (const [x, z, o] of [[-30.5, -73, 0.5], [-24.5, -79, 0.3], [-30.5, -85, 0.6], [-24.5, -91, 0.2]] as const) F.bedCurtain(b, x, z, 0, 2.6, 1.8, o);
  // the thaw corridor: a decontamination arch every waking sleeper walks through; it still mists on its cycle
  F.deconArch(b, -27.4, 2.3); D.sounds.push({ kind: 'steam', pos: [0, 3.0, -27.4] });


  // ---------------- SOUNDSCAPE: what each space sounds like up close ----------------
  const snd = (kind: EmitterDef['kind'], ...ps: V3[]) => { for (const pos of ps) D.sounds.push({ kind, pos }); };
  for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) if (!(sd === -1 && i === 4)) snd('pod', [sd * 6.6, 2.2, -5 - i * 3.6]); // pod compressors
  snd('fan', [-7.9, 4.6, -10], [7.9, 4.6, -18]);
  snd('drip', [7.4, 5.0, -21]);                                   // condensation off the coolant pipe
  snd('spark', [0.3, 4.15, -52], [-2.2, 3.3, -48.5]);              // the dead batten's torn feed + a split conduit
  snd('steam', [2.1, 4.0, -38.5]);                                // leaking pipe over the pit
  snd('drip', [-1.5, -3.4, -41], [1.2, -3.4, -38.6]);             // water pooling in the trench
  snd('fan', [0, 4.4, -26.5], [0, 4.4, -58.5]);
  snd('core', [0, 4, AC]);                                        // the AI's core: you hear it across the hall
  snd('transformer', [-19.5, 1.5, -66], [19.5, 1.5, -96]);
  snd('fan', [-19.8, 9, -75], [19.8, 9, -88], [0, 13.5, -66], [0, 13.5, -96]);
  snd('steam', [19.5, 12, -70]);
  snd('fan', [-33, 4.8, -70.2], [-45.8, 4.5, -81]);
  snd('drip', [-44, 2.4, -92.5]);
  snd('ice', [34, 3, -81], [30, 6, -88], [38, 6, -73]);           // the cold storage groans as it contracts
  snd('fan', [21.2, 8.5, -80], [46.8, 8.5, -74], [34, 9.8, -94]);
  snd('steam', [46.6, 1.2, -69.5], [22.6, 6, -89.5]);               // coolant venting
  snd('spark', [-11.8, 2.5, -20.8]);                              // S1 hideout: rigged power tap
  F.cable(b, [[-2.48, 3.75, -48.7], [-2.25, 3.5, -48.55], [-2.05, 3.05, -48.4], [-1.98, 2.75, -48.35]], 0.022); // torn conduit feed, still live
  F.cable(b, [[-11.9, 2.7, -20.9], [-11.8, 2.4, -20.8], [-11.6, 1.2, -20.5], [-11.2, 0.05, -20.1], [-10.6, 0.05, -19.6]], 0.02); // spliced into the conduit for a lamp
  snd('transformer', [0, SPIRE.top - 1.5, -105]); // the hoist motor up in the cap
  snd('fan', [-9.2, 2.4, -19]);

  // a couple of supply pickups along the critical path
  D.pickups.push({ kind: 'cells', pos: [0, 0.5, -62.5], amount: 40 }, { kind: 'health', pos: [-18.5, 6.5, -95], amount: 25 }, { kind: 'cells', pos: [18.5, 6.5, -66], amount: 60 }, { kind: 'overcharge', pos: [0, 6.5, -99.5] });
}


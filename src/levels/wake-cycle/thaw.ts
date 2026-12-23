// The thaw corridor (zone B): pod bay to atrium, over a maintenance trench.
import { cbox, at, torus } from '../../render/models';
import * as F from '../../game/furniture';
import { type LevelBuilder, type SpawnDef } from '../../game/level';
import { DECK } from './podbay';
import { door } from './doors';

export function buildThaw(b: LevelBuilder) {
  const D = b.data;
  const CY = 0x5fe3f0;
  // ---------------- B. THAW CORRIDOR ----------------
  D.zones.push({ id: 'B', name: 'THAW CORRIDOR', min: [-2.5, -4, -60], max: [2.5, 4.5, -25], reverb: 'corridor', fog: 0x1a1c16, fogDensity: 0.03, checkpoint: [0, 0, -27], yaw: 0, sees: ['A@dA', 'C@dB'], exposure: 1.0, sky: 0xc0c8a8, ground: 0x201a10, amb: 0.35 });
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

  // The isolation shutter keeps the coolant and the docked Wasps out of the cross-trench firefight.
  const shutterZ = -50.4;
  b.box([-2.65, 0, shutterZ - 0.45], [-2.1, 5.5, shutterZ + 0.45], 'hullDark');
  b.box([2.1, 0, shutterZ - 0.45], [2.65, 5.5, shutterZ + 0.45], 'hullDark');
  b.box([-2.1, 3.5, shutterZ - 0.45], [2.1, 5.5, shutterZ + 0.45], 'hullDark');
  b.doorFrame([0, 0, shutterZ], 'x', 4.2, 3.5, CY, 1.1);
  D.doors.push({ id: 'corridor_shutter', pos: [0, 1.75, shutterZ], size: [4.2, 3.5, 0.3], axis: 'x', openOn: 'corridor_fight' });
  F.hullMonitor(b, 0, 4.31, shutterZ + 0.46, Math.PI, 1.0, DECK, { conduit: 0.34 });

  const reserve = ([[1, -53.8, -52.8], [-1, -55.8, -56.9]] as const).map<SpawnDef>(([side, dockZ, canisterZ]) => {
    const dockX = side * 0.95, canisterX = side * 1.65;
    D.canisters.push([canisterX, 0, canisterZ]);
    b.floorInset([canisterX - 0.48, canisterZ - 0.48], [canisterX + 0.48, canisterZ + 0.48], 0.012, 'hazard', null);
    b.geo('steel', at(torus(0.36, 0.025, 6, 24), canisterX, 0.025, canisterZ, Math.PI / 2));
    b.geo('hullDark', at(cbox(0.62, 0.23, 0.72, 0.045), dockX, 2.83, dockZ));
    for (const dz of [-0.23, 0.23]) b.pipe([dockX, 2.9, dockZ + dz], [dockX, gable(dockX, dockZ), dockZ + dz], 0.065, 'steel');
    b.lamp([canisterX, 2.9, canisterZ], CY, 10, 5);
    return { type: 'wasp', pos: [dockX, 2.27, dockZ], hang: true, yaw: Math.PI };
  });
  D.triggers.push({ id: 'corridor_fight', min: [-4, -0.2, -60], max: [4, 5, -44.05], once: true });
  D.waves.push({ id: 'corridorW', trigger: 'corridor_fight', waves: [[{ type: 'wasp', pos: [0.4, 2.55, -47.5] }]] });
  D.waves.push({ id: 'corridorReserve', trigger: 'corridor_release', waves: [reserve] });

  door(b, 'dB', [0, 0, -60.5], 'x', { window: true });
}

export function dressThaw(b: LevelBuilder) {
  // B. a barricade that didn't hold, wall screen refusing the override, signage
  b.crate(-1.95, -32.2, 1.0, 1.0); b.crate(1.95, -31.8, 0.8, 0.9); F.chair(b, 0.95, 0, -33.2, 2.4, true);
  F.wallScreen(b, -2.48, 1.7, -49.5, -Math.PI / 2, 'denied', 0.8);
  F.sign(b, -2.48, 2.4, -30.4, -Math.PI / 2, 'muster', 1.0);
  F.sign(b, 0, 4.1, -59.97, Math.PI, 'atrium', 1.0);
  F.extinguisher(b, 2.48, 0, -57.5, Math.PI / 2);
  // the thaw corridor: a decontamination arch every waking sleeper walks through; it still mists on its cycle
  F.deconArch(b, -27.4, 2.3); b.data.sounds.push({ kind: 'steam', pos: [0, 3.0, -27.4] });
  F.cable(b, [[-2.48, 3.75, -48.7], [-2.25, 3.5, -48.55], [-2.05, 3.05, -48.4], [-1.98, 2.75, -48.35]], 0.022); // torn conduit feed, still live
}

// THERMAL RESPONSE RANGE (?level=heat-range): a dev arena for the heat Director (level-2-todo 1.c). One irregular
// hall with every way a squad can come in. The everyday ones use what the room has: the south door (a service corridor
// behind it: an ordinary door, the Director finds it) and a ceiling vent. The big housings, meant for a few showpiece rooms only, are here to test: a service
// gate on the north wall, a drone launch bay high on the east wall and a drop chute hung over the floor. Run the Scatter-Blaster hot past the HALCYON RESPONSE mark to draw
// a squad; freeze and shatter to stay under it. Outside the campaign save.
//   __cryo.heat(0.7)   set the station heat (0 cold … 1 full)
import { at, cbox, rod } from '../render/models';
import * as F from '../game/furniture';
import type { LevelDef } from '../levels/types';
import type { LevelBuilder, V3 } from '../game/level';

const CEIL = (x: number, z: number) => 8.6 - Math.abs(x) * 0.06 + z * 0.045;

function build(b: LevelBuilder) {
  const start: V3 = [2, 0, 9];
  b.data.start = start; b.data.startYaw = 0;
  b.data.zones.push({
    id: 'range', name: 'THERMAL RESPONSE RANGE', min: [-18, -1, -15], max: [18, 12, 15], checkpoint: start, yaw: 0,
    fog: 0x10222a, fogDensity: 0.02, reverb: 'hall', exposure: 1.1, sky: 0x9cc9d4, ground: 0x1c1a14, amb: 0.4, cold: 0.6,
  });
  b.shell([[-15, -14], [10, -14], [17, -8], [17, 8], [11, 14], [-12, 14], [-17, 6], [-17, -9]], 0, {
    wall: 'hullDark', floor: 'concrete', ceil: 'hullDark', ceilAt: CEIL, ribs: 3.4, conduit: true,
    panels: ['paintTeal', 'hull', 'concrete', 'steel'], wainscot: 'hull', trimMat: 'steel', stains: 16,
    open: [{ at: [6, 14], w: 2.4, h: 3.2 }],
  });
  // the service corridor behind the south door: where a squad waits, unseen, until HALCYON opens it
  b.data.zones.push({
    id: 'range-back', name: 'SERVICE CORRIDOR', quiet: true, min: [4, -1, 14.5], max: [8, 5, 22], checkpoint: [6, 0, 18], yaw: 0,
    fog: 0x1c1416, fogDensity: 0.03, reverb: 'corridor', exposure: 1, cold: 0.6,
  });
  b.shell([[4.3, 15], [7.7, 15], [7.7, 21.5], [4.3, 21.5]], 0, {
    wall: 'hullDark', floor: 'grate', ceil: 'hullDark', ceilAt: () => 3.9, ribs: 1.6, conduit: true, wainscot: 'hull', stains: 5,
    open: [{ at: [6, 15], w: 2.4, h: 3.2 }],
  });
  b.box([4.75, -0.3, 13.95], [7.25, 0.03, 15.05], 'steel');
  b.doorFrame([6, 0, 14.25], 'x', 2.4, 3.2, 0x9fb0c0, 2.5);
  b.data.doors.push({ id: 'dS', pos: [6, 1.6, 14.25], size: [2.4, 3.2, 0.3], axis: 'x' });
  b.lamp([6, 3.4, 19], 0xff5a3c, 9, 8, { flicker: 'breathe' });
  // a ceiling vent: an ordinary grille over the east floor
  b.box([8.45, 7.72, -5.55], [9.55, 7.79, -4.45], 'vent');

  // the west tier: a raised firing step with broad ramps at both ends, rails on its lip
  b.box([-16.6, 0, -6], [-10.5, 1.6, 5.5], 'deckPaint');
  b.floorInset([-16.2, -5.6], [-10.9, 5.1], 1.6, 'grate');
  b.ramp([-12.4, 0, 9.6], [-12.4, 1.6, 5.5], 3.2, 'grate');
  b.ramp([-13.4, 0, -10.2], [-13.4, 1.6, -6], 3.2, 'grate');
  for (const z of [-5.2, -1.4, 2.4]) {
    b.pipe([-10.6, 1.6, z], [-10.6, 2.6, z], 0.045, 'hazard');
    b.pipe([-10.6, 2.6, z], [-10.6, 2.6, z + 3.2], 0.04, 'steel');
  }
  b.physics_box([-10.6, 2.1, -1.2], [0.05, 0.5, 4.6]);

  // cover: pump plinths and a low wall, each with a purpose (manifolds, valve heads), not bare blocks
  for (const [x, z, h] of [[3.5, -3, 1.3], [-4.5, -4.5, 1.1], [7.5, 5.5, 1.2], [-2.5, 7, 1.0]] as const) {
    b.box([x - 1.1, 0, z - 0.8], [x + 1.1, h, z + 0.8], 'paintTeal');
    b.box([x - 1.2, h, z - 0.9], [x + 1.2, h + 0.08, z + 0.9], 'steel');
    b.geo('pipe', rod([x - 0.6, h + 0.08, z], [x - 0.6, h + 0.9, z], 0.16, 12));
    b.geo('hazard', at(cbox(0.5, 0.1, 0.5, 0.03), x - 0.6, h + 0.95, z));
    b.geo('steel', rod([x - 0.6, h + 0.6, z], [x + 0.9, h + 0.6, z], 0.07, 10));
  }
  b.data.canisters.push([0.5, 0, -1], [-7, 0, 1.5], [9, 0, -2]);

  // the room's own ways in: the south door is just a door (the Director uses every level door), and the vent
  b.squadPort({ id: 'vent-e', kind: 'vent', pos: [9, 7.7, -5] });
  // the big housings (showpieces)
  b.squadPort({ id: 'gate-n', kind: 'gate', pos: [-2, 0, -10.75], yaw: 0, label: '3-N' });
  b.squadPort({ id: 'bay-e', kind: 'bay', pos: [14.05, 4.4, 1.5], yaw: -Math.PI / 2, label: '3-E' });
  const hx = -5.5, hz = 3, mouth = 5.3;
  b.squadPort({ id: 'chute-w', kind: 'hatch', pos: [hx, mouth, hz], label: '3-W', reach: CEIL(hx, hz) - mouth - 1.79 });
  b.reinforce({
    budget: 6,
    squads: [
      { units: ['crawler', 'crawler', 'crawler'], weight: 2 },
      { units: ['wasp', 'wasp'], weight: 1.5 },
      { units: ['bulwark', 'crawler', 'crawler'], weight: 1 },
    ],
  });

  // a warm-up fight already standing in the room
  b.data.waves.push({ id: 'warmup', trigger: 'range', waves: [[
    { type: 'crawler', pos: [4, 0, -7] }, { type: 'crawler', pos: [-6, 0, -8] }, { type: 'wasp', pos: [8, 3.5, -6] },
  ], [{ type: 'bulwark', pos: [9, 0, -9] }]] });
  b.data.triggers.push({ id: 'range', min: [-16, -1, -13], max: [16, 6, 6], once: true });

  // light: sodium work lamps over the floor, teal emergency strips by the walls, the readout on the west wall
  for (const [x, z] of [[-6, -6], [6, -6], [0, 4], [10, 9], [-10, 10]] as const) b.lamp([x, CEIL(x, z) - 0.6, z], 0xffb15c, 26, 15);
  for (const [x, z] of [[15.5, -4], [-15.5, 0], [0, -13.2], [4, 12.8]] as const) b.lamp([x, 2.6, z], 0x4fd6c8, 12, 9, { flicker: 'hum' });
  F.hullMonitor(b, -16.55, 3.6, -1, Math.PI / 2, 1.5, 'DECK 3');
}

export const heatRange: LevelDef = {
  id: 'heat-range', number: 0, name: 'THERMAL RESPONSE RANGE', blurb: 'Draw HALCYON\'s heat squads through gates, bays and chutes.',
  status: 'blockout', par: 240, secrets: 0, heatReadout: 'unlocked',
  coldLoadout: { weapons: ['wrench', 'pulse', 'scatter'], current: 'scatter', cells: 240, lanceAmmo: 0 },
  build,
  script: (g) => ({
    objective: () => g.director.called === 0
      ? 'Run hot past the HALCYON RESPONSE mark to draw a squad. Freeze and shatter to stay under it.'
      : `Squads drawn: ${g.director.called} of ${g.director.budget}. Watch the ports.`,
  }),
};

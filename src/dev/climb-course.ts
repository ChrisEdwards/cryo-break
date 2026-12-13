import { at, cbox, rod } from '../render/models';
import type { LevelDef } from '../levels/types';
import type { LevelBuilder, V3 } from '../game/level';
import type { Game } from '../game/game';
import { heatReadoutBeat } from '../levels/hydroponics/heat-readout';

function rail(b: LevelBuilder, x0: number, x1: number, y: number, z: number) {
  b.pipe([x0, y + 1, z], [x1, y + 1, z], 0.045, 'steel');
  b.pipe([x0, y + 0.55, z], [x1, y + 0.55, z], 0.025, 'hullDark');
  for (const x of [x0, (x0 + x1) / 2, x1]) b.pipe([x, y, z], [x, y + 1, z], 0.045, 'hazard');
  b.physics_box([(x0 + x1) / 2, y + 0.52, z], [(x1 - x0) / 2, 0.52, 0.052]);
}

function build(b: LevelBuilder) {
  const start: V3 = [0.28, 0, 4.1];
  b.data.start = start;
  b.data.zones.push({
    id: 'shaft', name: 'SERVICE SHAFT', min: [-8, -1, -12], max: [8, 17, 8], checkpoint: start,
    yaw: 0, fog: 0x172e36, fogDensity: 0.023, reverb: 'hall', exposure: 1.13, sky: 0xa6d7e2, cold: 0.7,
  });
  const ceil = (x: number, z: number) => 14.9 - Math.abs(x) * 0.36 + z * 0.09;
  b.shell([[-5.8, -11], [3.3, -11], [6, -7.9], [6, 4.5], [3.9, 7], [-4.3, 7], [-6.2, 3.6], [-6.2, -7.6]], 0, {
    wall: 'hullDark', floor: 'concrete', ceil: 'hullDark', ceilAt: ceil, ribs: 3.1, conduit: true,
    panels: ['paintTeal', 'hull', 'concrete', 'steel'], wainscot: 'hull', trimMat: 'steel', stains: 12,
  });

  // The floor catches the first run. The broad inspection deck catches the second.
  b.box([-3.15, 3.4, -5.0], [3.15, 3.8, 0], 'grate');
  b.box([-3.15, 3.4, 0], [-0.79, 3.8, 1.23], 'grate');
  b.box([0.79, 3.4, 0], [3.15, 3.8, 1.23], 'grate');
  b.box([-3.15, 3.4, 1.23], [3.15, 3.8, 2.75], 'grate');
  b.box([-3.15, 9.12, -10.25], [3.15, 9.6, -4.5], 'deckPaint');
  b.floorInset([-0.65, -4.48], [0.65, -0.12], 3.8, 'grate');
  for (const [y, z] of [[3.8, 0], [9.6, -4.5]]) {
    rail(b, -3.1, -0.91, y, z); rail(b, 0.91, 3.1, y, z);
    b.box([-0.69, y - 0.35, z + 0.003], [0.69, y - 0.24, z + 0.036], 'hazard', false);
    for (const side of [-1, 1]) {
      const x = side * 4.9;
      b.column(x, z - 1.05, 0, y - 2.55, 0.52, 'hullDark');
      b.geo('steel', rod([side * 2.4, y - 0.36, z - 0.15], [x, y - 2.7, z - 1.05], 0.19, 8));
    }
    b.lamp([0, y - 0.5, z + 1.2], 0x78deff, 17, 8);
  }
  b.box([-0.75, 0, -0.46], [0.75, 3.4, -0.15], 'steel');
  b.box([-0.75, 3.8, -4.98], [0.75, 9.12, -4.65], 'paintTeal');
  b.ladder([0, 0, 0], [0, 3.8, 0], 0);
  b.ladder([0, 3.8, -4.5], [0, 9.6, -4.5], 0, { iced: true });

  // A short ledge for running jumps and diagonal mantles.
  b.box([2.65, 0, 0.3], [4.75, 1.72, 2.2], 'hullDark');
  b.box([2.65, 1.63, 2.2], [4.75, 1.71, 2.231], 'hazard', false);
  b.floorInset([2.77, 0.45], [4.63, 2.05], 1.72, 'grate');
  b.ramp([3.7, 0, -4.25], [3.7, 1.72, 0.3], 2.1, 'grate');

  // Manual interlock at the top. Moving the lever uses the same event path as a level script.
  b.box([-3.15, 9.6, -7.9], [-1.21, 13.1, -7.52], 'paintTeal');
  b.box([1.21, 9.6, -7.9], [3.15, 13.1, -7.52], 'hull');
  b.box([-1.21, 12.38, -7.9], [1.21, 13.6, -7.52], 'steel');
  b.doorFrame([0, 9.6, -7.71], 'x', 2.42, 2.8, 0xe8a14c);
  b.data.doors.push({ id: 'service-gate', pos: [0, 10.99, -7.71], size: [2.42, 2.78, 0.36], axis: 'x', openOn: 'manual_bypass' });
  b.handGear({ kind: 'lever', pos: [1.72, 11.05, -7.4], yaw: 0, label: 'PULL SERVICE BYPASS', signal: 'manual_bypass' });
  b.lamp([1.6, 11.9, -6.9], 0xffbc63, 12, 6);
  b.lamp([0, 11.8, -9.4], 0x90f3d9, 24, 7);
  // Crawlers hang in sight off the climbing lane. The bypass releases both from their own tiers.
  b.box([-2.84, 12.67, -9.53], [-1.36, 12.94, -8.58], 'vent');
  b.data.waves.push({ id: 'shaft-crawlers', trigger: 'manual_bypass', waves: [[
    { type: 'crawler', pos: [-2.4, 2.68, -1.72], hang: true },
    { type: 'crawler', pos: [-2.1, 11.95, -9.03], hang: true },
  ]] });

  for (const x of [-3.9, 4.2]) {
    for (const dx of [0, 0.52]) {
      b.pipe([x + dx, 0, -4.88], [x + dx, 13, -4.88], 0.17 + dx * 0.14, dx > 0 ? 'paintTeal' : 'pipe');
      for (const y of [1.4, 3.5, 6.3, 9.1, 12.3]) b.geo('steel', at(cbox(0.5, 0.12, 0.48, 0.035), x + dx, y, -4.88));
    }
    const cap = ceil(x, -4.88) - 0.3;
    b.geo('hazard', rod([x - 0.03, cap, -1.5], [x - 0.03, cap + 0.2, -5.9], 0.1));
    b.lamp([x, 3.0, 2.3], 0xffb763, 19, 11);
    b.lamp([x, 7.4, -3.3], 0x74cae0, 21, 12);
  }
  b.floorInset([-0.64, 0.16], [0.64, 5.7], 0, 'deckPaint', null);
}

export const climbCourse: LevelDef = {
  id: 'climb-course', number: 0, name: 'SERVICE SHAFT', blurb: 'Climb the inspection shaft and operate its manual interlock.',
  status: 'blockout', par: 30, secrets: 0, coldLoadout: { weapons: ['wrench', 'pulse'], current: 'pulse', cells: 60, lanceAmmo: 0 },
  heatReadout: 'briefing',
  build,
  script: (g) => ({
    objective: () => g.flags.has('manual_bypass') ? 'Return to the floor via the inspection ladders.' : 'Climb the inspection shaft and pull the service bypass.',
  }),
};

export function previewHeatReadout(g: Game) {
  const beat = heatReadoutBeat(g);
  const aim = g.player.eye().clone().addScaledVector(g.player.forward(), 8);
  g.guided(aim, [{ ...beat.line, after: 1.5 }], { id: 'heat-readout-preview', hold: 4, onEnd: beat.settle });
}

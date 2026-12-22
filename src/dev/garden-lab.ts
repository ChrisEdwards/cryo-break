// Every living plant of the garden, one of each on its own plinth, then a planted bed: ?level=garden-lab.
// scripts/playtests/garden-lab.js photographs them.
import { cbox, at } from '../render/models';
import { kindOf, LIVING_KINDS } from '../render/foliage-living/species';
import { loadLeafSheet } from '../render/foliage-living/sheet';
import type { LivingPlanting } from '../render/foliage-living/living';
import type { LevelDef } from '../levels/types';

/** Where each specimen stands. Hanging kinds spill from a tall plinth. */
export const PLINTHS = LIVING_KINDS.map((kind, i) => {
  const { hangs, height } = kindOf(kind), row = i % 3, x = -27 + Math.floor(i / 3) * 6, z = -8 + row * 7;
  return { kind, x, z, top: hangs ? height + 0.25 : 0.4 };
});

export const gardenLab: LevelDef = {
  id: 'garden-lab', number: 0, name: 'GARDEN LAB', blurb: 'Every living plant of the garden, one by one.',
  status: 'blockout', par: 120, secrets: 0,
  coldLoadout: { weapons: ['wrench', 'pulse', 'scatter', 'lance'], current: 'pulse', cells: 240, lanceAmmo: 24 },
  preload: loadLeafSheet,
  build(b) {
    b.data.start = [0, 0, 11]; b.data.startYaw = 0;
    b.data.zones.push({ id: 'garden-lab', name: 'GARDEN LAB', min: [-34, -1, -14], max: [34, 9, 14], checkpoint: [0, 0, 11], yaw: 0, reverb: 'hall', sees: [],
      fog: 0xd3ad5e, fogDensity: 0.004, sky: 0xffe3ae, ground: 0x46602a, exposure: 1.17, amb: 0.5, cold: 0 });
    b.shell([[-33, -13], [33, -13], [33, 13], [-33, 13]], 0, { wall: 'hullDark', floor: 'concrete', ceil: 'hullDark', ceilAt: () => 8, wainscot: 'hull', trimMat: 'steel', ribs: 4 });
    const garden: LivingPlanting[] = [];
    for (const [i, { kind, x, z, top }] of PLINTHS.entries()) {
      b.solid('paintCream', at(cbox(1, top, 1, 0.03), x, top / 2, z), 'hull');
      garden.push({ kind, pos: [x + (kindOf(kind).hangs ? 0.5 : 0), top, z], yaw: 0, scale: 1, seed: i });
    }
    b.foliage({ pos: [0, 1, 0], garden });
    for (let x = -24; x <= 24; x += 12) for (const z of [-5, 6]) b.lamp([x, 7, z], 0xffd594, 260, 20);
  },
  script: () => ({ objective: () => 'Walk among the plants.' }),
};

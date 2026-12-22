// Every living plant of the garden, one of each on its own plinth, then a planted bed: ?level=garden-lab.
// scripts/playtests/garden-lab.js photographs them.
import { cbox, at } from '../render/models';
import { kindOf, LIVING_KINDS } from '../render/foliage-living/species';
import { loadLeafSheet } from '../render/foliage-living/sheet';
import { GardenPlanter } from '../levels/shared/garden-planter';
import type { LevelDef } from '../levels/types';

/** x0, x1, z0 (the back), z1, top. */
export const BED = [-22, -17.6, 11.4, 12.5, 0.8] as const;
/** Where each specimen stands. Hanging kinds spill from a tall plinth. */
export const PLINTHS = LIVING_KINDS.map((kind, i) => {
  const { hangs, height } = kindOf(kind), row = i % 3, x = -27 + Math.floor(i / 3) * 5, z = -8 + row * 7;
  return { kind, x, z, top: hangs ? height + 0.25 : 0.4 };
});

export const gardenLab: LevelDef = {
  id: 'garden-lab', number: 0, name: 'GARDEN LAB', blurb: 'Every living plant of the garden, one by one.',
  status: 'blockout', par: 120, secrets: 0,
  coldLoadout: { weapons: ['wrench', 'pulse', 'scatter', 'lance'], current: 'pulse', cells: 240, lanceAmmo: 24 },
  preload: loadLeafSheet,
  build(b) {
    b.data.start = [0, 0, 16]; b.data.startYaw = 0;
    b.data.zones.push({ id: 'garden-lab', name: 'GARDEN LAB', min: [-34, -1, -14], max: [34, 9, 20], checkpoint: [0, 0, 16], yaw: 0, reverb: 'hall', sees: [],
      fog: 0xd3ad5e, fogDensity: 0.004, sky: 0xffe3ae, ground: 0x46602a, exposure: 1.17, amb: 0.5, cold: 0 });
    b.shell([[-33, -13], [33, -13], [33, 19], [-33, 19]], 0, { wall: 'hullDark', floor: 'concrete', ceil: 'hullDark', ceilAt: () => 8, wainscot: 'hull', trimMat: 'steel', ribs: 4 });
    const planter = new GardenPlanter(12), garden = planter.plants;
    for (const [i, { kind, x, z, top }] of PLINTHS.entries()) {
      b.solid('paintCream', at(cbox(1, top, 1, 0.03), x, top / 2, z), 'hull');
      garden.push({ kind, pos: [x + (kindOf(kind).hangs ? 0.5 : 0), top, z], yaw: 0, scale: 1, seed: i });
    }
    // A bed as the garden plants them (reference picture GH5).
    const [x0, x1, z0, z1, top] = BED;
    b.solid('paintTeal', at(cbox(x1 - x0, top, z1 - z0, 0.04), (x0 + x1) / 2, top / 2, (z0 + z1) / 2), 'hull');
    b.geo('soil', at(cbox(x1 - x0 - 0.1, 0.04, z1 - z0 - 0.1, 0.01), (x0 + x1) / 2, top, (z0 + z1) / 2));
    planter.bed([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], top, 'kitchen', { back: (_, z) => (z1 - z) / (z1 - z0) });
    planter.drape([[x0 + 2.1, top, z1], [x0, top, z1]], [0.5, 0.85], { crops: [['bean-vine', 1]], every: 0.26 });
    planter.build(b, [0, 1, 0]);
    for (let x = -24; x <= 24; x += 12) for (const z of [-5, 6, 15]) b.lamp([x, 7, z], 0xffd594, 260, 20);
  },
  script: () => ({ objective: () => 'Walk among the plants.' }),
};

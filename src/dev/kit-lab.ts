// Every part of the frozen ring's kit in one place, for judging up close: ?level=kit-lab. Spots are in
// src/dev/kit-lab.json. Add a part to the kit, add it here.
import { rectangle, registerBlockout, blockWalls, slabGeometry, blockMesh, type Outline } from '../levels/shared/blockout';
import { walls } from '../levels/hydroponics/kit/walls';
import { AMBER, bulkhead, growStrip, lantern, lowLamp, mount, panelLight } from '../levels/hydroponics/kit/fixtures';
import type { LevelBuilder } from '../game/level';
import type { LevelDef } from '../levels/types';

/** An honest test: no right angle but one, a recess, a doorway and a raised opening. */
const ROOM: Outline = [[-9, -12], [3, -13.5], [9, -9], [9, 2], [6.4, 5], [6.4, 9], [-4, 9], [-9, 4.4]];
const ROOF = 4.6;
const PORTALS = [{ edge: 2, along: 5.5, width: 2.4, bottom: 0, top: 2.9 }, { edge: 7, along: 5, width: 2, bottom: 0.9, top: 2.9 }];

function hall(b: LevelBuilder) {
  registerBlockout(b);
  blockMesh(b, 'floor', slabGeometry(ROOM, 0, 0.3)); blockMesh(b, 'ceiling', slabGeometry(ROOM, ROOF + 0.3, 0.3));
  blockWalls(b, ROOM, 0, ROOF, PORTALS);
  walls(b, { outline: ROOM, floor: 0, roof: ROOF, openings: PORTALS });
  for (const [x, z] of [[-3, -7], [3, -2], [-3, 4]]) panelLight(1.5, 0.7, { strength: 1.6, lamp: [26, 11] }).place(b, mount([x!, ROOF, z!], [0, -1, 0], [1, 0, 0]));
  growStrip(1.4, { lamp: [8, 5], wash: [0.9, 0.12] }).place(b, [8.72, 2.5, -4.6], -Math.PI / 2);
  bulkhead({ lamp: [9, 6], wash: [0.7, 0.2] }).place(b, [8.72, 2.2, -1.2], -Math.PI / 2);
  lantern({ lamp: [7, 5] }).place(b, [5.5, 0, 3]);
  lowLamp(1.2, { color: AMBER, wash: [0.6, 0.2] }).place(b, [8.72, 0.6, 0.6], -Math.PI / 2);
}

export const kitLab: LevelDef = {
  id: 'kit-lab', number: 0, name: 'RING KIT', blurb: 'Every part of the frozen ring, up close.',
  status: 'blockout', par: 120, secrets: 0,
  coldLoadout: { weapons: ['wrench', 'pulse'], current: 'pulse', cells: 100, lanceAmmo: 0 },
  build(b) {
    b.data.start = [0, 0, 4]; b.data.startYaw = 0;
    b.data.zones.push({ id: 'hall', name: 'RING KIT', min: [-10, -1, -14], max: [10, 6, 10], checkpoint: [0, 0, 4], yaw: 0, reverb: 'hall',
      fog: 0x0e1a1c, fogDensity: 0.012, cold: 1, exposure: 1.15, sky: 0x9fb8b4, ground: 0x26302e, amb: 0.55 });
    hall(b);
  },
  script: () => ({ objective: () => 'Walk the kit.' }),
};
export { rectangle };

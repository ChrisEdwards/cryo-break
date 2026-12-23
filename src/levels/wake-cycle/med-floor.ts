// Med-Deck's floors: dark blue resin with pale flecks and chalk lines that lead to the table, and round the table the
// only pale floor on the deck.
import type { LevelBuilder } from '../../game/level';
import { deck, floorPlan } from '../kit/floor';
import type { Outline } from '../shared/blockout';
import { medBounce } from './med-light';
import { DECK_Y, DOORS, EDGE, HULL, RAMP, TABLE, WALL } from './med-plan';
import { BEDS } from './med-ward';

export const MED_FLOOR = 'med-deck';
/** The pale ground under the light. */
export const STAGE = 2.55;
export function buildMedFloor(b: LevelBuilder) {
  const bays: Outline[] = BEDS.map(({ x, z, east, near, far }) => { const s = east ? -1 : 1, a = x + s * 0.4, c = x + s * 3.25; return [[a, z - near], [c, z - near], [c, z + far], [a, z + far]]; });
  floorPlan(b, {
    name: MED_FLOOR, outline: HULL, levels: [0, DECK_Y], base: 'epoxy', under: 'rubber',
    colors: { epoxy: 0x232b47, composite: 0xc4c6cf, rubber: 0x2b2f3a, slate: 0x39405c, drain: 0x5a6078 },
    zones: [
      { finish: 'composite', shape: { disc: [TABLE[0], TABLE[1], STAGE] }, why: 'The sterile field: anything dropped on it shows' },
      ...DOORS.map(([z, w]) => ({ finish: 'rubber' as const, shape: { rect: [WALL - 0.6, z - w / 2 - 0.1, WALL + 0.6, z + w / 2 + 0.1] as [number, number, number, number] }, why: 'Wheels are cleaned as they cross into the theatre' })),
    ],
    lines: [[[-21.8, -79.45], [-32.2, -79.45]], [[-21.8, -82.55], [-32.2, -82.55]], ...bays.map((o): Outline => [...o]), [[-25.9, -70.2], [-25.9, -79.1]], [[-25.9, -82.9], [-25.9, -91.8]]],
    finish: (m) => { medBounce().apply(m, '0.8'); }, wet: { film: 0.7, rough: 0.27, sky: 0x707ca8, even: 0.85, wall: WALL },
  });
  deck(b, MED_FLOOR, HULL, 0);
  const inner = RAMP.x + RAMP.width / 2;
  deck(b, MED_FLOOR, [[-46, -91.75], [inner, -91.75], [inner, RAMP.head], [-46, RAMP.head]], DECK_Y, 0.26);
  deck(b, MED_FLOOR, [[inner, -91.75], [EDGE, -91.75], [EDGE, -71.3], [inner, -71.3]], DECK_Y, 0.26);
}

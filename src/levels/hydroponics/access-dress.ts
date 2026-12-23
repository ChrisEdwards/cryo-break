// The way out of the Spire shaft: the service landing at the top of the rungs, and the passage from it to the lobby. Draws
// only: build.ts keeps the colliders. The shaft itself is shared/shaft-dress.ts.
import type { LevelBuilder } from '../../game/level';
import { SERVICE_RECESS, SERVICE_SILL, SPIRE } from '../shared/spire-shaft';
import { conduit } from '../kit/access';
import { sheetRoof } from '../kit/ceiling';
import { bulkhead, COLD, lowLamp } from '../kit/fixtures';
import { fringe, puddle, skirt } from '../kit/ice';
import { fanUnit } from '../kit/machines';
import { hash, Part } from '../kit/paint';
import { panel } from '../kit/panels';
import { portal } from '../kit/portal';
import { box, tube } from '../kit/shape';
import { PLANT_WALL, walls } from '../kit/walls';
import { WARM } from '../shared/shaft-dress';
import { CAR_ROOF, LOBBY_ENTRY_W, LOBBY_ENTRY_X, LOBBY_ENTRY_Z, SERVICE_CENTRE_Z, SERVICE_DOOR_X } from './layout';

const { top: TOP } = SPIRE;

/** The service landing at the top of the rungs: grating on raked struts, plated cheeks, and the door out. */
export function dressRecess(b: LevelBuilder) {
  const p = new Part(), [z0, z1] = SERVICE_RECESS, x0 = 2.96, x1 = SERVICE_DOOR_X + 0.31, y = SERVICE_SILL, cap = TOP - 0.2, L = x1 - x0, mid = (x0 + x1) / 2, zc = (z0 + z1) / 2, frost = 0.3;
  // Bar grating between angle irons.
  for (let x = x0 + 0.06; x < x1; x += 0.055) p.add('galv', box(0.012, 0.04, z1 - z0 - 0.1, 0.002, { open: ['-y'] }).translate(x, y - 0.02, zc), { frost: 0.24 });
  for (let z = z0 + 0.12; z < z1; z += 0.2) p.add('galv', box(L, 0.02, 0.012, 0.002, { open: ['-y'] }).translate(mid, y - 0.014, z), { frost: 0.24 });
  p.add('black', box(L, 0.01, z1 - z0, 0.001, { open: ['-y'] }).translate(mid, y - 0.17, zc), {});
  for (const z of [z0 + 0.03, z1 - 0.03]) p.add('galvDark', box(L, 0.2, 0.06, 0.008).translate(mid, y - 0.1, z), { slide: true, frost });
  p.add('galvDark', box(0.07, 0.24, z1 - z0, 0.01).translate(x0 + 0.03, y - 0.12, zc), { slide: true, frost }); p.decal({ kind: 'hazard', w: 2.3, h: 0.14 }, x0 - 0.006, y - 0.11, zc, -Math.PI / 2);
  fringe(p, [x0 + 0.02, y - 0.24, z0 + 0.1], [x0 + 0.02, y - 0.24, z1 - 0.1], { max: 0.7, seed: 4, cover: 0.6 });
  const cheek = (z: number, yaw: number, from: number) => {
    const q = new Part(), w = (x1 - 3.0) / 2;
    q.add('black', box(x1 - 3.0, cap - y, 0.01, 0.001, { open: ['-z'] }).translate((x1 - 3.0) / 2, (cap - y) / 2, 0.003), {});
    for (let i = 0; i < 2; i++) { panel(q, 'plain', i * w, (i + 1) * w, 0.06, 1.15, 0.012, { paint: 'charcoal', metal: 'galvDark', frost: 0.2, seed: hash(z, i) }); panel(q, i ? 'pressed' : 'vent', i * w, (i + 1) * w, 1.2, cap - y - 0.05, 0.012, { paint: 'tealGrey', metal: 'galvDark', frost: 0.16, seed: hash(z, i, 3) }); }
    q.merge(lowLamp(0.9, { color: COLD, strength: 1.7, wash: [0.9, 0.3], frost: 0.3 }), w, 0.42, 0.04);
    p.merge(q, from, y, z, yaw);
  };
  cheek(z0, 0, 3.0); cheek(z1, Math.PI, x1);
  p.add('steelDark', box(L - 0.04, 0.03, z1 - z0, 0.006, { open: ['+y'] }).translate(mid + 0.02, cap - 0.015, zc), { slide: true, frost: 0.24 });
  // The header stands out to the shaft side so its paint shows from the rungs.
  const face = SERVICE_DOOR_X - 0.61, hh = cap - y - 2.69;
  p.add('steelDark', box(0.7, hh, z1 - z0, 0.01, { open: ['+y', '+x'] }).translate(face + 0.35, y + 2.69 + hh / 2, zc), { slide: true, frost: 0.06 });
  p.merge(bulkhead({ color: WARM, strength: 2.8, frost: 0.2, wash: [0.8, 0.18] }, 0.12), 3.7, y + 2.5, z1 - 0.04, Math.PI);
  conduit(p, [[3.2, y + 2.8, z0 + 0.03], [5.0, y + 2.8, z0 + 0.03]], { n: 3, out: [0, 0, 1], frost: 0.3 });
  p.place(b, [0, 0, 0]);
  portal(b, [SERVICE_DOOR_X, y, SERVICE_CENTRE_Z], 'z', 2.46, 2.55, { frame: 'galvDark', color: COLD, strength: 2.4, frost: 0.3, header: false });
  // Struts under the landing, and the inspection grating behind the car.
  const s = new Part();
  for (const z of [z0 + 0.12, z1 - 0.12]) { s.add('galvDark', tube([[3.02, y - 1.27, z], [4.87, y - 0.26, z]], 0.06, 10), { slide: true, frost }); s.add('castDark', box(0.12, 0.4, 0.28, 0.012).translate(3.05, y - 1.27, z), { frost }); }
  for (let x = -1.36; x < 1.37; x += 0.055) s.add('galv', box(0.012, 0.04, 1.36, 0.002, { open: ['-y'] }).translate(x, CAR_ROOF - 0.16, -108.2), { frost: 0.3 });
  for (const z of [-108.86, -108.2, -107.54]) s.add('galvDark', box(2.76, 0.16, 0.05, 0.008).translate(0, CAR_ROOF - 0.225, z), { slide: true, frost: 0.35 });
  s.decal({ kind: 'hazard', w: 2.5, h: 0.1 }, 0, CAR_ROOF - 0.135, -107.6, 0, -Math.PI / 2);
  s.place(b, [0, 0, 0]);
}

/** The short passage from the shaft to the lobby's freight mezzanine: plant metal, cold strips along the floor. */
export function dressAccess(b: LevelBuilder, deck: [number, number][], roof: (x: number, z: number) => number) {
  const lobbyEdge = deck.findIndex(([x], i) => x === LOBBY_ENTRY_X && deck[i + 1]?.[0] === LOBBY_ENTRY_X), shaftEdge = deck.length - 1;
  walls(b, {
    outline: deck.map(([x, z]): [number, number] => [x, z < -104.9 ? z + 0.03 : z]), face: 0, floor: SERVICE_SILL, roof, seed: 83, services: 'cables', style: { ...PLANT_WALL, pitch: 1.7, frost: 0.16, panel: 'tealGrey', lower: 'steelDark' },
    openings: [{ edge: lobbyEdge, along: Math.abs(LOBBY_ENTRY_Z - deck[lobbyEdge]![1]), width: LOBBY_ENTRY_W, bottom: SERVICE_SILL, top: SERVICE_SILL + 2.65 }, { edge: shaftEdge, along: Math.abs(SERVICE_CENTRE_Z - deck[shaftEdge]![1]), width: 2.46, bottom: SERVICE_SILL, top: SERVICE_SILL + 2.55 }],
  });
  sheetRoof(b, [SERVICE_DOOR_X + 0.31, -104.95, LOBBY_ENTRY_X, -101.62], roof, { px: 1.5, pz: 1.6, seed: 14, frost: 0.3, lots: ['aluminiumDark', 'galv', 'steelDark'], deep: 0.14 });
  const p = new Part(), xs = Array.from({ length: 5 }, (_, i) => SERVICE_DOOR_X + 0.31 + i * (LOBBY_ENTRY_X - SERVICE_DOOR_X - 0.31) / 4);
  // Chequer plate in two lots, with a wet strip of grating down the middle.
  for (let i = 0; i < 4; i++) for (const [a, c, k] of [[-104.95, -103.75, 0], [-103.75, -102.75, 1], [-102.75, -101.6, 2]] as const) {
    const q = new Part(); panel(q, k === 1 ? 'perf' : 'plain', xs[i]!, xs[i + 1]!, -c, -a, 0, { paint: k === 1 ? 'galv' : 'steelDark', metal: 'galvDark', frost: 0.12, seed: hash(i, k) });
    p.merge(q, 0, SERVICE_SILL - 0.022, 0, 0, -Math.PI / 2);
  }
  p.merge(fanUnit(0.34, 0.2, { frost: 0.4 }), 9.4, SERVICE_SILL + 2.3, -104.86);
  for (const [x, z, k, lamp] of [[7.13, -103.4, 2.2, [26, 8]], [9.5, -103.5, 2.0, undefined]] as [number, number, number, [number, number] | undefined][]) {
    const q = new Part(); q.merge(lowLamp(1.2, { color: COLD, strength: k, frost: 0.3, lamp })); p.merge(q, x, roof(x, z) - 0.22, z, 0, Math.PI / 2);
  }
  puddle(p, 0.7, 0.4, 7.6, SERVICE_SILL, -103.9, 7); skirt(p, 6.2, 7.4, SERVICE_SILL, -104.34, { seed: 3, height: 0.12, reach: 0.3 });
  p.place(b, [0, 0, 0]);
}

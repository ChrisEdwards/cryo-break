import type { LevelBuilder, Zone } from '../../game/level';
import { blockBox, blockIncline, registerBlockout, type Outline } from '../shared/blockout';
import { AIRLOCK_SOUTH, ARRIVAL, CORRIDOR, HEART_PASSAGE, PASSAGE_FROM, THROAT } from './heart-layout';
import { ceiling } from '../kit/ceiling';
import { bulkhead, lowLamp } from '../kit/fixtures';
import { deck, floorPlan } from '../kit/floor';
import { puddle } from '../kit/ice';
import { controlBox } from '../kit/machines';
import { collidersOnly, Part, pick } from '../kit/paint';
import { panel } from '../kit/panels';
import { box, plate, tube, turn, type V2 } from '../kit/shape';
import { walls, type WallStyle } from '../kit/walls';
import { GARDEN_AIRLOCK, GARDEN_DOOR, GARDEN_PORTAL, GARDEN_STEP, TENDING_DECK, TOWER_HALL } from './tower-layout';

/** Behind the garden hatch: straight in, then a hard left into the passage, so the hall never sees the garden. The raised
 *  hatch hangs in a slot between the drum wall and the airlock's ceiling. */
export function buildGardenAirlock(b: LevelBuilder, air: Pick<Zone, 'fog' | 'fogDensity' | 'sky' | 'ground' | 'exposure' | 'amb' | 'cold'>) {
  registerBlockout(b);
  const { x, w, top } = GARDEN_PORTAL, { zone } = GARDEN_AIRLOCK;
  b.data.zones.push({
    id: zone, name: 'GARDEN AIRLOCK', quiet: true, min: [x - w / 2 - 0.3, TENDING_DECK - 0.5, -83], max: [PASSAGE_FROM, top + 4.4, AIRLOCK_SOUTH + 0.3],
    checkpoint: GARDEN_STEP, yaw: Math.PI, sees: [`${TOWER_HALL}@${GARDEN_DOOR}`, HEART_PASSAGE], reverb: 'corridor', ...air,
  });
  b.claim(zone, () => { collidersOnly(b, () => shell(b)); airlock(b); });
}

/** Plain, cold, and lit from the floor: nothing here says what is round the corner. */
const PLAIN: Partial<WallStyle> = { panel: 'castGrey', lower: 'aluminiumDark', frame: 'steelDark', metal: 'galvDark', plinth: 'rubber', kinds: ['plain', 'pressed', 'plain', 'split'], lowerKinds: ['plain', 'ribbed'], pitch: 2.1, row: 1.7, band: [1.12, 1.42] };
const floorOf = (b: LevelBuilder, name: string, outline: Outline, traffic: Outline, wet: number) => floorPlan(b, {
  name, outline, levels: [ARRIVAL], base: 'tread', film: wet, traffic: [{ path: traffic, width: 1.5 }],
  zones: [{ finish: 'rubber', shape: { path: traffic, width: 1.35 }, why: 'Matting where wet boots go' }],
});

function airlock(b: LevelBuilder) {
  const { x, w, sill, top } = GARDEN_PORTAL, { inner } = GARDEN_AIRLOCK, y = TENDING_DECK, { north, south, roof } = CORRIDOR, x0 = x - w / 2, x1 = x + w / 2, slot = inner + 0.46;
  const room: Outline = [[x0, inner - 0.2], [x1, inner - 0.2], [x1, north], [PASSAGE_FROM, north], [PASSAGE_FROM, south], [x0, south]];
  walls(b, { outline: room, floor: y, roof: (px) => px > x1 - 0.1 ? roof : top, face: 0, skip: [0, 3], services: 'cables', seed: 4, style: { ...PLAIN, frost: 0.42 } });
  ceiling(b, { outline: [[x0, slot], [x1, slot], [x1, south], [x0, south]], y: top, beams: 'x', seed: 2, style: { beam: 'steelDark', panel: 'galvDark', metal: 'galvDark', frost: 0.35, coffers: ['panel', 'vent', 'panel'], pitch: 1.7 } });
  ceiling(b, { outline: [[x1 + 0.02, north], [PASSAGE_FROM, north], [PASSAGE_FROM, south], [x1 + 0.02, south]], y: roof, beams: 'z', seed: 3, style: { beam: 'steelDark', panel: 'galvDark', metal: 'galvDark', frost: 0.25, coffers: ['panel', 'perf', 'panel'], pitch: 1.6 } });
  const name = floorOf(b, 'garden-airlock-deck', room, [[x, inner], [x, -78.6], [x + 0.8, -77.9], [PASSAGE_FROM, -77.9]], 0.5);
  deck(b, name, room, y, 0.06);
  const p = new Part(), mid = (north + south) / 2;
  backing(p, room, y, roof + 0.02, [0, 3]); p.add('steelDark', box(PASSAGE_FROM - x1, 0.02, south - north, 0.001).translate((x1 + PASSAGE_FROM) / 2, roof + 0.012, mid), {}); p.add('steelDark', box(w, 0.02, south - slot, 0.001).translate(x, top + 0.012, (south + slot) / 2), {});
  for (const [z0, z1, s] of [[inner, south, x0], [inner, north, x1]] as const) p.add('steelDark', box(0.024, top - roof, z1 - z0, 0.001).translate(s, (top + roof) / 2, (z0 + z1) / 2), {});
  p.add('steelDark', box(w, top - roof, 0.024, 0.001).translate(x, (top + roof) / 2, south), {});
  // The coaming, and the slot the hatch goes up into.
  p.add('railYellow', box(w, 0.012, 0.16, 0.003).translate(x, sill + 0.004, inner - 0.32), {});
  p.add('stainless', box(w, sill - y, 0.6, 0.02).translate(x, (sill + y) / 2, inner - 0.5), { slide: true, frost: 0.5 });
  p.add('stainless', plate([[0, 0], [0.95, 0], [0, sill - y]], w - 0.02, { back: true }).rotateY(-Math.PI / 2).translate(x + w / 2 - 0.01, y + 0.004, inner - 0.2), { slide: true, frost: 0.2 });
  for (const s of [-1, 1]) p.add('steelDark', box(0.03, top + 4.3 - y, 0.44, 0.004).translate(x + s * (w / 2 - 0.016), (top + 4.3 + y) / 2, inner + 0.22), { slide: true, frost: 0.5 });
  p.add('steelDark', box(w, 4.2, 0.03, 0.004).translate(x, top + 2.3, slot - 0.016), { slide: true, frost: 0.4 }); p.add('steelDark', box(w, 0.05, 0.5, 0.004).translate(x, top + 4.36, inner + 0.24), {});
  p.add('steel', box(w, 0.4, 0.16, 0.02).translate(x, top + 0.12, slot + 0.05), { slide: true, frost: 0.5 });
  // Over the way into the passage.
  const q = new Part(); panel(q, 'plain', 0.02, south - north - 0.02, roof + 0.05, top - 0.36, 0.05, { paint: 'castGrey', metal: 'galvDark', frost: 0.4, seed: 7 }); q.add('steelDark', box(south - north, 0.16, 0.2, 0.02).translate((south - north) / 2, roof + 0.02, 0.08), { slide: true, frost: 0.3 });
  p.merge(q, x1 - 0.024, 0, north, -Math.PI / 2);
  p.merge(controlBox(0.42, 0.55, 0.16, { paint: 'galvDark', frost: 0.4, lamp: 0x9fe8c8, lead: 0.4 }), x0 + 0.1, y + 1.55, -79.6, Math.PI / 2);
  p.merge(lowLamp(1.5, { color: 0xcfe6e6, strength: 1.5, wash: [1.4, 0.2], frost: 0.4 }), x0 + 0.24, y + 0.42, -78.4, Math.PI / 2);
  p.merge(lowLamp(1.8, { color: 0xcfe6e6, strength: 1.5, wash: [1.4, 0.2], frost: 0.3 }), 103.6, y + 0.42, north + 0.24);
  p.lamp(x - 0.6, y + 2.4, mid - 1, 0xb9d2d4, 9, 7);
  tools(p, x - 0.4, y, south);
  p.place(b, [0, 0, 0]);
}
/** Hung up by the door by someone who meant to be back: boots, an apron, a watering can. */
function tools(p: Part, x: number, y: number, south: number) {
  const z = south - 0.3;
  p.add('steelDark', box(1.7, 0.06, 0.05, 0.008).translate(x, y + 1.95, south - 0.12), { frost: 0.3 });
  for (const k of [-2, -1, 0, 1, 2]) p.add('stainless', tube([[x + k * 0.34, y + 1.95, south - 0.14], [x + k * 0.34, y + 1.93, south - 0.22], [x + k * 0.34, y + 1.97, south - 0.24]], 0.008, 6), { frost: 0.3 });
  const apron: V2[] = [[-0.12, 0], [0.12, 0], [0.15, -0.26], [0.27, -0.36], [0.24, -0.98], [-0.23, -0.96], [-0.27, -0.36], [-0.15, -0.26]];
  p.add('hoseGreen', plate(apron, 0.012, { back: true, c: 0.004 }).rotateY(Math.PI).translate(x - 0.34, y + 1.86, south - 0.2), { frost: 0.25, slide: true }); p.add('leatherDark', tube([[x - 0.46, y + 1.86, south - 0.2], [x - 0.34, y + 1.97, south - 0.22], [x - 0.22, y + 1.86, south - 0.2]], 0.007, 5), {});
  p.add('aluminiumDark', box(1.7, 0.045, 0.32, 0.008).translate(x, y + 0.3, z), { slide: true, frost: 0.35 }); for (const s of [-0.75, 0.75]) p.add('steelDark', box(0.04, 0.28, 0.28, 0.006).translate(x + s, y + 0.14, z), { frost: 0.4 });
  for (const [k, lean] of [[-0.62, 0], [-0.44, 0.04], [0.02, 0], [0.2, -0.05]] as const) {
    p.add('rubber', turn([[0.055, 0], [0.058, 0.14], [0.066, 0.36], [0.06, 0.362], [0.05, 0.14]], 14).scale(1, 1, 1.12).rotateZ(lean).translate(x + k, y + 0.33, z + 0.05), { frost: 0.3 }); p.add('rubber', turn([[0, 0], [0.056, 0.004], [0.058, 0.06], [0.03, 0.095], [0, 0.1]], 14, { soft: true }).scale(0.95, 1, 1.9).translate(x + k, y + 0.325, z - 0.06), { frost: 0.3 });
  }
  const c = new Part();
  c.add('galv', turn([[0.13, 0], [0.13, 0.27], [0.125, 0.275], [0.115, 0.26]], 20), { slide: true }).add('galv', tube([[0.12, 0.06, 0], [0.26, 0.2, 0], [0.36, 0.33, 0]], 0.016, 8), {}).add('galv', turn([[0.016, 0], [0.05, 0.05], [0, 0.056]], 12).rotateZ(-0.8).translate(0.36, 0.33, 0), {}).add('galv', tube([[-0.12, 0.08, 0], [-0.2, 0.2, 0], [-0.13, 0.36, 0], [0.05, 0.38, 0], [0.1, 0.27, 0]], 0.009, 6), {});
  p.merge(c, x + 0.6, y + 0.325, z, 0.7);
}

const PASSAGE_LEN = CORRIDOR.x1 - PASSAGE_FROM;
/** Sheet behind the panels, up to the plating overhead: no daylight between the two. It stands 22 mm behind the walls' own black backing. */
function backing(p: Part, plan: Outline, y: number, top: number, skip: number[]) {
  plan.forEach(([ax, az], i) => {
    if (skip.includes(i)) return;
    const [cx, cz] = plan[(i + 1) % plan.length]!, l = Math.hypot(cx - ax, cz - az), out = 0.022 / l;
    p.add('steelDark', box(l + 0.044, top - y, 0.024, 0.001).rotateY(-Math.atan2(cz - az, cx - ax)).translate((ax + cx) / 2 + (cz - az) * out, (y + top) / 2, (az + cz) / 2 - (cx - ax) * out), { slide: true });
  });
}

/** East along the drum's wall, then south to the light. The frost gives out on the way. */
export function gardenPassage(b: LevelBuilder) {
  const { x1, north, south, roof } = CORRIDOR, y = ARRIVAL, plan: Outline = [[PASSAGE_FROM, north], [x1, north], [x1, THROAT.z], [THROAT.x0, THROAT.z], [THROAT.x0, south], [PASSAGE_FROM, south]];
  collidersOnly(b, () => {
    blockBox(b, 'floor', [PASSAGE_FROM, y - 0.3, north], [x1, y, south]);
    blockBox(b, 'floor', [THROAT.x0, y - 0.3, south], [THROAT.x1, y, THROAT.z]);
    blockBox(b, 'wall', [PASSAGE_FROM, y - 0.3, north - 0.3], [x1 + 0.3, roof + 0.3, north]);
    blockBox(b, 'wall', [x1, y - 0.3, north], [x1 + 0.3, THROAT.roof + 0.3, THROAT.z]);
    blockBox(b, 'wall', [PASSAGE_FROM, y - 0.3, south], [THROAT.x0, roof + 0.3, south + 0.3]);
    blockBox(b, 'wall', [THROAT.x0 - 0.3, y - 0.3, south + 0.3], [THROAT.x0, THROAT.roof + 0.3, THROAT.z]);
    blockBox(b, 'ceiling', [PASSAGE_FROM, roof, north], [x1, roof + 0.3, south]);
    blockBox(b, 'ceiling', [THROAT.x0, THROAT.roof, south], [THROAT.x1, THROAT.roof + 0.3, THROAT.z]);
  });
  const style = { ...PLAIN, frost: 0.1 };
  walls(b, { outline: plan, floor: y, roof: (px, pz) => pz > south + 0.05 && px > THROAT.x0 - 0.1 ? THROAT.roof : roof, face: 0, skip: [2, 5], services: 'mixed', seed: 12, style });
  ceiling(b, { outline: [[PASSAGE_FROM, north], [x1, north], [x1, south], [PASSAGE_FROM, south]], y: roof, beams: 'z', seed: 6, style: { beam: 'steelDark', panel: 'galvDark', metal: 'galvDark', frost: 0.08, coffers: ['panel', 'vent', 'panel', 'perf'], pitch: 1.6 } });
  ceiling(b, { outline: [[THROAT.x0, south], [THROAT.x1, south], [THROAT.x1, THROAT.z], [THROAT.x0, THROAT.z]], y: THROAT.roof, beams: 'x', seed: 8, style: { beam: 'steelDark', panel: 'galvDark', metal: 'galvDark', frost: 0, coffers: ['panel', 'perf'], pitch: 1.5 } });
  const mid = (north + south) / 2, tx = (THROAT.x0 + THROAT.x1) / 2;
  deck(b, floorOf(b, 'heart-passage-deck', plan, [[PASSAGE_FROM, mid], [tx - 0.6, mid], [tx, mid + 0.6], [tx, THROAT.z]], 0.85), plan, y, 0.06);
  const p = new Part();
  backing(p, plan, y, THROAT.roof + 0.02, [2, 5]); p.add('steelDark', box(PASSAGE_LEN + 0.1, 0.02, south - north, 0.001).translate((PASSAGE_FROM + x1) / 2, roof + 0.012, mid), {}); p.add('steelDark', box(THROAT.x1 - THROAT.x0, 0.02, THROAT.z - south, 0.001).translate(tx, THROAT.roof + 0.012, (south + THROAT.z) / 2), {});
  for (const [x, z] of [[106.6, -78.7]] as const) puddle(p, pick(0.4, 0.7, x), pick(0.3, 0.5, z), x, y + 0.004, z, x);
  p.merge(lowLamp(1.8, { color: 0xcfe6e6, strength: 1.2, wash: [1.4, 0.16] }), 107.4, y + 0.42, north + 0.24);
  // One small lamp at the far end: enough to run toward.
  p.merge(bulkhead({ color: 0xffb469, strength: 2.6, wash: [2.4, 0.3] }, 0.17), x1 - 0.1, y + 2.25, -78.2, -Math.PI / 2);
  p.lamp(x1 - 0.45, y + 2.2, -78.2, 0xffb469, 9, 8);
  p.place(b, [0, 0, 0]);
}


function shell(b: LevelBuilder) {
  const { x, w, sill, top } = GARDEN_PORTAL, { inner } = GARDEN_AIRLOCK;
  const x0 = x - w / 2, x1 = x + w / 2, slot = inner + 0.46, floor = TENDING_DECK, south = AIRLOCK_SOUTH, { north, roof } = CORRIDOR;
  // The coaming runs through the drum wall, then drops back to deck height. The hatch's own frame covers its front.
  blockBox(b, 'floor', [x0, sill - 0.3, -83.29], [x1, sill, inner - 0.2], false);
  b.physics_box([x, sill - 0.15, (inner - 84.26) / 2], [w / 2, 0.15, (inner + 83.86) / 2]);
  blockBox(b, 'floor', [x0, floor - 0.3, inner - 0.2], [x1, floor, south]);
  blockIncline(b, [x, floor, inner + 0.75], [x, sill, inner - 0.2], w);
  blockBox(b, 'wall', [x0 - 0.3, floor - 0.3, inner], [x0, top + 4.4, south + 0.3]);
  blockBox(b, 'wall', [x1, floor - 0.3, inner], [x1 + 0.3, top + 4.4, north]);
  blockBox(b, 'wall', [x1, roof, north], [x1 + 0.3, top + 0.3, south]);
  blockBox(b, 'wall', [x0, floor - 0.3, south], [PASSAGE_FROM, top + 0.3, south + 0.3]);
  blockBox(b, 'ceiling', [x0, top, slot], [x1, top + 0.3, south]);
  blockBox(b, 'wall', [x0, top + 0.3, slot], [x1, top + 4.4, slot + 0.2]);
  // The passage's first few metres, as far as anything in the hall can see.
  blockBox(b, 'floor', [x1, floor - 0.3, north], [PASSAGE_FROM, floor, south]);
  blockBox(b, 'wall', [x1 + 0.3, floor - 0.3, north - 0.3], [PASSAGE_FROM, roof + 0.3, north]);
  blockBox(b, 'ceiling', [x1 + 0.3, roof, north], [PASSAGE_FROM, roof + 0.3, south]);
}

// Under the Heart's balcony: a planted back wall between frames, three columns, and the store nobody is meant to find.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockBox, blockMesh, type Outline } from '../shared/blockout';
import { SHELF_BACK, SHELF_END } from './heart-ground';
import { crate, mister, pot } from './heart-dock';
import { dress, stud } from './heart-kit';
import { ARRIVAL, ARRIVAL_HANG, GROUND, HEART_SECRET, inset, NOOK, NOOK_PRIZE, THROAT, UNDERCROFT } from './heart-layout';
import { ceiling } from '../kit/ceiling';
import { bulkhead } from '../kit/fixtures';
import { cabinet, controlBox } from '../kit/machines';
import { collidersOnly, Part, pick, type Paint } from '../kit/paint';
import { flange, gauge, pipe, support, valve } from '../kit/pipes';
import { box, rod, tube, turn } from '../kit/shape';
import { walls, type WallStyle } from '../kit/walls';

/** How far the irrigation set's pipework stands off the west wall. */
const SET = 0.36;
/** The soffit's mains: what they are, where they run, and where each comes down the west wall. */
const MAINS: { paint: Paint; r: number; z: number; drop: number; down: number }[] = [
  { paint: 'pipeBlue', r: 0.11, z: -71.6, drop: 0.55, down: -71.55 }, { paint: 'pvcWhite', r: 0.085, z: -71.9, drop: 0.52, down: -72.0 }, { paint: 'copper', r: 0.05, z: -72.14, drop: 0.49, down: -72.38 },
];
/** Where the three risers stand along the west wall. */
const RISERS = [-72.7, -73.08, -73.8] as const;
const AMBER = 0xffc27a, COLUMNS = [[96.5, -71], [103, -69.9], [109.5, -69.4]] as const;
const WARM: Partial<WallStyle> = {
  panel: 'warmGrey', lower: 'warmGreyDark', frame: 'aluminiumDark', metal: 'aluminium', plinth: 'rubber', band: null, frost: 0, pitch: 2.5, row: 1.6,
  kinds: ['plain', 'pressed', 'plain', 'vent', 'split', 'plain'], lowerKinds: ['plain', 'pressed', 'hatch', 'plain'],
};

export function undercroft(b: LevelBuilder) {
  const { x0, x1, back, roof } = UNDERCROFT, y = GROUND, { front, door: [d0, d1] } = NOOK, iw = x1 + 0.28, ie = NOOK.x1 - 0.28;
  collidersOnly(b, () => {
    blockBox(b, 'lining', [x0, y, back - 0.3], [NOOK.x1, roof, back]);
    // The west end is walled in behind the planted steps, up to the soffit, and the irrigation set stands against it.
    blockBox(b, 'lining', [x0 - 0.2, y, SHELF_BACK], [SHELF_END, roof, SHELF_BACK + 0.3]);
    blockBox(b, 'cover', [x0, y, -75.05], [x0 + 0.72, y + 1.9, -71.25]);
    blockBox(b, 'cover', [THROAT.x0 - 0.32, roof, back - 0.22], [THROAT.x1 + 0.32, ARRIVAL - 0.32, THROAT.z]);
    for (const [x, z] of COLUMNS) blockMesh(b, 'cover', new THREE.CylinderGeometry(0.32, 0.4, roof - y, 10).translate(x, (roof + y) / 2, z));
    blockBox(b, 'lining', [x1, y, back], [iw, roof, front]); blockBox(b, 'lining', [ie, y, back - 0.9], [NOOK.x1, roof, front]);
    blockBox(b, 'lining', [x1, y, front], [d0, roof, front + 0.26]); blockBox(b, 'lining', [d1, y, front], [NOOK.x1, roof, front + 0.26]);
    blockBox(b, 'lining', [d0, y + 2.9, front], [d1, roof, front + 0.26]);
    blockBox(b, 'cover', [NOOK.x1 - 1.1, y, back + 0.1], [NOOK.x1 - 0.3, y + 1.1, back + 2.4]);
  });
  const [px, py, pz] = NOOK_PRIZE;
  b.data.pickups.push({ kind: 'overcharge', pos: [px, py, pz] }, { kind: 'health', pos: [px - 1.7, py, pz - 0.4], amount: 25 }, { kind: 'cells', pos: [px - 1.7, py, pz + 1], amount: 25 });
  b.data.triggers.push({ id: HEART_SECRET, min: [x1 + 0.3, y - 0.2, back], max: [NOOK.x1 - 0.3, y + 2.4, front - 0.4], once: true });

  dress(b, 'undercroft', () => {
    const open = { floor: y, roof, face: 0, style: WARM, services: 'none' as const };
    walls(b, { ...open, outline: [[SHELF_END, SHELF_BACK], [x0, SHELF_BACK], [x0, back], [x1, back], [x1, front + 0.26]], open: true, seed: 21 });
    walls(b, { ...open, outline: [[x1, front + 0.26], [NOOK.x1, front + 0.26], [NOOK.x1, front - 0.6]], open: true, outside: false, openings: [{ edge: 0, along: (d0 + d1) / 2 - x1, width: d1 - d0, bottom: y, top: y + 2.9 }], seed: 22 });
    ceiling(b, { outline: inset(ARRIVAL_HANG, 0.05), y: roof, beams: 'z', seed: 5, style: { beam: 'aluminiumDark', panel: 'warmGreyDark', metal: 'galvDark', frost: 0, coffers: ['panel', 'perf', 'panel', 'panel', 'open'], pitch: 2.6, bay: 1.7, far: true } });
    const p = new Part();
    p.add('warmGreyDark', box(THROAT.x1 - THROAT.x0 + 0.64, 0.02, THROAT.z - back + 0.22, 0.002).translate((THROAT.x0 + THROAT.x1) / 2, roof - 0.012, (THROAT.z + back - 0.22) / 2), { slide: true });
    COLUMNS.forEach(([x, z], i) => p.merge(column(i), x, y, z));
    // Lights on the back wall, one to a pair of frames: what draws you in under the balcony.
    for (const x of [92.6, 97.6, 102.6, 107.6, 112.6]) p.merge(bulkhead({ color: AMBER, strength: 2.2, wash: [2.6, 0.32], housing: 'castGrey' }, 0.14), x, y + 2.7, back + 0.1);
    // Mains along the soffit, on their hangers: out of the store's wall at one end, down to the irrigation set at the other.
    MAINS.forEach(({ paint, r, z, drop, down }) => {
      const h = roof - drop, line = pipe(p, [[x1 + 0.05, h, z - 0.2], [109, h, z + 0.6], [97, h, z + 0.3], [x0 + 1.6, h, z - 0.3], [x0 + SET, h, down], [x0 + SET, y + 1.1, down]], r, { paint, frost: 0, flange: 0, seg: 12, sweep: 2.6 });
      const foot = line.elbows.at(-1)![1];
      for (const s of [line.elbows.at(-1)![0] - 0.06, foot + 0.06]) flange(p, line.station(s), r, { lite: true, frost: 0 });
      support(p, line.station(foot + 0.8), r, { kind: 'wall', reach: SET, toward: [-1, 0, 0], paint: 'galvDark', frost: 0 });
      p.add('castGrey', turn([[r * 1.9, 0], [r * 1.9, 0.02], [r * 1.35, 0.03], [r * 1.02, 0.07]], 18).rotateZ(Math.PI / 2).translate(x1, h, z - 0.2), { slide: true });
    });
    for (let x = x0 + 1.5; x < x1; x += 2.6) p.add('galvDark', box(0.05, 0.04, 1.1, 0.006).translate(x, roof - 0.68, -71.7), {}).add('galvDark', rod(0.012, 0.66, 5).translate(x, roof - 0.68, -71.25), {}).add('galvDark', rod(0.012, 0.66, 5).translate(x, roof - 0.68, -72.15), {});
    irrigation(p);
    p.place(b, [0, 0, 0]);
  });
  dress(b, 'store', () => store(b, [[iw, back], [ie, back], [ie, front], [iw, front]]));
}

/** Where the mains come down: a header on cast stands, a valve and a riser for each terrace above, the feed dosing beside it. */
function irrigation(p: Part) {
  const { x0 } = UNDERCROFT, y = GROUND, x = x0 + SET, h = y + 0.62, out: V3 = [1, 0, 0];
  const header = (z0: number, z1: number, r: number, paint: Paint) => {
    const line = pipe(p, [[x, h, z0], [x, h, z1]], r, { paint, frost: 0, flange: 0, seg: 18 });
    for (const [z, way] of [[z0, 1], [z1, -1]] as const) {
      flange(p, { at: [x, h, z - way * 0.03], dir: [0, 0, 1] }, r, { frost: 0 });
      // A blank bolted over the end.
      p.add('castGrey', turn([[r * 1.42, 0], [r * 1.42, 0.022], [r * 1.36, 0.03], [r * 0.5, 0.034], [0, 0.036]], 20).rotateX(way * Math.PI / 2).translate(x, h, z), { slide: true });
    }
    return line;
  };
  const water = header(-71.3, -74.05, 0.15, 'pipeBlue');
  for (const s of [0.42, 2.3]) support(p, water.station(s), 0.15, { kind: 'stand', reach: 0.62, frost: 0 });
  // The mains drop into it through a valve each. The feeds join by saddles, so both run in the one header.
  for (const { paint, r, down } of MAINS) {
    pipe(p, [[x, y + 1.12, down], [x, h, down]], r, { paint, frost: 0, flange: 0, seg: 12 });
    valve(p, { at: [x, y + 1.12, down], dir: [0, 1, 0] }, r, { up: out, wheel: paint === 'pipeBlue' ? 'red' : 'castTeal', frost: 0 });
    p.add('castGrey', turn([[r * 1.9, 0.1], [r * 1.9, 0.165], [r * 1.5, 0.185], [r * 1.02, 0.2]], 18).translate(x, h, down), { slide: true });
  }
  // One riser for each terrace, back into the wall under the beds it waters. A wall frame stands at z -73.41: two go one side of it, one
  // the other, so that it covers neither a riser nor its plate.
  ['TERRACE 1', 'TERRACE 2', 'WALL BEDS'].forEach((name, i) => {
    const z = RISERS[i]!, top = y + 2.1 - i * 0.26, r = 0.055;
    const line = pipe(p, [[x, h, z], [x, top, z], [x0 - 0.05, top, z]], r, { paint: 'pipeBlue', frost: 0, flange: 0, seg: 12, sweep: 2.4 });
    valve(p, { at: [x, y + 1.18, z], dir: [0, 1, 0] }, r, { up: out, wheel: 'castTeal', frost: 0 });
    p.add('castGrey', turn([[r * 1.9, 0.1], [r * 1.9, 0.165], [r * 1.5, 0.185], [r * 1.02, 0.2]], 16).translate(x, h, z), { slide: true });
    flange(p, line.station(line.elbows[0]![0] - 0.05), r, { lite: true, frost: 0 });
    p.add('castGrey', turn([[0.125, 0], [0.125, 0.016], [0.08, 0.022], [0.075, 0.05], [0.056, 0.056]], 18).rotateZ(-Math.PI / 2).translate(x0 + 0.055, top, z), { slide: true });
    p.decal({ kind: 'plate', title: name, w: 0.3, h: 0.1 }, x0 + 0.075, top + 0.24, z, Math.PI / 2);
  });
  gauge(p, [x, h + 0.16, -73.43], out, { r: 0.075, unit: 'BAR', max: 6, value: 0.55, stem: 0.1, frost: 0 });
  // Dosing: a controller on the wall over a drum of feed, its line looped up to the header.
  p.merge(controlBox(0.42, 0.56, 0.2, { paint: 'warmGreyDark', frost: 0, lamp: 0x7dff9a, glands: 3, lead: 0.35, text: 'IRRIGATION' }), x0 + 0.075, y + 1.75, -74.6, Math.PI / 2);
  p.add('hoseGreen', turn([[0, 0], [0.24, 0], [0.265, 0.02], [0.265, 0.25], [0.275, 0.262], [0.265, 0.274], [0.265, 0.5], [0.275, 0.512], [0.265, 0.524], [0.265, 0.76], [0.245, 0.79], [0.22, 0.79], [0.215, 0.775], [0, 0.775]], 28).translate(x0 + 0.42, y + 0.06, -74.62), { slide: true });
  p.add('galvDark', box(0.66, 0.06, 0.66, 0.01).translate(x0 + 0.42, y + 0.03, -74.62), { slide: true });
  p.add('castGrey', turn([[0.05, 0], [0.05, 0.05], [0.03, 0.06], [0, 0.06]], 12).translate(x0 + 0.42, y + 0.83, -74.62), {});
  p.add('rubber', tube([[x0 + 0.42, y + 0.88, -74.62], [x0 + 0.42, y + 1.05, -74.6], [x0 + 0.4, y + 1.1, -74.44], [x, y + 0.98, -74.2], [x, y + 0.8, -73.96], [x, h + 0.1, -73.92]], 0.017, 8, { swap: true }), {});
  // Posts close the wall's corner, and its end against the planted steps.
  const tall = UNDERCROFT.roof - y;
  p.add('aluminiumDark', box(0.14, tall, 0.14, 0.012).translate(x0 + 0.06, y + tall / 2, SHELF_BACK - 0.05), { slide: true });
  p.add('aluminiumDark', box(0.13, tall, 0.27, 0.012).translate(SHELF_END - 0.03, y + tall / 2, SHELF_BACK + 0.04), { slide: true });
  p.merge(bulkhead({ color: AMBER, strength: 2.4, wash: [2.6, 0.34], housing: 'castGrey' }, 0.14), 91.9, y + 2.75, SHELF_BACK - 0.1, Math.PI);
  p.merge(bulkhead({ color: AMBER, strength: 2.6, wash: [2.6, 0.34], housing: 'castGrey' }, 0.14), x0 + 0.1, y + 2.75, -72.9, Math.PI / 2);
  p.wash(AMBER, 0.34, 3, 2, x0 + 1.4, y + 0.045, -73.1, 0, -Math.PI / 2);
  p.decal({ kind: 'drip', w: 0.5, h: 0.9, seed: 4, strength: 0.5 }, x0 + 0.075, y + 1.2, RISERS[2], Math.PI / 2);
}

function column(i: number): Part {
  const p = new Part(), h = UNDERCROFT.roof - GROUND;
  p.add('warmGrey', turn([[0.235, 0.16], [0.235, h - 0.36]], 20), { slide: true });
  p.add('castGrey', turn([[0.4, 0], [0.4, 0.045], [0.39, 0.055], [0.29, 0.06], [0.262, 0.1], [0.262, 0.2], [0.236, 0.22]], 20), { slide: true });
  p.add('castGrey', turn([[0.236, h - 0.5], [0.27, h - 0.46], [0.27, h - 0.34], [0.36, h - 0.16], [0.42, h - 0.12], [0.42, h - 0.02], [0, h - 0.02]], 20), { slide: true });
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; p.add('stainless', stud(0.024).translate(Math.cos(a) * 0.345, 0.056, Math.sin(a) * 0.345), {}); }
  for (const y of [1.15, 1.35]) p.add('railYellow', turn([[0.2355, y], [0.2385, y + 0.003], [0.2385, y + 0.087], [0.2355, y + 0.09]], 20), { slide: true });
  p.add('galv', tube([[0.26, 0.3, 0.05], [0.26, h - 0.5, 0.05]], 0.018, 7), {});
  p.merge(controlBox(0.2, 0.28, 0.11, { paint: 'warmGreyDark', frost: 0, lamp: 0x7dff9a, lead: 0.3 }), 0, 1.75 + (i % 2) * 0.1, 0.232);
  p.lens(box(0.16, 0.05, 0.012, 0.004).translate(0, 0.5, 0.246), AMBER, 3); p.add('castDark', box(0.2, 0.085, 0.02, 0.006).translate(0, 0.5, 0.236), {});
  p.wash(AMBER, 0.34, 2.2, 1.7, 0, 0.045, 0.9, 0, -Math.PI / 2);
  return p;
}

/** Somebody has kept spares here for eleven years, and a chair to look at them from. */
function store(b: LevelBuilder, plan: Outline) {
  const { roof, back } = UNDERCROFT, y = GROUND, { front, door: [d0, d1] } = NOOK, [x0, x1] = [plan[0]![0], plan[1]![0]];
  walls(b, { outline: plan, floor: y, roof, face: 0, services: 'none', seed: 31, openings: [{ edge: 2, along: x1 - (d0 + d1) / 2, width: d1 - d0, bottom: y, top: y + 2.9 }], style: { ...WARM, panel: 'warmGrey', lower: 'sageGrey', kinds: ['plain', 'pressed', 'split', 'plain'] } });
  const p = new Part();
  p.merge(cabinet(2.3, 1.1, 0.8, { paint: 'sage', frost: 0, doors: 3, title: 'GARDEN STORE', vents: false }), NOOK.x1 - 0.3, y, back + 1.25, -Math.PI / 2);
  for (let i = 0; i < 6; i++) pot(p, NOOK.x1 - 0.55 - (i % 2) * 0.2, y + 1.132, back + 0.45 + Math.floor(i / 2) * 0.2, 0.075, 0.13, i, i !== 3);
  mister(p, NOOK.x1 - 0.7, y + 1.132, back + 1.35); crate(p, NOOK.x1 - 0.68, y + 1.132, back + 1.95, 0.5, 0.24, 0.42, 'pvcGrey');
  // A rack of four shelves along the back: feed, cloth, pots, a coil of hose.
  const w = 2.9, cx = x0 + 0.35 + w / 2, z = back + 0.52;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add('galv', box(0.045, 2.3, 0.045, 0.005).translate(cx + sx * w / 2, y + 1.15, z + sz * 0.22), { slide: true });
  for (const h of [0.2, 0.85, 1.5, 2.15]) p.add('galvDark', box(w + 0.05, 0.035, 0.5, 0.008).translate(cx, y + h, z), { slide: true });
  // Sacks slumped on each other.
  for (let i = 0; i < 7; i++) {
    const g = turn([[0, 0], [0.2, 0.006], [0.27, 0.05], [0.265, 0.1], [0.19, 0.145], [0, 0.155]], 16, { soft: true }).scale(1.05, 1, 0.72).rotateY(pick(-0.3, 0.3, i));
    p.add(i % 3 ? 'cream' : 'olive', g.translate(cx - 1.05 + (i % 4) * 0.58 + (i > 3 ? 0.26 : 0), y + 0.22 + (i > 3 ? 0.13 : 0), z), { slide: true, shade: pick(0.75, 1, i, 3) });
  }
  crate(p, cx - 1.05, y + 0.87, z, 0.55, 0.3, 0.42, 'pvcGrey'); crate(p, cx - 0.42, y + 0.87, z, 0.55, 0.3, 0.42, 'olive');
  for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) if (i + k < 9) pot(p, cx + 0.15 + (i % 4) * 0.29, y + 0.87 + k * 0.05, z - 0.11 + Math.floor(i / 4) * 0.22, 0.1, 0.17, i * 3 + k, false);
  const coil: V3[] = Array.from({ length: 90 }, (_, i): V3 => { const a = i / 89 * Math.PI * 8, r = 0.21 + 0.012 * Math.sin(i * 0.7); return [cx - 1.0 + Math.cos(a) * r, y + 1.55 + i / 89 * 0.16, z + Math.sin(a) * r]; });
  p.add('hoseGreen', tube(coil, 0.02, 7, { swap: true }), { slide: true });
  for (let i = 0; i < 4; i++) p.add('pvcGrey', turn([[0.1, 0], [0.105, 0.24], [0.06, 0.3], [0.045, 0.31], [0.045, 0.35], [0, 0.352]], 16).translate(cx - 0.45 + i * 0.26, y + 1.518, z), { slide: true, shade: pick(0.85, 1.1, i) });
  crate(p, cx + 0.95, y + 1.518, z, 0.6, 0.26, 0.42, 'railYellow');
  // A panel's worth of light, turned low.
  p.merge(bulkhead({ color: 0xffdcb8, strength: 2.4, wash: [2.2, 0.3], housing: 'castGrey' }, 0.16), (d0 + d1) / 2, y + 2.72, back + 0.1);
  p.lamp((d0 + d1) / 2, y + 1.9, back + 2.2, 0xffdcb8, 30, 8);
  p.place(b, [0, 0, 0]); void front;
}

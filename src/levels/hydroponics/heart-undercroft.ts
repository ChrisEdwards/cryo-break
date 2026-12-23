// Under the Heart's balcony: a planted back wall between frames, three columns, and the store nobody is meant to find.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockBox, blockMesh, type Outline } from '../shared/blockout';
import { crate, mister, pot } from './heart-dock';
import { dress, stud } from './heart-kit';
import { ARRIVAL, ARRIVAL_HANG, GROUND, HEART_SECRET, inset, NOOK, NOOK_PRIZE, THROAT, UNDERCROFT } from './heart-layout';
import { ceiling } from '../kit/ceiling';
import { bulkhead } from '../kit/fixtures';
import { cabinet, controlBox } from '../kit/machines';
import { collidersOnly, Part, pick } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { walls, type WallStyle } from '../kit/walls';

const AMBER = 0xffc27a, COLUMNS = [[96.5, -71], [103, -69.9], [109.5, -69.4]] as const;
const WARM: Partial<WallStyle> = {
  panel: 'warmGrey', lower: 'warmGreyDark', frame: 'aluminiumDark', metal: 'aluminium', plinth: 'rubber', band: null, frost: 0, pitch: 2.5, row: 1.6,
  kinds: ['plain', 'pressed', 'plain', 'vent', 'split', 'plain'], lowerKinds: ['plain', 'pressed', 'hatch', 'plain'],
};

export function undercroft(b: LevelBuilder) {
  const { x0, x1, back, roof } = UNDERCROFT, y = GROUND, { front, door: [d0, d1] } = NOOK, iw = x1 + 0.28, ie = NOOK.x1 - 0.28;
  collidersOnly(b, () => {
    blockBox(b, 'lining', [x0, y, back - 0.3], [NOOK.x1, roof, back]);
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
    walls(b, { ...open, outline: [[x0, back], [x1, back], [x1, front + 0.26]], open: true, seed: 21 });
    walls(b, { ...open, outline: [[x1, front + 0.26], [NOOK.x1, front + 0.26], [NOOK.x1, front - 0.6]], open: true, outside: false, openings: [{ edge: 0, along: (d0 + d1) / 2 - x1, width: d1 - d0, bottom: y, top: y + 2.9 }], seed: 22 });
    ceiling(b, { outline: inset(ARRIVAL_HANG, 0.05), y: roof, beams: 'z', seed: 5, style: { beam: 'aluminiumDark', panel: 'warmGreyDark', metal: 'galvDark', frost: 0, coffers: ['panel', 'perf', 'panel', 'panel', 'open'], pitch: 2.6, bay: 1.7, far: true } });
    const p = new Part();
    p.add('warmGreyDark', box(THROAT.x1 - THROAT.x0 + 0.64, 0.02, THROAT.z - back + 0.22, 0.002).translate((THROAT.x0 + THROAT.x1) / 2, roof - 0.012, (THROAT.z + back - 0.22) / 2), { slide: true });
    COLUMNS.forEach(([x, z], i) => p.merge(column(i), x, y, z));
    // Lights on the back wall, one to a pair of frames: what draws you in under the balcony.
    for (const x of [92.6, 97.6, 102.6, 107.6, 112.6]) p.merge(bulkhead({ color: AMBER, strength: 2.2, wash: [2.6, 0.32], housing: 'castGrey' }, 0.14), x, y + 2.7, back + 0.1);
    // Mains along the soffit, on their hangers.
    ([['pipeBlue', 0.11, -71.6, 0.55], ['pvcWhite', 0.085, -71.9, 0.52], ['copper', 0.05, -72.14, 0.49]] as const).forEach(([paint, r, z, drop]) => p.add(paint, tube([[x0 + 0.1, roof - drop, z - 0.3], [97, roof - drop, z + 0.3], [109, roof - drop, z + 0.6], [x1 - 0.1, roof - drop, z - 0.2]], r, 10, { swap: true }), { slide: true }));
    for (let x = x0 + 1.5; x < x1; x += 2.6) p.add('galvDark', box(0.05, 0.04, 1.1, 0.006).translate(x, roof - 0.68, -71.7), {}).add('galvDark', rod(0.012, 0.66, 5).translate(x, roof - 0.68, -71.25), {}).add('galvDark', rod(0.012, 0.66, 5).translate(x, roof - 0.68, -72.15), {});
    p.place(b, [0, 0, 0]);
  });
  dress(b, 'store', () => store(b, [[iw, back], [ie, back], [ie, front], [iw, front]]));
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

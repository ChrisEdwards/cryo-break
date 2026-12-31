// Inside the main: the wet lining, its bolted joint rings, the instrument lines, the floors you step on to, and the dark
// mouth a long way up. Two stretches wear it: the climb into the tank, and the last climb to the Foundry.
import type { LevelBuilder } from '../../game/level';
import type { RingWetOptions } from '../../render/materials/ring-wet';
import { blockMesh, slabGeometry, type Outline } from '../shared/blockout';
import { tube as facetTube } from '../shared/blockout-round';
import { collidersOnly, pick } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { box, Faces, plate as cutPlate, turn, type V2, type V3 } from '../kit/shape';
import { makeLadder } from '../../game/climb';
import { ladderGeometry } from '../../render/ladder';
import { channelOverhead } from './riser-view';
import { boreMouth, innerRing, lines, MOUTH_RISE, QUENCH_WHITE, stains, ties } from '../shared/main-bore';
import { MAIN } from './heart-layout';
import { AXIS, junction } from './main-pipe';
import { boltCircle, clear, facing, grating, lineOf, Part, pol, pool, print, rect, ringBar, shell, soaked, type Gap } from '../kit/round';
import {
  around, FACET, FACETS, FILTERS, HIGH_SHELF, LAST_REACH, LAST_RUNGS, LAST_RUNGS_TOP, LAST_TOP, outward, RISER_RUNGS, SIDE_HATCH, SKIN, TANK_DOOR, TANK_FLOOR, TOP_HATCH,
} from './riser-layout';

const PALE = 0xd6efe6;
const R = SKIN.inner, HALF = FACET * 2;
const FLOOR = SIDE_HATCH.floor;
/** Drained minutes ago: film and rivulets everywhere, lime where it stood. */
const LINING: RingWetOptions = {
  round: { x: MAIN.x, z: MAIN.z, r: 0 }, wet: 0.66, runs: 0.5, drops: 0.5, soak: 0.24, chips: 0.5,
  lines: [FLOOR + 2.1, FLOOR + 5.2, HIGH_SHELF + 4.6, HIGH_SHELF + 9.9], crust: 0.7,
};
const disc = (r: number, n = FACETS): Outline => Array.from({ length: n }, (_, i): [number, number] => { const [x, , z] = around(r, i * 360 / n, 0); return [x, z]; });

/** The floor of a stretch: a plate ring round an open grating, with the dark pipe going on down below it. */
function boreFloor(p: Part, y: number) {
  p.add('tankDark', ringBar(rect(1.22, R + 0.01, y - 0.05, y), 0, 360, { bevel: 0.006, step: 5 }), { slide: true, wear: 1 });
  p.add('stainless', ringBar(rect(1.17, 1.235, y - 0.05, y + 0.004), 0, 360, { bevel: 0.003, step: 4 }), { slide: true });
  for (let i = 0; i < 24; i++) p.add('stainless', hexBolt(0.0115).rotateX(-Math.PI / 2).translate(...pol(1.5, i * 15 + 4, y)), {});
  // Bars straight across, cut to the round.
  const f = new Faces(), r = 1.18;
  for (let x = -r + 0.03; x < r; x += 0.046) {
    const z = Math.sqrt(r * r - x * x), w = 0.0035;
    f.flat([x - w, y - 0.002, z], [x + w, y - 0.002, z], [x + w, y - 0.002, -z], [x - w, y - 0.002, -z], [[0, 0], [0, w], [z, w], [z, 0]], 1, 0.8);
    for (const s of [-1, 1]) { const q: V3[] = [[x + s * w, y - 0.034, z * s], [x + s * w, y - 0.034, -z * s], [x + s * w, y - 0.002, -z * s], [x + s * w, y - 0.002, z * s]]; f.flat(q[0]!, q[1]!, q[2]!, q[3]!, [[0, 0], [z, 0], [z, 0.03], [0, 0.03]], [0.35, 0.35, 0.8, 0.8]); }
  }
  for (let z = -r + 0.08; z < r; z += 0.11) { const x = Math.sqrt(r * r - z * z); f.flat([-x, y - 0.008, z + 0.004], [x, y - 0.008, z + 0.004], [x, y - 0.008, z - 0.004], [-x, y - 0.008, z - 0.004], [[0, 0], [x, 0], [x, 0.01], [0, 0.01]], 0.9, 0.5); }
  p.add('stainless', f.build(), { shadow: false });
  // Two seams where it lifts out, with a lifting eye in each half.
  for (const x of [-0.46, 0.46]) p.add('stainless', box(0.045, 0.036, Math.sqrt(r * r - x * x) * 2, 0.003).translate(x, y - 0.017, 0), { slide: true });
  p.add('black', turn([[1.3, 0], [0, 0]], 32).translate(0, y - 0.3, 0), { wet: 1, shade: 0.4 });
  p.add('tankDark', ringBar(rect(1.22, 1.24, y - 0.3, y - 0.05), 0, 360, { step: 8 }), { shade: 0.35 });
}

/** Service rungs, boxes and loose ends: things fixed to the wall that somebody uses. */
const box3 = (p: Part, title: string, deg: number, y: number, o: Parameters<typeof junction>[1] = {}) => p.mergeAt(junction(title, o), facing(R - 0.004, deg, y, 'in'));
function cable(p: Part, from: [number, number], to: [number, number], paint: 'amber' | 'rubber' | 'stainless', r = 0.011, sag = 0) {
  const n = 14;
  p.add(paint, lineOf(Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n; return pol(R - r - 0.008, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t)); }), r, 8), {});
}
/** The climb from the garden to the tank. */
export function lowerBore(b: LevelBuilder) {
  const roof = FILTERS.from, { angle, height } = SIDE_HATCH, gapsAt = [{ angle, facets: 4, y0: FLOOR - 0.02, y1: FLOOR + height }, { angle: TANK_DOOR.angle, facets: 4, y0: TANK_FLOOR - 0.3, y1: TANK_FLOOR + TANK_DOOR.height }];
  const x = MAIN.x - RISER_RUNGS - 0.02, half = Math.sqrt(1.99 ** 2 - (RISER_RUNGS + 0.02) ** 2), sill = disc(1.99, 72).filter(([px]) => px < x);
  collidersOnly(b, () => {
    blockMesh(b, 'floor', slabGeometry(disc(1.99), FLOOR - 0.004, 0.3));
    b.physics.addStaticTrimesh(facetTube(MAIN, R, FLOOR - 0.02, roof, FACETS, 'in', gapsAt));
    blockMesh(b, 'cover', slabGeometry(disc(1.95), roof + 0.1, 0.1));
    blockMesh(b, 'dish', slabGeometry([[x, MAIN.z + half], ...sill, [x, MAIN.z - half]], TANK_FLOOR, 0.3));
  });
  b.ladder([MAIN.x - RISER_RUNGS, FLOOR, MAIN.z], [MAIN.x - RISER_RUNGS, TANK_FLOOR, MAIN.z], Math.PI / 2);
  soaked(b, 'main-lining', LINING, () => {
    const p = new Part(), gaps: Gap[] = [{ from: angle - HALF, to: angle + HALF, y0: FLOOR - 0.1, y1: FLOOR + height }, { from: 180 - HALF, to: 180 + HALF, y0: TANK_FLOOR - 0.3, y1: TANK_FLOOR + TANK_DOOR.height }];
    const rings = [FLOOR + 3.2, FLOOR + 6.4];
    const wall = new Part();
    shell(wall, R, { side: 'in', courses: [FLOOR - 0.06, FLOOR + 1.6, rings[0]!, FLOOR + 4.8, rings[1]!, TANK_FLOOR + 0.6, roof], plates: 3, start: 48, paint: 'boreLining', weld: 'tank', gaps, close: [180], step: 2.5, seed: 21, coat: {} });
    for (const y of rings) { innerRing(p, y, { lamps: y === rings[0] ? [38, 128] : [62], glow: { color: PALE, strength: 2.2 } }); stains(p, y, y); }
    boreFloor(p, FLOOR);
    ties(p, 180, FLOOR, TANK_FLOOR);
    lines(p, 311, FLOOR + 0.02, roof - 0.02, rings);
    box3(p, 'LEVEL 3-C', 283, FLOOR + 1.55, { glands: 3 });
    cable(p, [283.5, FLOOR + 1.4], [303, FLOOR + 1.1], 'amber', 0.01, 0.12);
    box3(p, 'LAMPS', 75, FLOOR + 2.35, { w: 0.18, h: 0.22, glands: 2, paint: 'castDark' });
    cable(p, [74, FLOOR + 2.46], [40, FLOOR + 3.05], 'rubber', 0.008);
    // Where you step off: a tread plate on brackets, bright from boots.
    p.add('tankDark', cutPlate([...Array.from({ length: 15 }, (_, i): V2 => { const t = (180 - 52 + i * 104 / 14) * Math.PI / 180; return [Math.cos(t) * 1.985, -Math.sin(t) * 1.985]; })], 0.05, { c: 0.006, back: true }).rotateX(-Math.PI / 2).translate(0, TANK_FLOOR, 0), { slide: true, wear: 1 });
    p.add('amber', box(0.05, 0.008, 1.5, 0.003).translate(-RISER_RUNGS - 0.07, TANK_FLOOR + 0.002, 0), {});
    // Overhead: the foot of the filter stack, light in its slots.
    p.lens(ringBar(rect(0.05, 1.7, roof - 0.006, roof + 0.002), 0, 360, { step: 10, bevel: 0.001 }), 0xffa860, 0.55);
    grating(p, 0.35, 1.72, 0, 360, roof - 0.03, { pitch: 0.085, cross: 0.075, frame: 'stainless', paint: 'stainless', panel: 45, depth: 0.03 });
    p.add('stainless', ringBar(rect(0.0, 0.36, roof - 0.07, roof - 0.02), 0, 360, { step: 15 }), {});
    p.add('stainless', ringBar(rect(1.66, R, roof - 0.1, roof - 0.01), 0, 360, { bevel: 0.008 }), { slide: true });
    print(p, { kind: 'stencil', text: 'TANK 1 UP', size: 0.16, worn: 0.25, color: 0xcfd6c8 }, R, 232, FLOOR + 1.9, 'in');
    p.place(b, AXIS, 0, { shadow: false }); wall.place(b, AXIS); // the wall alone keeps the garden's light out
  });
  // Lamps outside the pipe can't light the climb: its wall shades them.
  b.lamp(around(1.35, 38, FLOOR + 3.05), PALE, 14, 9); b.lamp(around(1.2, 62, FLOOR + 6.2), PALE, 13, 10);
  for (const [deg, y] of [[150, FLOOR + 3.05], [222, FLOOR + 6.25], [20, FLOOR + 6.25]] as const) b.waterFlow({ kind: 'drip', from: around(1.62, deg, y), to: around(1.62, deg, FLOOR + 0.02), width: 0.035, period: 1.1 + deg % 5 * 0.21, phase: deg / 360 });
  b.data.sounds.push({ kind: 'drip', pos: around(1.2, 100, FLOOR) }, { kind: 'trickle', pos: around(1.6, 250, FLOOR + 4) });
}

/** From the top hatch to the Foundry. */
export function upperBore(b: LevelBuilder) {
  const { angle, floor, height } = TOP_HATCH, ladderAt = angle - 180;
  collidersOnly(b, () => {
    blockMesh(b, 'floor', slabGeometry(disc(1.99), floor - 0.004, 0.26));
    b.physics.addStaticTrimesh(facetTube(MAIN, R, floor - 0.02, LAST_TOP, FACETS, 'in', [{ angle, facets: 4, y0: floor - 0.02, y1: floor + height }]));
  });
  b.physics.addStaticTrimesh(slabGeometry(disc(1.9), LAST_TOP + 0.2, 0.2));
  const [x, y, z] = LAST_RUNGS;
  // You are in the dark before the top of this climb. The rungs are drawn on through the throat, as the Foundry has them.
  const deck = LAST_TOP - 0.35 + MOUTH_RISE, turn = outward(angle);
  b.data.ladders.push(makeLadder([x, y, z], [x, LAST_RUNGS_TOP, z], turn));
  ladderGeometry(deck - 0.46 - y, false, (mat, g) => b.geo(mat, g.rotateY(turn).translate(x, y, z)));
  const rings = [3.4, 6.4, 9.4, 12.2].map((h) => floor + h), mouth = LAST_TOP - 0.35;
  soaked(b, 'main-lining', LINING, () => {
    const p = new Part(), gaps: Gap[] = [{ from: angle - HALF, to: angle + HALF, y0: floor - 0.1, y1: floor + height }];
    shell(p, R, { side: 'in', courses: [floor - 0.06, floor + 1.7, rings[0]!, floor + 4.9, rings[1]!, floor + 7.9, rings[2]!, floor + 10.8, rings[3]!, mouth], plates: 3, start: 71, paint: 'boreLining', weld: 'tank', gaps, close: [ladderAt], step: 2.5, seed: 33 });
    rings.forEach((h, i) => { innerRing(p, h, { lamps: i === 0 ? [ladderAt + 62, ladderAt - 62] : i < 3 ? [ladderAt + 50, ladderAt - 50, ladderAt + 130, ladderAt - 130] : [], glow: { strength: 1.9 - i * 0.2 } }); stains(p, h, h, 11); });
    boreFloor(p, floor);
    ties(p, ladderAt, floor, mouth, LAST_REACH);
    lines(p, 311, floor + 0.02, mouth - 0.02, rings);
    box3(p, 'QUENCH FEED', 338, floor + 1.7, { glands: 3, top: 1 });
    cable(p, [336, floor + 1.52], [317, floor + 1.2], 'amber', 0.01, 0.14); cable(p, [339, floor + 1.88], [339, floor + 3.2], 'stainless', 0.013);
    box3(p, 'LEVEL TX', 92, floor + 1.9, { w: 0.2, h: 0.25, glands: 2, paint: 'castDark' });
    cable(p, [92, floor + 1.75], [ladderAt + 62, floor + 3.25], 'rubber', 0.009, 0.25);
    box3(p, 'PIG DETECT', 268, floor + 5.1, { glands: 2, top: 1 }); cable(p, [270, floor + 4.92], [303, floor + 4.6], 'amber', 0.01, 0.16);
    print(p, { kind: 'stencil', text: 'FOUNDRY', size: 0.34, worn: 0.3, color: 0xcfd6c8 }, R, ladderAt + 84, floor + 2.3, 'in');
    print(p, { kind: 'flow', text: 'QUENCH FEED UP', w: 1.1, h: 0.13 }, R, ladderAt + 84, floor + 1.9, 'in');
    for (const [deg, h] of [[ladderAt - 78, 4.2], [ladderAt + 96, 7.4]] as const) p.mergeAt(new Part().decal({ kind: 'plate', title: 'SECTION 3-D', lines: ['LINED 2144', 'INSPECT YEARLY'], w: 0.24, h: 0.14 }, 0, 0, 0.004), facing(R, deg, floor + h, 'in'));

    // The mouth: the pipe steps in to the quench channel's throat. Over it stands the channel itself (riser-view.ts).
    boreMouth(p, mouth);
    p.place(b, AXIS, 0, { shadow: false });
  });
  b.lamp(around(1.3, ladderAt + 62, floor + 3.05), 0xffd9ae, 7, 6); b.lamp(around(1.2, ladderAt - 130, floor + 8.9), QUENCH_WHITE, 4, 6);
  b.lamp(around(0.65, ladderAt + 90, deck - 3.1), QUENCH_WHITE, 17, 7); // as the Foundry's stands in its end of the pipe
  channelOverhead(b, AXIS, deck, ladderAt);
  for (const [deg, k] of [[ladderAt - 70, 1], [ladderAt + 70, 0], [ladderAt + 170, 2], [ladderAt - 150, 3], [ladderAt + 110, 1]] as const) b.waterFlow({ kind: 'drip', from: around(1.62, deg, rings[k]! - 0.16), to: around(1.62, deg, floor + 0.02), width: 0.035, period: 1.2 + Math.abs(deg) % 5 * 0.23, phase: Math.abs(deg) / 360 });
  b.data.sounds.push({ kind: 'trickle', pos: around(1.6, angle + 90, floor + 2) }, { kind: 'drip', pos: around(1, angle, floor) });
}


// Inside the main: the wet lining, its bolted joint rings, the instrument lines, the floors you step on to, and the small
// light a long way up. Two stretches wear it: the climb into the tank, and the last climb to the Foundry.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import type { RingWetOptions } from '../../render/materials/ring-wet';
import { blockMesh, slabGeometry, type Outline } from '../shared/blockout';
import { tube as facetTube } from '../shared/blockout-round';
import { AMBER, bulkhead, type Glow } from './kit/fixtures';
import { collidersOnly, pick } from './kit/paint';
import { hexBolt } from './kit/panels';
import { box, Faces, plate as cutPlate, turn, type V2, type V3 } from './kit/shape';
import { MAIN } from './heart-layout';
import { AXIS, junction, risers } from './main-pipe';
import { boltCircle, clear, facing, grating, lineOf, Part, pol, print, rect, ringBar, shell, soaked, type Gap } from './round-kit';
import {
  around, FACET, FACETS, FILTERS, HIGH_SHELF, LAST_RUNGS, LAST_RUNGS_TOP, LAST_TOP, outward, RISER_RUNGS, SIDE_HATCH, SKIN, TANK_DOOR, TANK_FLOOR, TOP_HATCH,
} from './riser-layout';

const PALE = 0xd6efe6, FORGE = 0xff9250;
const R = SKIN.inner, HALF = FACET * 2;
const FLOOR = SIDE_HATCH.floor;
/** Drained minutes ago: film and rivulets everywhere, lime where it stood. */
const LINING: RingWetOptions = {
  round: { x: MAIN.x, z: MAIN.z, r: 0 }, wet: 0.66, runs: 0.95, drops: 0.85, soak: 0.24, chips: 0.5,
  lines: [FLOOR + 2.1, FLOOR + 5.2, HIGH_SHELF + 4.6, HIGH_SHELF + 9.9], crust: 0.95,
};
const disc = (r: number, n = FACETS): Outline => Array.from({ length: n }, (_, i): [number, number] => { const [x, , z] = around(r, i * 360 / n, 0); return [x, z]; });

/** A joint seen from inside: a bright machined ring standing off the lining, bolted through from below. */
function innerRing(p: Part, y: number, o: { glow?: Glow; lamps?: number[]; gaps?: Gap[] } = {}) {
  const inner = 1.6, h = 0.1;
  for (const [a, c] of clear(y, o.gaps)) {
    p.add('stainless', ringBar([[inner, y - h], [R + 0.02, y - h], [R + 0.02, y + h * 0.7], [inner + 0.035, y + h * 0.7], [inner, y + h * 0.35]], a, c, { bevel: 0.009, step: 2.5 }), { slide: true, shade: pick(0.94, 1.06, y) });
    p.add('rubber', ringBar(rect(inner + 0.05, R, y - h - 0.012, y - h), a, c, { bevel: 0.003, step: 3 }), {});
    p.add('stainless', ringBar(rect(inner + 0.07, R + 0.01, y - h - 0.04, y - h - 0.012), a, c, { bevel: 0.005, step: 2.5 }), { slide: true, shade: 0.86 });
  }
  boltCircle(p, inner + 0.13, y - h - 0.04, 28, 0.0215, false, { gaps: o.gaps });
  for (const deg of o.lamps ?? []) {
    const cage = bulkhead({ color: AMBER, strength: 2.1, housing: 'castDark', wash: [0.55, 0.16], ...o.glow }, 0.085);
    p.mergeAt(cage, facing(inner + 0.004, deg, y - 0.015, 'in'));
  }
}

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

/** Arms that tie a ladder to the wall behind it. `deg` is where it stands, its back to the wall. */
function ties(p: Part, deg: number, y0: number, y1: number) {
  for (let y = y0 + 0.7; y < y1 - 0.2; y += 1.66) for (const s of [-1, 1]) {
    const back = Math.sqrt(R * R - 0.52 * 0.52) - RISER_RUNGS, q = new Part();
    q.add('stainless', box(0.05, 0.05, back, 0.005).translate(0, 0, back / 2), { slide: true });
    q.add('stainless', cutPlate([[0, -0.03], [back * 0.8, -0.03], [back * 0.8, -0.05], [0.02, -0.2], [0, -0.2]], 0.01, { back: true, c: 0.002 }).rotateY(-Math.PI / 2).rotateY(Math.PI).translate(s * 0.005, 0, back), {});
    q.add('stainless', box(0.13, 0.34, 0.018, 0.005).translate(0, -0.06, back - 0.02), { slide: true });
    for (const h of [0.07, -0.19]) q.add('stainless', hexBolt(0.0125).rotateY(Math.PI).translate(0, h, back - 0.029), {});
    q.add('stainless', box(0.09, 0.1, 0.05, 0.006).translate(0, 0, 0.03), {});
    const m = facing(RISER_RUNGS, deg, y).multiply(new THREE.Matrix4().makeTranslation(s * 0.52, 0, 0));
    p.mergeAt(q, m);
  }
}

/** Instrument lines on the wall: a blue air line, a red fire-water line, signal cable in yellow and black. */
function lines(p: Part, deg: number, y0: number, y1: number, rings: number[]) {
  const pipes = [{ r: 0.034, paint: 'pvcBlue' as const }, { r: 0.034, paint: 'red' as const }, { r: 0.011, paint: 'amber' as const }, { r: 0.014, paint: 'rubber' as const }];
  risers(p, R, deg, y0, y1, pipes, { side: 'in', every: 0.92, phase: 0.36 });
  for (const y of rings) p.mergeAt(new Part().add('rubber', box(0.27, 0.36, 0.11, 0.012).translate(0, -0.02, 0.05), {}).add('stainless', box(0.31, 0.026, 0.12, 0.004).translate(0, 0.17, 0.05), {}).add('stainless', box(0.31, 0.026, 0.12, 0.004).translate(0, -0.21, 0.05), {}), facing(R, deg, y, 'in'));
}
/** Service rungs, boxes and loose ends: things fixed to the wall that somebody uses. */
const box3 = (p: Part, title: string, deg: number, y: number, o: Parameters<typeof junction>[1] = {}) => p.mergeAt(junction(title, o), facing(R - 0.004, deg, y, 'in'));
function cable(p: Part, from: [number, number], to: [number, number], paint: 'amber' | 'rubber' | 'stainless', r = 0.011, sag = 0) {
  const n = 14;
  p.add(paint, lineOf(Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n; return pol(R - r - 0.008, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t)); }), r, 8), {});
}
const stains = (p: Part, y: number, seed: number, n = 9) => {
  for (let i = 0; i < n; i++) {
    const h = pick(0.4, 1.5, seed, i), kind = i % 3 === 1 ? 'rust' as const : 'leak' as const;
    print(p, { kind, w: pick(0.14, 0.34, seed, i, 1), h, seed: i, strength: pick(0.4, 0.85, seed, i, 2) }, R, i * 360 / n + pick(-12, 12, seed, i, 3), y - 0.13 - h / 2, 'in');
  }
};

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
    shell(p, R, { side: 'in', courses: [FLOOR - 0.06, FLOOR + 1.6, rings[0]!, FLOOR + 4.8, rings[1]!, TANK_FLOOR + 0.6, roof], plates: 3, start: 48, paint: 'boreLining', weld: 'tank', gaps, close: [180], step: 2.5, seed: 21, coat: {} });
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
    p.lens(ringBar(rect(0.05, 1.7, roof - 0.012, roof - 0.006), 0, 360, { step: 10, bevel: 0.001 }), 0xffa860, 0.55);
    grating(p, 0.35, 1.72, 0, 360, roof - 0.03, { pitch: 0.085, cross: 0.075, frame: 'stainless', paint: 'stainless', panel: 45, depth: 0.03 });
    p.add('stainless', ringBar(rect(0.0, 0.36, roof - 0.07, roof - 0.02), 0, 360, { step: 15 }), {});
    p.add('stainless', ringBar(rect(1.66, R, roof - 0.1, roof - 0.01), 0, 360, { bevel: 0.008 }), { slide: true });
    print(p, { kind: 'stencil', text: 'TANK 1 UP', size: 0.16, worn: 0.25, color: 0xcfd6c8 }, R, 232, FLOOR + 1.9, 'in');
    p.place(b, AXIS);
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
  b.ladder([x, y, z], [x, LAST_RUNGS_TOP, z], outward(angle));
  const rings = [3.4, 6.4, 9.4, 12.2].map((h) => floor + h), mouth = LAST_TOP - 0.35;
  soaked(b, 'main-lining', LINING, () => {
    const p = new Part(), gaps: Gap[] = [{ from: angle - HALF, to: angle + HALF, y0: floor - 0.1, y1: floor + height }];
    shell(p, R, { side: 'in', courses: [floor - 0.06, floor + 1.7, rings[0]!, floor + 4.9, rings[1]!, floor + 7.9, rings[2]!, floor + 10.8, rings[3]!, mouth], plates: 3, start: 71, paint: 'boreLining', weld: 'tank', gaps, close: [ladderAt], step: 2.5, seed: 33 });
    rings.forEach((h, i) => { innerRing(p, h, { lamps: i === 0 ? [ladderAt + 62, ladderAt - 62] : i < 3 ? [ladderAt + 50, ladderAt - 50, ladderAt + 130, ladderAt - 130] : [], glow: { strength: 1.9 - i * 0.2 } }); stains(p, h, h, 11); });
    boreFloor(p, floor);
    ties(p, ladderAt, floor, LAST_RUNGS_TOP);
    lines(p, 311, floor + 0.02, mouth - 0.02, rings);
    box3(p, 'QUENCH FEED', 338, floor + 1.7, { glands: 3, top: 1 });
    cable(p, [336, floor + 1.52], [317, floor + 1.2], 'amber', 0.01, 0.14); cable(p, [339, floor + 1.88], [339, floor + 3.2], 'stainless', 0.013);
    box3(p, 'LEVEL TX', 92, floor + 1.9, { w: 0.2, h: 0.25, glands: 2, paint: 'castDark' });
    cable(p, [92, floor + 1.75], [ladderAt + 62, floor + 3.25], 'rubber', 0.009, 0.25);
    box3(p, 'PIG DETECT', 268, floor + 5.1, { glands: 2, top: 1 }); cable(p, [270, floor + 4.92], [303, floor + 4.6], 'amber', 0.01, 0.16);
    print(p, { kind: 'stencil', text: 'FOUNDRY', size: 0.34, worn: 0.3, color: 0xcfd6c8 }, R, ladderAt + 84, floor + 2.3, 'in');
    print(p, { kind: 'flow', text: 'QUENCH FEED UP', w: 1.1, h: 0.13, color: 0xcfd6c8 }, R, ladderAt + 84, floor + 1.9, 'in');
    for (const [deg, h] of [[ladderAt - 78, 4.2], [ladderAt + 96, 7.4]] as const) p.mergeAt(new Part().decal({ kind: 'plate', title: 'SECTION 3-D', lines: ['LINED 2144', 'INSPECT YEARLY'], w: 0.24, h: 0.14 }, 0, 0, 0.004), facing(R, deg, floor + h, 'in'));

    // The mouth: the pipe steps in to the quench channel's throat, and the Foundry's fires are on the other side.
    p.add('stainless', ringBar([[1.5, mouth], [R + 0.02, mouth], [R + 0.02, mouth + 0.16], [1.5, mouth + 0.16]], 0, 360, { bevel: 0.012 }), { slide: true });
    boltCircle(p, 1.64, mouth, 32, 0.02, false);
    p.add('castDark', ringBar([[1.34, mouth + 0.12], [1.56, mouth + 0.12], [1.56, mouth + 0.42], [1.34, mouth + 0.42]], 0, 360, { bevel: 0.015 }), { slide: true });
    p.add('steelDark', ringBar([[1.2, mouth + 0.38], [1.42, mouth + 0.38], [1.42, mouth + 1.15], [1.2, mouth + 1.15]], 0, 360, { bevel: 0.015 }), { slide: true });
    for (const h of [0.6, 0.85]) p.add('steelDark', ringBar(rect(1.14, 1.22, mouth + h - 0.03, mouth + h + 0.03), 0, 360, { bevel: 0.01 }), {});
    // The first bars of the channel's grate, black against it.
    for (const x1 of [-0.62, 0.62]) p.add('steelDark', box(0.07, 0.1, 2.3, 0.01).rotateY(0.5).translate(Math.cos(0.5) * x1, mouth + 1.05, -Math.sin(0.5) * x1), {});
    const glow = [[0, 3.6], [0.28, 3.1], [0.6, 1.9], [0.95, 1.05], [1.3, 0.6]] as const;
    for (let i = 1; i < glow.length; i++) p.lens(ringBar(rect(glow[i - 1]![0], glow[i]![0], mouth + 1.12 + i * 0.002, mouth + 1.2), 0, 360, { step: 10, bevel: 0 }), i < 3 ? 0xffc890 : FORGE, (glow[i - 1]![1] + glow[i]![1]) / 2);
    p.place(b, AXIS);
  });
  b.lamp(around(1.3, ladderAt + 62, floor + 3.05), AMBER, 11, 8); b.lamp(around(1.2, ladderAt - 130, floor + 8.9), AMBER, 9, 8);
  b.lamp(around(0.2, angle, mouth - 0.6), FORGE, 60, 15);
  for (const [deg, k] of [[ladderAt - 70, 1], [ladderAt + 70, 0], [ladderAt + 170, 2], [ladderAt - 150, 3], [ladderAt + 110, 1]] as const) b.waterFlow({ kind: 'drip', from: around(1.62, deg, rings[k]! - 0.16), to: around(1.62, deg, floor + 0.02), width: 0.035, period: 1.2 + Math.abs(deg) % 5 * 0.23, phase: Math.abs(deg) / 360 });
  b.data.sounds.push({ kind: 'trickle', pos: around(1.6, angle + 90, floor + 2) }, { kind: 'drip', pos: around(1, angle, floor) });
}


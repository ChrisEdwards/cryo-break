// What stands behind Cold Storage's mesh guard: the bank itself. Rows of racks twelve metres high run thirty-five metres
// back, four metres apart, into frost and dark, and a stacker crane has stopped between two of them. Nobody can go in.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { hash, Part, pick } from '../kit/paint';
import { rime } from '../kit/ice';
import { box, Faces, plate, tube, turn, type G, type V2 } from '../kit/shape';
import { rounded } from '../kit/molding';
import { paintIndex } from '../../render/materials/ring-paints';
import { AISLE_LAMPS, CANYON_END, canyonFade, coldLots, NORTH } from './cold-light';

const FLOOR = -3, LEVELS = 8, RISE = 1.5, BAY = 1.3, DEEP = 1.05, START = -95.1, BAYS = 27, TOP = FLOOR + LEVELS * RISE;
/** Each bank of racks: the middle of its shelves, and which way their fronts look. Two stand back to back under each frame. */
const BANKS: { x: number; out: 1 | -1 }[] = [{ x: 22.65, out: 1 }, ...[27.5, 34, 40.5].flatMap((x) => [{ x: x - 0.64, out: -1 as const }, { x: x + 0.64, out: 1 as const }]), { x: 46.5, out: -1 }];
/** Bays nearest the guard, built as you would see them from a metre away. */
const CLOSE = 2;
const AMBER = 0xff9a3c, COOL = 0xcfe2ff;
/** The aisle the stacker stopped in, and how far down. */
const STACKER = { x: 37.25, z: -101.4 };

export function buildCanyon(b: LevelBuilder) {
  hull(b); racks(b); stacker(b); aisleLamps(b);
  const cases = freight(); b.live(cases, [34, 3, NORTH + 0.4]);
  haze(b);
}
/** Is anything on this shelf? */
const stocked = (bank: number, bay: number, level: number) => hash(bank, bay, level, 5) > 0.13;
/** The end of the aisles falls away into the dark long before you reach it. */
const fade = (z: number) => 0.04 + 0.2 * canyonFade(z);

/** Floor, sides, far end and roof: plain dark sheet that takes the light lower with every metre. */
function hull(b: LevelBuilder) {
  const f = new Faces(), x0 = 21.9, x1 = 47.6, y1 = 11.9, n = 8, L = NORTH - 0.24 - CANYON_END, zAt = (k: number) => NORTH - 0.24 - L * k / n;
  for (let k = 0; k < n; k++) {
    const a = zAt(k), c = zAt(k + 1), s0 = fade(a) * 0.8, s1 = fade(c) * 0.8, sh: [number, number, number, number] = [s0, s0, s1, s1];
    f.flat([x0, FLOOR, a], [x1, FLOOR, a], [x1, FLOOR, c], [x0, FLOOR, c], [[x0, a], [x1, a], [x1, c], [x0, c]], sh);
    f.flat([x1, y1, a], [x0, y1, a], [x0, y1, c], [x1, y1, c], [[x1, a], [x0, a], [x0, c], [x1, c]], sh);
    f.flat([x0, FLOOR, a], [x0, FLOOR, c], [x0, y1, c], [x0, y1, a], [[a, FLOOR], [c, FLOOR], [c, y1], [a, y1]], [s0, s1, s1, s0]);
    f.flat([x1, FLOOR, c], [x1, FLOOR, a], [x1, y1, a], [x1, y1, c], [[c, FLOOR], [a, FLOOR], [a, y1], [c, y1]], [s1, s0, s0, s1]);
  }
  f.flat([x0, FLOOR, CANYON_END], [x1, FLOOR, CANYON_END], [x1, y1, CANYON_END], [x0, y1, CANYON_END], [[x0, FLOOR], [x1, FLOOR], [x1, y1], [x0, y1]], 0.1);
  // The room's own side: the cut corner's back, and the slab's edge under the guard.
  f.flat([25.2, FLOOR, NORTH - 0.2], [x0, FLOOR, NORTH - 0.2], [x0, y1, NORTH - 0.2], [25.2, y1, NORTH - 0.2], [[25, FLOOR], [x0, FLOOR], [x0, y1], [25, y1]], 0.4);
  f.flat([x1, FLOOR, NORTH - 0.2], [25, FLOOR, NORTH - 0.2], [25, 0.05, NORTH - 0.2], [x1, 0.05, NORTH - 0.2], [[x1, FLOOR], [25, FLOOR], [25, 0], [x1, 0]], 0.5);
  const p = new Part(); p.add('ink', f.build(), {});
  // Rails for the stacker down every aisle, floor and roof.
  for (const x of [24.95, 30.75, 37.25, 43.7]) for (const y of [FLOOR + 0.07, 11.5]) p.add('steelDark', box(0.14, 0.14, L, 0.01).translate(x, y, NORTH - 0.24 - L / 2), { shade: 0.7 });
  p.place(b, [0, 0, 0]);
}

/** Uprights, beams and cross-bracing. The first bays are whole; past them each piece is only what reads. */
function racks(b: LevelBuilder) {
  const p = new Part(), groups = [[0, 2], [2, 7], [7, 14], [14, 27]] as const;
  BANKS.forEach(({ x, out }, i) => {
    const front = x + out * DEEP / 2, back = x - out * DEEP / 2;
    for (const [from, to] of groups) {
      const z = START - BAY * (from + to) / 2, L = BAY * (to - from), near = from === 0, shade = fade(z), frost = 0.05 + 0.25 * (1 - canyonFade(z));
      for (let k = 0; k <= LEVELS; k++) {
        const y = FLOOR + k * RISE;
        p.add('steelDark', box(0.05, 0.11, L, near ? 0.008 : 0, { open: ['+z', '-z'] }).translate(front, y, z), { shade, frost });
        if (from < 7) p.add('steelDark', box(0.05, 0.11, L, 0, { open: ['+z', '-z'] }).translate(back, y, z), { shade: shade * 0.7, frost });
        // Wire decks: what a case stands on, and the only thing on an empty shelf.
        if (k < LEVELS) p.add('steelDark', box(DEEP - 0.06, 0.02, L, 0, { open: ['+z', '-z', '+x', '-x'] }).translate(x, y + 0.045, z), { shade: shade * 0.8, frost });
      }
      for (let j = from; j < to + (to === BAYS ? 1 : 0); j++) {
        const at = START - BAY * j, s = fade(at);
        for (const e of [front, back]) p.add('steelDark', box(0.09, TOP - FLOOR + 0.5, 0.07, near ? 0.01 : 0, near ? {} : { open: ['-z', '+y', '-y'] }).translate(e, (TOP + FLOOR) / 2 + 0.25, at), { shade: s, frost });
      }
    }
    // The end you see from the ice: a braced frame, a board with its bank's lamp, and rime on each beam.
    const z = START + 0.06;
    for (let k = 0; k < LEVELS; k++) {
      const y = FLOOR + k * RISE, s = k % 2 ? 1 : -1;
      p.add('steelDark', box(DEEP, 0.09, 0.05, 0.008).translate(x, y, z), { frost: 0.05 });
      p.add('steelDark', tube([[x - s * DEEP / 2, y + 0.06, z], [x + s * DEEP / 2, y + RISE - 0.06, z]], 0.02, 6), {});
      if (y > -0.5) rime(p, [x - DEEP / 2, y + 0.05, z], [x + DEEP / 2, y + 0.05, z], { r: 0.04, seed: i * 5 + k, cover: 0.8, step: 0.14, needles: 6 });
    }
    p.add('plum', plate(rounded([[-0.3, -0.42], [0.3, -0.42], [0.3, 0.42], [-0.3, 0.42]], 0.05, 3), 0.04, { c: 0.008 }).translate(x, 3.1, z + 0.08), {});
    p.add('pearl', plate(rounded([[-0.24, -0.05], [0.24, -0.05], [0.24, 0.34], [-0.24, 0.34]], 0.03, 3), 0.012, { c: 0.004 }).translate(x, 3.1, z + 0.094), {});
    p.lens(turn([[0.035, 0], [0.032, 0.02], [0, 0.03]], 12).rotateX(Math.PI / 2).translate(x, 2.85, z + 0.085), AMBER, 3);
    // Cases in the first bays, built whole.
    for (let j = 0; j < CLOSE; j++) for (let k = 0; k < LEVELS; k++) if (stocked(i, j, k)) p.merge(closeCase(hash(i, j, k), 0.24 - 0.05 * j), x, FLOOR + k * RISE + 0.06, START - BAY * (j + 0.5), out * Math.PI / 2);
    // A few cases still answer: amber pinpoints deep in the dark.
    for (let j = CLOSE; j < BAYS; j++) for (let k = 0; k < LEVELS; k++) if (hash(i, j, k, 9) < 0.055 && stocked(i, j, k)) p.lens(box(0.02, 0.05, 0.11, 0).translate(front + out * 0.03, FLOOR + k * RISE + 0.3, START - BAY * (j + 0.5)), AMBER, 3.2 * (0.35 + 0.65 * canyonFade(START - BAY * j)));
  });
  p.place(b, [0, 0, 0]);
}

const W = 1.02, H = 1.04, D = 0.98;
/** An insulated drawer of the bank: rounded shell, gasket, two dogs, a label, frost on its lid. Front on +z. */
export function closeCase(seed: number, dim = 1): Part {
  const p = new Part(), tone = dim * pick(0.94, 1.04, seed), front = (w: number, h: number, r: number): V2[] => rounded([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], r, 4);
  p.add(seed < 0.5 ? 'pearl' : 'pearlCool', box(W, H, D - 0.08, 0.05).translate(0, H / 2, -0.05), { shade: tone, frost: 0.22 });
  p.add('rubberGrey', plate(front(W - 0.05, H - 0.05, 0.08), 0.03, { c: 0.006 }).translate(0, 0.025, D / 2 - 0.07), {});
  p.add('pearl', plate(front(W - 0.1, H - 0.1, 0.07), 0.07, { c: 0.018 }).translate(0, 0.05, D / 2), { shade: tone, frost: 0.14 });
  p.add('ink', plate(rounded([[-0.3, 0], [0.3, 0], [0.3, 0.2], [-0.3, 0.2]], 0.03, 3), 0.01, { c: 0.003 }).translate(0, 0.62, D / 2 + 0.006), {});
  p.add('stainless', tube([[-0.22, 0.4, D / 2], [-0.22, 0.4, D / 2 + 0.06], [0.22, 0.4, D / 2 + 0.06], [0.22, 0.4, D / 2]], 0.014, 8), {});
  for (const x of [-1, 1]) p.add('stainless', box(0.05, 0.13, 0.05, 0.01).translate(x * (W / 2 - 0.09), 0.52, D / 2 + 0.02), {});
  p.lens(box(0.05, 0.03, 0.01, 0.002).translate(0.33, 0.3, D / 2 + 0.004), hash(seed, 2) < 0.3 ? AMBER : COOL, 1.4);
  return p;
}
/** The same case from ten metres: its shell and its front, shaded where the gasket and the label are. */
function farCase(): G {
  const f = new Faces(), w = W / 2, d = D / 2;
  const face = (x0: number, x1: number, y0: number, y1: number, z: number, s: number) => f.flat([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], s);
  face(-w, w, 0, H, d - 0.05, 0.42); face(-w + 0.06, w - 0.06, 0.07, H - 0.06, d, 1); face(-0.3, 0.3, 0.62, 0.82, d + 0.004, 0.24); face(-0.24, 0.24, 0.37, 0.42, d + 0.004, 0.5);
  f.flat([-w, H, d - 0.05], [w, H, d - 0.05], [w, H, -d], [-w, H, -d], [[-w, 0], [w, 0], [w, D], [-w, D]], 1.1);
  for (const s of [-1, 1]) f.flat(s > 0 ? [w, 0, d - 0.05] : [-w, 0, -d], s > 0 ? [w, 0, -d] : [-w, 0, d - 0.05], s > 0 ? [w, H, -d] : [-w, H, d - 0.05], s > 0 ? [w, H, d - 0.05] : [-w, H, -d], [[0, 0], [D, 0], [D, H], [0, H]], 0.62);
  const g = f.build(), c = g.getAttribute('color').array as Uint8Array; for (let i = 0; i < c.length; i += 4) c[i] = paintIndex.pearl;
  return g;
}
function freight(): THREE.InstancedMesh {
  const at: THREE.Matrix4[] = [], lots: number[] = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  BANKS.forEach(({ x, out }, i) => { for (let j = CLOSE; j < BAYS; j++) for (let k = 0; k < LEVELS; k++) if (stocked(i, j, k)) {
    const z = START - BAY * (j + 0.5), h = hash(i, j, k, 3);
    at.push(new THREE.Matrix4().compose(new THREE.Vector3(x + out * pick(-0.03, 0.03, i, j, k), FLOOR + k * RISE + 0.06, z), q.setFromAxisAngle(up, out * Math.PI / 2 + pick(-0.02, 0.02, h)), one));
    lots.push(fade(z) * pick(0.8, 1.06, h), 1, 0.12 + 0.34 * (1 - canyonFade(z)) + 0.2 * hash(h, 1), h);
  } });
  const g = farCase(), mesh = new THREE.InstancedMesh(g, coldLots(), at.length);
  g.setAttribute('ringLot', new THREE.InstancedBufferAttribute(new Float32Array(lots), 4));
  at.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.computeBoundingSphere(); mesh.computeBoundingBox();
  mesh.name = 'Rack canyon cases'; mesh.receiveShadow = true; mesh.castShadow = false; mesh.userData.shadowSet = true;
  return mesh;
}

/** Two masts, a carriage with a case on its forks, a cab nobody is in, and one lamp that still turns over. */
function stacker(b: LevelBuilder) {
  const p = new Part(), h = 14.2;
  p.add('plum', box(1.5, 0.5, 3.6, 0.06).translate(0, 0.42, 0), { frost: 0.2 });
  for (const z of [-1, 1]) {
    p.add('pearl', box(0.34, h, 0.42, 0.03).translate(0, h / 2 + 0.3, z), { frost: 0.12 });
    p.add('steelDark', box(0.1, h, 0.03, 0.004).translate(0.12, h / 2 + 0.3, z * 0.78), {});
    for (const y of [2.6, 5.2, 7.8, 10.4]) p.add('pearlWarm', box(0.42, 0.24, 0.5, 0.02).translate(0, y, z), {});
    for (const x of [-1, 1]) p.add('steelDark', turn([[0, 0], [0.22, 0], [0.24, 0.03], [0.24, 0.11], [0, 0.11]], 20).rotateZ(Math.PI / 2).translate(x * 0.2, 0.22, z * 1.4), {});
  }
  p.add('pearl', box(0.4, 0.4, 2.7, 0.04).translate(0, h + 0.3, 0), {});
  // The carriage stopped a little above the deck you stand on.
  p.add('pearl', box(1.3, 0.2, 1.6, 0.03).translate(0, 5.0, 0), { frost: 0.2 }); p.add('pearlCool', box(1.2, 0.12, 0.12, 0.01).translate(0, 7.0, 0.72), {});
  for (const x of [-1, 1]) p.add('pearlCool', box(0.1, 2.0, 0.1, 0.01).translate(x * 0.56, 6.05, 0.72), {});
  p.merge(closeCase(0.31), 0, 5.12, 0, 0);
  p.add('pearl', box(0.9, 1.7, 0.9, 0.08).translate(0, 5.9, 1.75), { frost: 0.25 }); p.add('ink', plate(rounded([[-0.34, 0], [0.34, 0], [0.34, 0.8], [-0.34, 0.8]], 0.08, 4), 0.02, { c: 0.005 }).translate(0, 5.85, 2.21), {});
  p.lens(turn([[0.07, 0], [0.07, 0.07], [0.04, 0.11], [0, 0.12]], 14).translate(0.3, 6.76, 2.0), AMBER, 5);
  p.wash(AMBER, 0.4, 1.5, 1.5, 0, 6.1, 2.23);
  rime(p, [-0.45, 6.76, 2.18], [0.45, 6.76, 2.18], { r: 0.05, seed: 3, cover: 1 }); rime(p, [-0.6, 5.12, 0.8], [0.6, 5.12, 0.8], { r: 0.05, seed: 5, cover: 1 });
  p.place(b, [STACKER.x, FLOOR, STACKER.z]);
}

/** One hooded tube over each aisle at every pool of light the bounce volume holds (cold-light.ts). */
function aisleLamps(b: LevelBuilder) {
  const p = new Part();
  for (const x of [24.95, 30.75, 37.25, 43.7]) AISLE_LAMPS.forEach((z, i) => {
    p.add('pearl', box(1.5, 0.1, 0.34, 0.02).translate(x, 10.7, z), { shade: 0.62 ** i }); p.lens(box(1.3, 0.03, 0.2, 0.004).translate(x, 10.64, z), COOL, 3.4 * 0.6 ** i);
    for (const s of [-1, 1]) p.add('steelDark', box(0.03, 1.2, 0.03, 0).translate(x + s * 0.6, 11.3, z), {});
  });
  p.place(b, [0, 0, 0]);
}

const HAZE = 'canyon-haze';
/** Cold air hanging in the aisles: three soft sheets, each paler than the dark behind it, thickest at the foot. */
function haze(b: LevelBuilder) {
  b.derive(HAZE, 'steel', () => {
    const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x1b2a42, fog: false }); m.name = HAZE;
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHaze;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHaze = (modelMatrix * vec4(position, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHaze;')
        .replace('#include <color_fragment>', `float drift = 0.5 + 0.25 * sin(vHaze.x * 0.9 + vHaze.z) + 0.25 * sin(vHaze.x * 0.37 - vHaze.y * 0.5 + vHaze.z * 0.3);
          diffuseColor.a = (0.05 + 0.14 * smoothstep(8.0, -3.0, vHaze.y)) * (0.6 + 0.8 * drift) * smoothstep(12.0, 9.0, vHaze.y);`);
    };
    m.customProgramCacheKey = () => HAZE;
    return m;
  });
  for (const z of [-103, -110.5, -119]) b.geo(HAZE, new THREE.PlaneGeometry(25.6, 14.9).translate(34.75, 4.45, z), { nativeUV: true, castShadow: false, batch: 'canyon-haze' });
}

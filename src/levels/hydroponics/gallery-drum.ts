// The garden's outer skin, from below. It stands on a low sage plinth and swells out over your head: quilted foil in
// cells between the lane's own frames, so a light sliding along it shows the curve. Two stretches are left flat for the
// screens (gallery-screens.ts).
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { ALCOVES, DRUM, FRAMES } from './gallery-lane';
import { GALLERY_FLOOR, GALLERY_ROOF } from './gallery-layout';
import { fringe, rime } from '../kit/ice';
import { hash, pick, Part, type Paint } from '../kit/paint';
import { panel, screw, stud } from '../kit/panels';
import { plate, type V2 } from '../kit/shape';
import { bentPanel, drumWall, onSurface, quilt, slice, strip, sweep, upright } from '../kit/surface';
import { WALL_FACE } from '../kit/run';

const PLINTH = 0.96, HEIGHT = GALLERY_ROOF + 0.16 - GALLERY_FLOOR - PLINTH, REACH = 0.98, ROLL = 1.22;
const smooth = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
/** How far the foil's back stands out from the blockout's face, `up` metres above the plinth. Flat at the two doors. */
export const belly = (up: number, along: number) => 0.03 + REACH * (1 - Math.cos(Math.min(1, up / HEIGHT) * ROLL)) / (1 - Math.cos(ROLL)) * smooth(Math.min(along, DRUM.length - along) / 4.5);
const FOIL = drumWall(DRUM.line, GALLERY_FLOOR + PLINTH, HEIGHT, { lean: (up, along) => WALL_FACE + belly(up, along) });

const inAlcove = (s: number) => ALCOVES.some(([a, c]) => s > a && s < c);

function plinth(p: Part, s0: number, s1: number, i: number) {
  const f = slice(DRUM.face, s0, s1), L = s1 - s0, n = L > 2.4 ? 2 : 1;
  p.add('rubber', sweep(f, [[0, 0], [0.13, 0], [0.12, 0.05], [0.1, 0.11], [0, 0.11]], 0, L, { caps: false }), { slide: true, frost: 0.35 });
  for (let k = 0; k < n; k++) {
    const a = L * k / n, c = L * (k + 1) / n, s = hash(i, k, 21), lot: Paint = s < 0.55 ? 'coldSage' : s < 0.85 ? 'coldSage' : 'coldSageDeep';
    p.add(lot, bentPanel(f, a, c, 0.12, 0.88, { lift: 0.07 }), { shade: pick(0.88, 1.08, i, k), slide: [pick(0, 7, i, k), pick(0, 7, k, i)], frost: pick(0.12, 0.34, i, k, 3) });
    for (const x of [a + 0.09, c - 0.09]) for (const y of [0.19, 0.81]) p.add('stainless', screw(0.012).applyMatrix4(onSurface(f, x, y, 0.07)), { frost: 0.1 });
    // The drum breathes out through these: it is the only warm air in the ring.
    if (hash(i, k, 22) < 0.5) { const q = new Part(), w = Math.min(0.9, (c - a) * 0.6); panel(q, 'perf', -w / 2, w / 2, 0.26, 0.62, 0, { paint: 'perf', metal: 'aluminiumDark', seed: s, frost: 0.12 }); p.mergeAt(q, onSurface(f, (a + c) / 2, 0, 0.055)); }
  }
  const ledge: V2[] = [[0, 0.88], [0.15, 0.88], [0.17, 0.9], [0.17, 0.975], [0.02, 0.995], [0, 0.995]];
  p.add('aluminiumDark', sweep(f, ledge, 0, L, { caps: false }), { slide: true, frost: 0.5 });
  const at = (s: number, t: number, l: number) => f.at(s, t, l);
  rime(p, at(0.02, 0.985, 0.13), at(L - 0.02, 0.985, 0.13), { r: 0.05, seed: i * 1.7, cover: 0.95, needles: 12, step: 0.11 });
  if (i % 4 !== 1) fringe(p, at(0.1, 0.885, 0.15), at(L - 0.1, 0.885, 0.15), { max: 0.62, cover: 0.8, density: 10, seed: i * 2.3 });
}

/** Closes the foil's end where it stops at a flat stretch: a plate cut to the drum's own section. */
function cheek(p: Part, s: number, facing: 1 | -1) {
  const steps = Array.from({ length: 11 }, (_, i) => i / 10 * HEIGHT), at = DRUM.face.at(s, 0), n = DRUM.face.normal(s, 0);
  const cut: V2[] = [[-0.02, PLINTH - 0.96], [0.13, PLINTH - 0.96], [0.19, PLINTH - 0.08], ...steps.map((t): V2 => [belly(t, s) + 0.215, PLINTH + t]), [-0.02, PLINTH + HEIGHT]];
  const z = new THREE.Vector3(n[2], 0, -n[0]).multiplyScalar(facing), x = new THREE.Vector3(...n).setY(0).normalize(), y = new THREE.Vector3(0, 1, 0);
  // The plate's x runs out from the wall; mirror it where its face must look the other way.
  const right = new THREE.Vector3().crossVectors(x, y).dot(z) > 0, g = plate(right ? cut : cut.map(([a, b]): V2 => [-a, b]), 0.05, { back: true, c: 0.01 });
  p.add('coldSageDeep', g.applyMatrix4(new THREE.Matrix4().makeBasis(right ? x : x.clone().negate(), y, z).setPosition(at[0], GALLERY_FLOOR, at[2])), { slide: true, frost: 0.22 });
}

export function galleryDrum(b: LevelBuilder, p: Part) {
  FRAMES.forEach((f, i) => {
    const next = FRAMES[i + 1];
    if (next && !inAlcove((f.drum + next.drum) / 2)) {
      plinth(p, f.drum, next.drum, i);
      quilt(p, slice(FOIL, f.drum, next.drum), { paint: 'quiltBelly', cell: 1.02, puff: 0.19, crease: 0.7, rib: 0, strap: 0, seed: i + 2, frost: 0.05 });
      // Straps along the hems, bolted back at every rib, drawn tight between them.
      for (const t of [HEIGHT / 3, HEIGHT * 2 / 3]) p.add('aluminiumDark', strip(FOIL, f.drum, next.drum, t, 0.026, 0.055), { slide: true, frost: 0.3 });
    }
    const s = Math.min(DRUM.length - 0.12, Math.max(0.12, f.drum));
    if (inAlcove(s)) return;
    // A strap over the foil on every frame line, from the plinth to the beam that carries it.
    p.add('aluminiumDark', upright(FOIL, s, 0, HEIGHT - 0.1, 0.115, 0.05, 0.36), { slide: true, frost: 0.2 });
    p.add('aluminiumDark', upright(FOIL, s, 0, HEIGHT - 0.1, 0.06, 0.205, 0.32), { slide: true, frost: 0.24, shade: pick(0.92, 1.06, i) });
    for (let t = 0.16; t < HEIGHT - 0.3; t += 0.62) for (const k of [-1, 1]) p.add('stainless', stud(0.0125).applyMatrix4(onSurface(FOIL, s + k * 0.034, t, 0.205)), { frost: 0.1 });
    p.add('castGrey', upright(DRUM.face, s, 0.0, 0.9, 0.085, 0.125), { slide: true, frost: 0.45 });
  });
  for (const [a, c] of ALCOVES) { cheek(p, a, 1); cheek(p, c, -1); }
  overhang(b);
}

/** The swell is solid from head height up, so that a jump beside the wall meets foil and not the inside of the drum.
 * It starts above a standing player: nothing at walking height has changed. */
function overhang(b: LevelBuilder) {
  const ns = Math.ceil(DRUM.length / 0.8), ts = [0.98, 1.5, 2, 2.5, HEIGHT], at = (i: number, j: number) => { const s = DRUM.length * i / ns; return FOIL.at(s, ts[j]!, inAlcove(s) ? -belly(ts[j]!, s) - 0.05 : 0.11); }, v: number[] = [];
  for (let i = 0; i < ns; i++) for (let j = 0; j < ts.length - 1; j++) { const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; v.push(...p, ...q, ...r, ...p, ...r, ...s); }
  b.physics.addStaticTrimesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)));
}

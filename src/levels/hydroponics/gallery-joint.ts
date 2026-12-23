// The brine joint: the feed drops into a coupling that has been pulling apart for years. One bolt circle, half its bolts
// stretched, a gap you can see into, ice in the gap and a lantern over it, because this is what you shoot. When it lets
// go, the flanges come off and the trench gets everything in the main (gallery-brinefall.ts).
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { RING } from '../../render/materials/ring';
import { BrineFall } from './gallery-brinefall';
import { BRINE_JOINT, GALLERY_FLOOR as Y, GALLERY_ROOF, JOINT, TRENCH, TRENCH_FLOOR } from './gallery-layout';
import { AMBER, lantern } from '../kit/fixtures';
import { fringe, icicle, rime } from '../kit/ice';
import { hash, pick, Part, useRing } from '../kit/paint';
import { band, flange, pipe, wrapLabel } from '../kit/pipes';
import { box, Faces, rod, turn, type G, type V3, type Vert } from '../kit/shape';

const [JX, JY, JZ] = JOINT, FEED = JY + 0.52, R = 0.22, FLANGE = 0.5;

/** A skin through circles standing across x: the main widening and dropping into its coupling. */
function loft(rings: { x: number; y: number; r: number; shade?: number }[], seg = 36): G {
  const out = new Faces(), vert = (i: number, k: number): Vert => {
    const c = rings[i]!, a = k / seg * Math.PI * 2, p = rings[Math.max(0, i - 1)]!, n = rings[Math.min(rings.length - 1, i + 1)]!, dx = n.x - p.x || 1e-4;
    const lean = -((n.r - p.r) + Math.cos(a) * (n.y - p.y)) / dx, l = Math.hypot(1, lean);
    return { p: [c.x, c.y + Math.cos(a) * c.r, Math.sin(a) * c.r], n: [lean / l, Math.cos(a) / l, Math.sin(a) / l], uv: [c.x, k / seg * 2], shade: c.shade ?? 1 };
  };
  const flip = rings[1]!.x < rings[0]!.x;
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) { const q = [vert(i, k), vert(i, k + 1), vert(i + 1, k + 1), vert(i + 1, k)] as const; if (flip) out.quad(q[0], q[3], q[2], q[1]); else out.quad(...q); }
  return out.build();
}

/** Black and yellow round the main, either side of what is failing: legible from both mouths of the bay. */
function hazard(p: Part, x: number) {
  const n = 14, w = 0.15;
  for (let i = 0; i < n; i++) {
    const a0 = i / n * Math.PI * 2, out = new Faces(), r = R + 0.012, at = (u: number, k: number): Vert => { const a = a0 + (u * 0.62 + k * 1.1) / n * Math.PI * 2; return { p: [x + (k - 0.5) * w * 2, 0.52 + Math.cos(a) * r, Math.sin(a) * r], n: [0, Math.cos(a), Math.sin(a)], uv: [k * w * 2, a * r] }; };
    for (let j = 0; j < 3; j++) out.quad(at(0, j / 3), at(1, j / 3), at(1, (j + 1) / 3), at(0, (j + 1) / 3));
    p.add('amber', out.build(), { frost: 0.06 });
  }
  band(p, { at: [x, 0.52, 0], dir: [1, 0, 0] }, R + 0.005, w * 2 + 0.03, 'charcoal', 0.12);
}

/** Years of leak have wrapped it in hoar: a sleeve that swells and dives back under the pipe, so its edge is as ragged
 * as real frost's. Solid at the collar, patches by the first hanger. */
function hoar(p: Part, s: 1 | -1) {
  const nx = 34, seg = 40, out = new Faces(), wrap = (v: number, n: number) => ((v % n) + n) % n;
  const noise = (x: number, a: number, k: number, n: number) => { const i = Math.floor(x), j = Math.floor(a), u = x - i, v = a - j, e = u * u * (3 - 2 * u), f = v * v * (3 - 2 * v), h = (q: number, w: number) => hash(q, wrap(w, n), k, s); return (h(i, j) * (1 - e) + h(i + 1, j) * e) * (1 - f) + (h(i, j + 1) * (1 - e) + h(i + 1, j + 1) * e) * f; };
  const point = (i: number, k: number): V3 => {
    const t = i / nx, x = 0.34 + t * 2, u = Math.min(1, Math.max(0, (1.32 - x) / 1.06)), e = u * u * (3 - 2 * u), a = k / seg * Math.PI * 2, n = noise(x * 3.2, k / seg * 6, 1, 6) * 0.6 + noise(x * 9, k / seg * 15, 2, 15) * 0.4;
    const thick = 0.095 * (n + 0.52 - 1.42 * t ** 0.85 + 0.12 * Math.cos(a)), r = R + 0.13 * e + Math.max(-0.03, thick);
    return [s * x, 0.52 - 0.45 * e + Math.cos(a) * r, Math.sin(a) * r];
  };
  const grid = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: seg + 1 }, (_, k) => point(i, k)));
  const vert = (i: number, k: number): Vert => {
    const a = grid[Math.max(0, i - 1)]![k]!, b = grid[Math.min(nx, i + 1)]![k]!, c = grid[i]![(k + seg - 1) % seg]!, d = grid[i]![(k + 1) % seg]!, m = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(d[0] - c[0], d[1] - c[1], d[2] - c[2])).normalize().multiplyScalar(-s);
    return { p: grid[i]![k]!, n: [m.x, m.y, m.z], uv: [i / nx * 2, k / seg * 1.5] };
  };
  for (let i = 0; i < nx; i++) for (let k = 0; k < seg; k++) { const q = [vert(i, k), vert(i, k + 1), vert(i + 1, k + 1), vert(i + 1, k)] as const; if (s < 0) out.quad(q[0], q[3], q[2], q[1]); else out.quad(...q); }
  p.add('frost', out.build(), { frost: 1 });
}

/** Where the main is let down into the coupling, both sides. This part never moves. */
function shoulder(p: Part, s: 1 | -1) {
  const n = 12, rings = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, k = t * t * (3 - 2 * t); return { x: s * (1.32 - 1.06 * t), y: 0.52 - 0.45 * k, r: R + 0.13 * k }; });
  p.add('tealMain', loft(rings), { slide: true, frost: 0.36 });
  // Cast collar the flange is bolted to, and the hanger it was never meant to need.
  p.add('castTeal', loft([{ x: s * 0.36, y: 0.06, r: 0.352 }, { x: s * 0.352, y: 0.06, r: 0.385 }, { x: s * 0.3, y: 0.055, r: 0.39 }, { x: s * 0.27, y: 0.05, r: 0.42 }, { x: s * 0.26, y: 0.05, r: 0.36 }]), { frost: 0.4 });
  flange(p, { at: [s * 1.36, 0.52, 0], dir: [1, 0, 0] }, R, { paint: 'castGrey', frost: 0.5 });
  hazard(p, s * 2.02);
  hoar(p, s);
}

/** One half of the bolted pair, its face toward the gap. */
function face(p: Part, s: 1 | -1, whole: boolean) {
  const x0 = s * 0.26, x1 = s * 0.075;
  p.add('amber', loft([{ x: x0, y: 0, r: 0.34 }, { x: x0, y: 0, r: FLANGE - 0.012 }, { x: x0 - s * 0.012, y: 0, r: FLANGE }, { x: x1 + s * 0.012, y: 0, r: FLANGE }, { x: x1, y: 0, r: FLANGE - 0.012 }, { x: x1, y: 0, r: 0.3, shade: 0.4 }], 44), { slide: true, frost: 0.12 });
  for (let i = 0; i < 12; i++) {
    const a = (i + 0.5) / 12 * Math.PI * 2, c = 0.43;
    if (!whole && hash(i, s, 3) < 0.4) continue;
    p.add('stainless', turn([[0, 0], [0.036, 0], [0.036, 0.028], [0.03, 0.034], [0, 0.034]], 6).rotateZ(-s * Math.PI / 2).translate(x0, Math.cos(a) * c, Math.sin(a) * c), { frost: 0.25 });
    p.add('stainless', rod(0.019, 0.036, 10).rotateZ(-s * Math.PI / 2).translate(x0 + s * 0.03, Math.cos(a) * c, Math.sin(a) * c), { shade: 0.85 });
  }
}

/** The strained pair. Its lower half has opened: the far flange has swung on its top bolts. */
function coupling(): G {
  const p = new Part(), a = new Part(), c = new Part();
  face(a, 1, true); face(c, -1, true);
  p.merge(a, 0.012, 0, 0, 0, 0, 0.045); p.merge(c, -0.012, -0.022, 0.014, 0, 0, -0.055);
  // What is left of the gasket, and the studs across the gap: bright, necked and bent where they are failing.
  p.add('rubber', turn([[0.29, -0.03], [0.39, -0.022], [0.395, 0.022], [0.29, 0.03]], 30).rotateZ(Math.PI / 2).translate(0, 0.02, 0), { shade: 0.8 });
  for (let i = 0; i < 12; i++) {
    const t = (i + 0.5) / 12 * Math.PI * 2, y = Math.cos(t) * 0.43, z = Math.sin(t) * 0.43, low = Math.max(0, -Math.cos(t));
    if (i === 6) continue; // the one that has already gone
    p.add('stainless', turn([[0, -0.13], [0.018, -0.13], [0.018, -0.05], [0.018 - 0.008 * low, -0.012], [0.018 - 0.008 * low, 0.012], [0.018, 0.05], [0.018, 0.13], [0, 0.13]], 9).rotateZ(Math.PI / 2 + 0.05 * low).translate(0, y - 0.01, z), { shade: 1.2 });
  }
  // Hazard bands: painted on when it was first found to be moving.
  for (const s of [-1, 1]) for (let i = 0; i < 20; i++) p.add(i % 2 ? 'charcoal' : 'amber', turn([[FLANGE + 0.001, -0.05], [FLANGE + 0.0045, -0.046], [FLANGE + 0.0045, 0.046], [FLANGE + 0.001, 0.05]], 4, { from: i / 20 * Math.PI * 2, arc: Math.PI / 10 }).rotateZ(Math.PI / 2).translate(s * 0.168, s < 0 ? -0.022 : 0, 0).rotateZ(s * 0.05), { frost: 0.16 });
  // Hoar has built out over the crown and hangs from the belly in lobes, split along the line of the gap.
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) {
    const a = -1.15 + k * 0.29 + pick(-0.06, 0.06, k, s), r = pick(0.05, 0.1, k, s, 2), x = s * pick(0.1, 0.3, k, s, 3);
    p.add('frost', turn([[0, -r * 0.5], [r * 1.3, -r * 0.3], [r * 1.5, 0], [r * 0.9, r * 0.5], [0, r * 0.62]], 9, { soft: true }).rotateX(a).translate(x, Math.cos(a) * (FLANGE - 0.012), Math.sin(a) * (FLANGE - 0.012)), { frost: 1 });
  }
  for (let k = 0; k < 24; k++) {
    const x = pick(-0.42, 0.42, k, 21), z = pick(-0.3, 0.3, k, 22), n = pick(0.1, 0.3, k, 23) * (Math.abs(x) < 0.12 ? 0.5 : 1), y = -Math.sqrt(Math.max(0.01, (Math.abs(x) < 0.27 ? FLANGE : 0.36) ** 2 - z * z)) + 0.02;
    p.add('frost', icicle(n, pick(0.016, 0.03, k, 24), k).translate(x, y, z), { frost: 0.7 });
  }
  return p.bake();
}
/** What is left hanging: two torn half-flanges, their studs sheared, bearded with fresh ice. */
function stubs(): G {
  const p = new Part();
  for (const s of [-1, 1] as const) {
    const q = new Part(); face(q, s, false); p.merge(q, s * 0.05, 0, 0, s * 0.06, 0, s * 0.13);
    p.add('black', turn([[0, 0], [0.31, 0]], 26).rotateZ(-s * Math.PI / 2).rotateY(Math.PI).translate(s * 0.29, 0.03, 0), {});
    for (let k = 0; k < 22; k++) { const z = pick(-0.44, 0.44, k, s, 31), n = pick(0.12, 0.62, k, s, 32) * (1 - Math.abs(z)), y = -Math.sqrt(0.25 - z * z) + 0.03; p.add('frost', icicle(n, pick(0.018, 0.034, k, 33), k + 40).translate(s * pick(0.12, 0.34, k, s, 34), y, z), { frost: 0.85 }); }
    for (let k = 0; k < 10; k++) { const a = pick(0, 6.28, k, s, 35), r = pick(0.04, 0.09, k, s, 36); p.add('frost', turn([[0, -r * 0.5], [r * 1.3, -r * 0.3], [r * 1.5, 0], [r * 0.9, r * 0.5], [0, r * 0.62]], 8, { soft: true }).rotateX(a).translate(s * 0.13, Math.cos(a) * 0.36, Math.sin(a) * 0.36), { frost: 1 }); }
  }
  return p.bake();
}

/** The main itself, dressed: riser to riser, sagging hangers, ice thickening as it nears the joint. */
function main(b: LevelBuilder) {
  const p = new Part();
  for (const s of [-1, 1] as const) {
    const line = pipe(p, [[JX + s * 1.4, FEED, JZ], [JX + s * 7.4, FEED, JZ], [JX + s * 7.4, GALLERY_ROOF + 0.2, JZ]], R, { paint: 'tealMain', joint: 'castGrey', at: [2.2, 4.4], frost: 0.42, ice: 0.32, seg: 26, seed: s + 5 });
    for (const x of [1.0, 3.3, 5.4]) {
      const at = line.station(x); band(p, at, R + 0.006, 0.07, 'castGrey', 0.45);
      for (const k of [-1, 1]) p.add('galv', rod(0.011, GALLERY_ROOF - FEED - 0.02, 8).translate(at.at[0], FEED + 0.02, JZ + k * (R + 0.03)), { frost: 0.35 });
      p.add('galv', box(0.06, 0.04, R * 2 + 0.2, 0.006).translate(at.at[0], GALLERY_ROOF - 0.07, JZ), { frost: 0.4 });
    }
    wrapLabel(p, line.station(3.85), R, { kind: 'flow', text: 'BRINE FEED −28', w: 0.95, h: 0.13, back: s > 0 }, [0, 0, -1]);
    wrapLabel(p, line.station(3.85), R, { kind: 'flow', text: 'BRINE FEED −28', w: 0.95, h: 0.13, back: s < 0 }, [0, 0, 1]);
    const a = JX + s * 1.0, c = JX + s * 5.2;
    rime(p, [Math.min(a, c), FEED + R, JZ], [Math.max(a, c), FEED + R, JZ], { r: 0.055, seed: s + 9, cover: 0.86, needles: 16 });
    fringe(p, [a, FEED - R - 0.04, JZ], [JX + s * 3.4, FEED - R, JZ], { max: 0.75, cover: 0.95, density: 18, seed: s + 12 });
    fringe(p, [JX + s * 3.4, FEED - R, JZ], [c, FEED - R, JZ], { max: 0.22, cover: 0.45, density: 9, seed: s + 14 });
    const q = new Part(); shoulder(q, s); p.merge(q, ...JOINT);
  }
  // The lantern stands on its own bracket against the feed, so it is still there after the joint is not.
  p.add('castDark', box(0.05, 0.3, 0.05, 0.008).translate(JX, FEED + 0.16, JZ - 0.36), { frost: 0.3 });
  p.add('galvDark', box(2.7, 0.06, 0.05, 0.006).translate(JX, FEED + 0.3, JZ - 0.36), { slide: true, frost: 0.4 });
  for (const s of [-1, 1]) p.add('galvDark', box(0.05, 0.05, 0.4, 0.006).translate(JX + s * 1.3, FEED + 0.3, JZ - 0.18), { frost: 0.4 });
  const l = new Part(); l.merge(lantern({ color: AMBER, strength: 4.2, housing: 'castDark', frost: 0.1 }, 0.44), 0, 0, 0, 0, Math.PI);
  p.merge(l, JX, FEED + 0.28, JZ - 0.44);
  p.lamp(JX + 0.55, JY - 0.35, JZ - 1.5, AMBER, 46, 9);
  // Its pool on the foil over it and on the trench it will empty into: from either mouth, the warmest thing in the bay.
  p.wash(AMBER, 0.55, 5.2, 3.4, JX, GALLERY_ROOF - 0.02, JZ, 0, Math.PI / 2); p.wash(AMBER, 0.3, 6.5, 4.4, JX, TRENCH_FLOOR + 0.03, JZ, 0, -Math.PI / 2);
  p.place(b, [0, 0, 0]);
}

export function brineJoint(b: LevelBuilder) {
  useRing(b);
  main(b);
  const object = new THREE.Group();
  object.position.set(...JOINT); object.name = 'Brine joint';
  const mesh = (g: G, name: string) => { const m = new THREE.Mesh(g); m.name = name; m.castShadow = true; m.receiveShadow = true; m.userData.mat = RING; object.add(m); return m; };
  const whole = mesh(coupling(), 'Coupling'), torn = mesh(stubs(), 'Torn coupling');
  torn.visible = false;
  const fall = new BrineFall(JOINT, TRENCH);
  let clock = 0, broken = -1;
  b.live(fall.object, [JX, Y + 1, JZ], (dt) => {
    clock += dt;
    if (broken < 0) {
      // It holds, shudders, and holds: a groan every few seconds, with a breath of brine through the gap.
      const beat = clock % 3.1, shake = beat < 0.42 ? Math.sin(beat * 74) * Math.exp(-beat * 6) : 0;
      whole.position.set(0, -0.006 * Math.abs(shake), 0.008 * shake); whole.rotation.set(0.01 * shake, 0.004 * shake, 0.007 * shake);
      fall.weep(dt, beat < 0.7 ? 1 : 0.42);
    } else broken += dt;
    fall.update(dt);
  });
  const half = new THREE.Vector3(0.64, 0.53, 0.53), c = new THREE.Vector3(...JOINT);
  b.data.fracts.push({
    id: BRINE_JOINT, kind: 'panel', hp: 1, min: c.clone().sub(half).toArray() as V3, max: c.clone().add(half).toArray() as V3,
    own: { object, shatter() { broken = 0; whole.visible = false; torn.visible = true; fall.burst(); } },
  });
}

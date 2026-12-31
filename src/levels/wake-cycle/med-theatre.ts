// The operating theatre: ink padding between pearl ribs, and a dome that gathers everything in to one round window over
// the table.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { coolantMain, goldLine } from '../kit/coolant';
import { glint } from '../kit/glints';
import { molding } from '../kit/molding';
import { Part } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { pulseLine } from '../kit/pulse';
import { box, Faces, turn, type V2, type V3, type Vert } from '../kit/shape';
import { vaultWalls } from '../kit/vault';
import { POOL, putGlow } from './med-light';
import { BACK, CROWN, domeAt, domeNormal, FLAT, REACH, STAIR_LAMP, TABLE, THEATRE, THEATRE_DOORS, WINDOW } from './med-plan';

const TAU = Math.PI * 2, [CX, CZ] = TABLE;
/** Even steps round the ellipse as an angle at its middle. */
const angle = (t: number) => Math.atan2(REACH[1] * Math.sin(t), REACH[0] * Math.cos(t));
const RIBS = 14, ribAngle = (k: number) => angle((k + 0.5) / RIBS * TAU);
const COLLAR = 0.46;
/** Over the way to the stair, where you see it from the door. */
export const GALLERY_SIGN = [-36.6, 2.55] as const;

export function buildTheatre(b: LevelBuilder) {
  vaultWalls(b, {
    outline: THEATRE, floor: 0, roof: FLAT - 0.03, face: 0, openings: THEATRE_DOORS, jamb: 0.04, seed: 5,
    style: { pulse: false, rise: 0.09, base0: 0.5, stand: 0.14, post0: 0.26, pitch: 2.6, cornice: 'plum' },
    screens: [{ at: [-35.15, 2.33, -92.96], w: 0.86, h: 0.34, back: 0.02 }, { at: [BACK + 0.01, 2.36, -73.35], w: 1, h: 0.4, back: 0.01 }, { at: [GALLERY_SIGN[0], GALLERY_SIGN[1], -69.01], w: 1.3, h: 0.66, back: 0.01 }],
    // Pearl on the partition: it faces the gallery's glass, and it is the only wall in here that gives light back.
    bay: ({ edge, index }) => edge === 2 ? { fill: 'panels', plain: 'pearlCool', inlay: null } : (edge * 5 + index) % 4 === 1 ? 'riser' : undefined,
  });
  pipes(b); flat(b); dome(b); window(b);
}

/** Gas for the table: a white main and its gold line, round three walls at the height of the gallery's rail. */
function pipes(b: LevelBuilder) {
  const p = new Part(), y = 3.52, off = 0.24, w = BACK + off, n = -93 + off, s = -69 - off, c = 0.55 * off;
  const run = (o: number): V3[] => [[-33.5, y - o, n + o * 0.2], [BACK + 1.25 - c + o * 0.2, y - o, n + o * 0.2], [w + o * 0.2, y - o, -91.75 + c], [w + o * 0.2, y - o, -70.25 - c], [BACK + 1.25 - c + o * 0.2, y - o, s - o * 0.2], [-33.5, y - o, s - o * 0.2]];
  coolantMain(p, run(0), 0.05, { every: 2.6, far: true }); goldLine(p, run(0.13), 0.019, { every: 5.2, clips: 2.6, far: true });
  // A saddle off every other rib.
  for (let z = -90.4; z < -71; z += 2.6) p.add('pearlCool', box(0.2, 0.3, 0.07, 0.012).translate(w - 0.09, y - 0.07, z), {});
  for (let x = BACK + 2.6; x < -34; x += 2.6) for (const [z, d] of [[n, -1], [s, 1]] as const) p.add('pearlCool', box(0.07, 0.3, 0.2, 0.012).translate(x, y - 0.07, z + d * 0.09), {});
  p.place(b, [0, 0, 0]);
}

/** The flat part of the roof, in dark padding between battens, with the dome cut out of it. */
function flat(b: LevelBuilder) {
  const p = new Part(), f = new Faces(), x0 = BACK, x1 = -33.3, xs = [x0, x0 + 1.5, x0 + 3, CX - REACH[0]];
  for (let i = 1; i < 28; i++) xs.push(CX - REACH[0] * Math.cos(Math.PI * i / 28)); xs.push(CX + REACH[0], x1 + 0.001);
  // How far from the table's line the roof is still dome, at x.
  const gap = (x: number) => { const u = (x - CX) / REACH[0]; return Math.abs(u) >= 1 ? 0 : REACH[1] * Math.sqrt(1 - u * u); };
  const cells = 5;
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1]!, c = xs[i]!; if (c - a < 0.004) continue;
    const ya = FLAT - 0.02, yc = ya, ga = gap(a), gc = gap(c);
    for (const s of [-1, 1]) for (let k = 0; k < cells; k++) {
      const z = (g: number, q: number) => CZ + s * (12 + (g - 12) * q), q0 = k / cells, q1 = (k + 1) / cells;
      const v = (x: number, y: number, zz: number): Vert => ({ p: [x, y, zz], n: [0, -1, 0], uv: [x, zz], shade: 0.8 });
      const A = v(a, ya, z(ga, q0)), B = v(c, yc, z(gc, q0)), C = v(c, yc, z(gc, q1)), E = v(a, ya, z(ga, q1));
      if (s > 0) f.quad(A, E, C, B); else f.quad(A, B, C, E);
    }
  }
  p.add('inkPad', f.build(), {});
  // Battens along x, from the wall to the dome's edge, on the wall's own pitch.
  for (const s of [-1, 1]) for (const dz of [2.6, 5.2, 7.8, 10.2]) for (const [from, to] of [[x0, CX - 1.2], [CX + 1.2, x1]] as const) {
    const z = CZ + s * dz, u = Math.min(1, dz / REACH[1]), edge = REACH[0] * Math.sqrt(1 - u * u), a = from === x0 ? x0 : Math.max(from, CX + edge), c = from === x0 ? Math.min(to, CX - edge) : to; if (c - a < 0.4) continue;
    p.add('pearl', molding([[a, FLAT - 0.02, z], [c, FLAT - 0.02, z]], [0, -1, 0], [[0.11, 0], [0.11, 0.08], [0.08, 0.11], [-0.08, 0.11], [-0.11, 0.08], [-0.11, 0]], { shade: [0.5, 0.8, 1, 0.8, 0.5, 1] }), {});
  }
  // Over the gallery, four flush lamps turned low.
  for (const z of [-90, -84.9, -77.1, -72]) {
    p.add('pearl', box(0.36, 0.06, 1.3, 0.02).translate(BACK + 2.9, FLAT - 0.04, z), {}); p.lens(box(0.2, 0.01, 1.1, 0.003).translate(BACK + 2.9, FLAT - 0.073, z), POOL, 1.5);
    p.wash(0xdfe4ff, 0.22, 1.6, 2.6, BACK + 2.9, FLAT - 0.026, z, 0, Math.PI / 2);
  }
  // Over the stair's foot, a pair of the same, turned up: the way to the gallery is found by it.
  { const [x, z] = STAIR_LAMP; for (const u of [-0.42, 0.42]) {
    p.add('pearl', box(0.36, 0.06, 1.5, 0.02).translate(x + u, FLAT - 0.04, z), {}); p.lens(box(0.22, 0.01, 1.3, 0.003).translate(x + u, FLAT - 0.073, z), POOL, 2.2);
  } p.wash(0xdfe4ff, 0.3, 2.6, 2.2, x, FLAT - 0.026, z, 0, Math.PI / 2); }
  p.place(b, [0, 0, 0]);
}

function dome(b: LevelBuilder) {
  const p = new Part();
  for (let k = 0; k < RIBS; k++) {
    let a0 = ribAngle(k - 1), a1 = ribAngle(k); if (a1 < a0) a1 += TAU;
    const n = 6, cut = (from: number, to: (a: number) => number, m: number, pad: boolean) => {
      const f = new Faces(), V = Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n, end = to(a); return Array.from({ length: m + 1 }, (_, j): Vert => {
        // Closer steps where it turns down.
        const t = j / m, s = from + (end - from) * (pad ? 1 - (1 - t) ** 1.7 : t), q = domeAt(a, s, 0.015), nn = domeNormal(a, s), w = Math.hypot(q[0] - CX, q[2] - CZ), e = Math.min(i, n - i) / n;
        return { p: q, n: nn, uv: [(i / n - 0.5) * (a1 - a0) * w, s * 4.6 - (q[1] - CROWN) * 0.6], shade: pad ? 0.6 + 0.4 * Math.min(1, e * 5 + 0.1) - 0.12 * t : 1 };
      }); });
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) f.quad(V[i]![j]!, V[i]![j + 1]!, V[i + 1]![j + 1]!, V[i + 1]![j]!);
      return f.build();
    };
    // A pearl collar round the window, then ink padding down to the wall.
    p.add(k % 3 ? 'pearl' : 'pearlWarm', cut(0.02, () => COLLAR, 5, false), { slide: [k * 1.3, k] });
    p.add('inkPad', cut(COLLAR, () => 1, 9, true), {});
    // Screws along the collar's joints.
    for (const s of [0.05, 0.24, 0.42]) for (const t of [0.18, 0.5, 0.82]) { const a = a0 + (a1 - a0) * t, q = domeAt(a, s, 0.015), nn = new THREE.Vector3(...domeNormal(a, s)); p.add('stainless', hexBolt(0.016).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nn)).translate(...q), {}); }
    // The rib between two of them.
    const a = ribAngle(k), end = 1, m = 16, line: V3[] = [], look: V3[] = [];
    for (let j = 0; j <= m; j++) { const s = 0.03 + (end - 0.03) * (1 - (1 - j / m) ** 1.7); line.push(domeAt(a, s, 0.01)); look.push(domeNormal(a, s)); }
    const w = 0.13, D = 0.17;
    p.add('pearl', molding(line, look, [[w, 0], [w, D - 0.05], [w - 0.05, D], [0.03, D], [0.022, D - 0.012], [-0.022, D - 0.012], [-0.03, D], [0.05 - w, D], [-w, D - 0.05], [-w, 0]], { shade: [0.5, 0.75, 1, 0.7, 0.6, 0.7, 1, 0.75, 0.5, 1] }), { slide: [k * 0.7, 0] });
  }
  const round = (s: (a: number) => number, off: number, n = 72): V3[] => Array.from({ length: n }, (_, i) => { const a = angle(i / n * TAU); return domeAt(a, s(a), off); });
  // The band that parts the collar from the padding, and a gold line round it.
  const steps = Array.from({ length: 72 }, (_, i) => angle(i / 72 * TAU));
  p.add('pearlCool', molding(round(() => COLLAR, 0.01), steps.map((a) => domeNormal(a, COLLAR)), [[-0.09, 0], [-0.09, 0.05], [-0.07, 0.07], [0.07, 0.07], [0.09, 0.05], [0.09, 0]], { closed: true }), {});
  const gold = round(() => COLLAR + 0.055, 0.075, 36); goldLine(p, [...gold, gold[0]!], 0.016, { far: true, joints: [] });
  // Where the dome lands: a deep pearl ring with the light in it, looking down at the table.
  const foot = steps.map((a) => { const q = domeAt(a, 1); return [q[0], q[1] - 0.04, q[2]] as V3; }), into = steps.map((a): V3 => { const l = Math.hypot(1, 0.75); return [-Math.cos(a) / l, -0.75 / l, -Math.sin(a) / l]; });
  p.add('pearl', molding(foot, into, [[0.2, -0.05], [0.2, 0.1], [0.17, 0.14], [0.05, 0.16], [0.035, 0.145], [-0.035, 0.145], [-0.05, 0.16], [-0.17, 0.14], [-0.2, 0.1], [-0.2, -0.05]], { closed: true, coarse: 0.004, shade: [0.7, 0.9, 1, 0.7, 0.6, 0.7, 1, 0.8, 0.6, 1] }), {});
  const lit = foot.map((q, i): V3 => { const n = into[i]!; return [q[0] + n[0] * 0.156, q[1] + n[1] * 0.156, q[2] + n[2] * 0.156]; });
  pulseLine(p, [...lit, lit[0]!], [...into, into[0]!], { glow: [0.3, 0.16] });
  p.place(b, [0, 0, 0]);
}

/** Five metres of filtered air and white light, straight over the table. */
function window(b: LevelBuilder) {
  const p = new Part(), y = CROWN - 0.1, R = WINDOW - 0.06, seg = 56;
  const ring = (prof: V2[]) => turn([...prof].reverse(), 64).translate(CX, y, CZ);
  // Its frame: three steps down from the collar.
  p.add('pearl', ring([[R - 0.02, 0.03], [R - 0.02, -0.02], [R + 0.03, -0.09], [R + 0.13, -0.09], [R + 0.15, -0.05], [R + 0.26, -0.05], [R + 0.3, 0.0], [R + 0.3, 0.1]]), {});
  for (let i = 0; i < 28; i++) { const a = (i + 0.5) / 28 * TAU; p.add('stainless', hexBolt(0.016).rotateX(Math.PI / 2).translate(CX + Math.cos(a) * (R + 0.08), y - 0.09, CZ + Math.sin(a) * (R + 0.08)), {}); }
  const rs = [0.3, 0.7, 1.1, 1.5, 1.85, 2.1, 2.28, R], at = (r: number, i: number): V3 => { const a = i / seg * TAU; return [CX + Math.cos(a) * r, y + 0.02, CZ + Math.sin(a) * r]; };
  putGlow(b, [0.001, ...rs].map((r) => Array.from({ length: seg + 1 }, (_, i) => at(r, i))), [0.001, ...rs].map((r) => Array.from({ length: seg + 1 }, () => 0.66 + 0.34 * (1 - Math.exp(-(R - r) / 0.35)))), POOL, 1.9);
  // The filter's frame: a cross and two rings, thin and white.
  for (const r of [0.92, 1.72]) p.add('pearlCool', turn([[r + 0.018, 0], [r + 0.018, -0.03], [r - 0.018, -0.03], [r - 0.018, 0]], 56).translate(CX, y + 0.02, CZ), {});
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; p.add('pearlCool', box(R - 0.92, 0.03, 0.03, 0.004).translate((R + 0.92) / 2, 0, 0).rotateY(-a).translate(CX, y + 0.004, CZ), {}); }
  for (const dz of [-1, 1]) glint(p, [CX - 1.4, y, CZ + dz], [CX + 1.4, y, CZ + dz], POOL, 7);
  p.place(b, [0, 0, 0]);
}

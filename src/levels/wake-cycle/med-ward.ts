// The recovery ward: pearl panels and a barrel roof that is all one soft lamp, and six arched alcoves of ink padding.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { coolantMain, goldLine } from '../kit/coolant';
import { glint } from '../kit/glints';
import { molding, rounded } from '../kit/molding';
import { Part } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { power, pulseLine } from '../kit/pulse';
import { runs, type Run } from '../kit/run';
import { box, Faces, plate, type V2, type V3, type Vert } from '../kit/shape';
import { CLINIC_WALL, vaultBay, vaultRib, type BayOptions } from '../kit/vault';
import { FROSTED, frostedView } from '../../render/materials/frosted-view';
import { DAY, putGlow } from './med-light';
import { barrel, barrelAt, CORNICE, DOOR_H, DOORS, WALL, WARD, WARD_DOORS } from './med-plan';

const moved = (x: number, y = 0, z = 0) => new THREE.Matrix4().makeTranslation(x, y, z);
const NORTH = 0, EAST = 2, SOUTH = 4, PARTITION = 5;
/** Each alcove: the middle of its bed, which way it faces, and how far it reaches either side (toward -z, toward +z). */
export const BEDS = [
  { x: -21, z: -72.6, east: true, near: 1.45, far: 1.45 }, { x: -21, z: -76.6, east: true, near: 1.45, far: 1.45 },
  { x: -21, z: -85.5, east: true, near: 1.45, far: 1.45 }, { x: -21, z: -90.2, east: true, near: 1.45, far: 1.45 },
  { x: -32.7, z: -73.8, east: false, near: 1.45, far: 1.45 }, { x: -32.7, z: -91.04, east: false, near: 1.45, far: 0.8 },
] as const;

export function buildWard(b: LevelBuilder) {
  walls(b); cornice(b); roof(b);
  for (const side of [1, -1] as const) for (const [z, w] of DOORS) portal(b, side, z, w);
}

// ---------------------------------------------------------------- walls

// Ink padding between the pearl at both ends: a room all in white goes flat however well it is lit.
function walls(b: LevelBuilder) {
  const all = runs(WARD, { face: 0, openings: WARD_DOORS }), H = CORNICE[0], run = (e: number) => all.find((r) => r.edge === e)!;
  const along = (r: Run, x: number, z: number) => new THREE.Vector3(x, 0, z).applyMatrix4(r.matrix.clone().invert()).x;
  const bay = (r: Run, a: number, c: number, o: BayOptions) => { const x0 = Math.min(a, c), x1 = Math.max(a, c); if (x1 - x0 > 0.1) vaultBay(x1 - x0, H, { ...CLINIC_WALL, cornice: 'pearlCool', rise: 0, inlay: null, seed: x0 * 7 + r.edge, ...o }).place(b, r.matrix.clone().multiply(moved((x0 + x1) / 2))); };
  const post = (r: Run, x: number, width = 0.16) => vaultRib([[0, 0], [0, H]], { width, depth: 0.1, splices: [] }).place(b, r.matrix.clone().multiply(moved(x)));
  const over = (r: Run, x: number, w: number, y: number) => { const p = new Part(); p.add('pearl', plate([[-w / 2, y], [w / 2, y], [w / 2, H], [-w / 2, H]], 0.034, { c: 0.006 }).translate(0, 0, 0.034), { slide: true }); p.place(b, r.matrix.clone().multiply(moved(x))); };
  const pipes: BayOptions = { fill: 'riser', cornice: 'pearlCool' };

  const e = run(EAST), z = (v: number) => along(e, -21, v);
  for (const [a, c, o] of [[-91.65, -91.6, {}], [-88.75, -87.75, pipes], [-87.75, -86.95, {}], [-84.05, -82.8, { fill: 'plain', plain: 'pearlCool' }], [-79.2, -78.05, {}], [-75.15, -74.05, pipes], [-71.15, -70.35, {}]] as [number, number, BayOptions][]) bay(e, z(a), z(c), o);
  post(e, z(-87.75));
  over(e, z(-81), 3.6, 3.77);
  const w = run(PARTITION), q = (v: number) => along(w, -32.7, v), [[main, mw], [staff, sw]] = DOORS;
  for (const [a, c, o] of [[-69, -70.6, {}], [-70.6, -72.35, {}], [main - mw / 2 - 0.25, staff + sw / 2 + 0.25, {}], [-92.49, -93, {}]] as [number, number, BayOptions][]) bay(w, q(a), q(c), o);
  post(w, q(-70.6));
  frosted(b, w, q(-75.25), q(main + mw / 2 + 0.25));
  for (const [d, width] of DOORS) over(w, q(d), width + 0.5, DOOR_H + 0.2);
  const n = run(NORTH), gap = n.gaps[0]!, first = [0, 1.72, gap.from], rest = [gap.to, n.length];
  for (let i = 1; i < first.length; i++) bay(n, first[i - 1]!, first[i]!, i === 1 ? { fill: 'quilt' } : {}); bay(n, rest[0]!, rest[1]!, { fill: 'quilt' });
  over(n, (gap.from + gap.to) / 2, 2.2, 2.3); post(n, first[1]!);
  const s = run(SOUTH), sx = (v: number) => along(s, v, -69), cuts = [-22.35, -26.1, -28.7, -31.1, -32.7].map(sx);
  for (let i = 1; i < cuts.length; i++) bay(s, cuts[i - 1]!, cuts[i]!, i === 2 ? { fill: 'plain', plain: 'pearlCool' } : i < 4 ? { fill: 'quilt' } : {});
  for (const c of cuts.slice(1, -1)) post(s, c);
  for (const edge of [1, 3]) bay(run(edge), 0, run(edge).length, pipes);
  // Corners: a slim quarter column.
  for (const r of all) if (Math.abs(r.turn[0]) > 0.01) { const p = new Part(); p.add('pearl', box(0.17, H, 0.17, 0.05).translate(0, H / 2, 0), {}); p.place(b, r.matrix); }
  for (const bed of BEDS) {
    const r = bed.east ? e : w, x = bed.east ? z(bed.z) : q(bed.z);
    // The run's x climbs with -z on one side of the room and with +z on the other.
    const up = along(r, bed.x, bed.z + 1) > x, left = up ? bed.near : bed.far, right = up ? bed.far : bed.near;
    alcove(left, right).place(b, r.matrix.clone().multiply(moved(x)));
  }
}

/** A frosted pane in the partition, from hip to lintel: the theatre is a shadow in it before you ever stand there. */
function frosted(b: LevelBuilder, run: Run, a: number, c: number) {
  const p = new Part(), x0 = Math.min(a, c), w = Math.abs(c - a), H = CORNICE[0], m = 0.3, y0 = 0.92, y1 = 3.42, loop = (g: number): V2[] => rounded([[-w / 2 + m - g, y0 - g], [w / 2 - m + g, y0 - g], [w / 2 - m + g, y1 + g], [-w / 2 + m - g, y1 + g]], 0.3 + g, 9);
  p.add('pearl', plate([[-w / 2, 0], [w / 2, 0], [w / 2, H], [-w / 2, H]], 0.034, { c: 0.005, holes: [loop(0)] }).translate(0, 0, 0.044), { slide: true });
  p.add('plum', box(w, 0.56, 0.085, 0.02, { open: ['-z', '-y', '+x', '-x'] }).translate(0, 0.28, 0.0425), {});
  p.add('pearlWarm', molding(loop(0.05).map(([x, y]): V3 => [x, y, 0.03]).reverse(), [0, 0, 1], [[-0.075, 0], [-0.075, 0.07], [-0.05, 0.1], [0.05, 0.1], [0.075, 0.07], [0.075, -0.02]], { closed: true }), {});
  p.add('plum', molding(loop(-0.02).map(([x, y]): V3 => [x, y, 0.03]).reverse(), [0, 0, 1], [[-0.02, -0.02], [-0.02, 0.02], [0, 0.03], [0.02, 0.02], [0.02, -0.02]], { closed: true }), {});
  for (const s of [-1, 1]) for (let y = 1.1; y < 3.4; y += 0.55) p.add('stainless', hexBolt(0.012).translate(s * (w / 2 - m + 0.05), y, 0.13), {});
  // Two slim bars across it, and the pane.
  for (const y of [1.75, 2.58]) p.add('pearlCool', box(w - 2 * m, 0.045, 0.03, 0.01).translate(0, y, 0.035), {});
  const M = run.matrix.clone().multiply(moved(x0 + w / 2)); p.place(b, M);
  b.derive(FROSTED, 'steel', () => frostedView({ at: [(run.at(x0 + w / 2, 0, 0))[2], 2.0], scale: 1.5, ring: [1.18, 0.25], level: power }));
  b.geo(FROSTED, new THREE.PlaneGeometry(w - 2 * m + 0.02, y1 - y0 + 0.02).translate(0, (y0 + y1) / 2, 0.012).applyMatrix4(M), { nativeUV: true, castShadow: false, batch: 'glass' });
}

/** Where the arch stands out from the wall at the floor, and its top. */
export const ARCH = { top: 3.42, wide: 0.15, deep: 0.15 } as const;
/** A rounded arch of pearl round ink padding, a white main and a thread of gold running over it, and its own low lamp. */
function alcove(left: number, right: number): Part {
  const p = new Part(), H = CORNICE[0], { top, wide, deep } = ARCH, F: V3 = [0, 0, 1], R = 0.62;
  const loop = (off: number, r = R): V3[] => rounded([[-left + off, 0], [-left + off, top - off], [right - off, top - off], [right - off, 0]], [0, Math.max(0.05, r - off), Math.max(0.05, r - off), 0], 9).map(([x, y]): V3 => [x, y, 0]);
  p.add('black', box(left + right, H, 0.02, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate((right - left) / 2, H / 2, 0.004), { shade: 0.8 });
  // Above the arch: pearl, cut round it.
  const outer = loop(0.02).filter(([, y]) => y > 1.2).map(([x, y]): V2 => [x, y]);
  p.add('pearl', plate([[-left, 1.2], ...outer, [right, 1.2], [right, H], [-left, H]], 0.03, { c: 0.004 }).translate(0, 0, 0.036), { slide: true });
  pad(p, loop(wide - 0.03).map(([x, y]): V2 => [x, y]), 0.5);
  // The base inside it, plum, a finger proud of the padding.
  p.add('plum', box(left + right - 2 * wide, 0.52, 0.07, 0.014, { open: ['-z', '-y', '+x', '-x'] }).translate((right - left) / 2, 0.26, 0.035), {});
  // The frame: a rolled pearl casting with a plum bead on its inner lip.
  const mid = loop(wide / 2), h = wide / 2, roll = Array.from({ length: 6 }, (_, i): V2 => { const a = Math.PI / 2 * i / 5; return [h - 0.05 + Math.cos(a) * 0.05, deep - 0.05 + Math.sin(a) * 0.05]; });
  const sec: V2[] = [[h, 0], ...roll, ...roll.map(([x, y]): V2 => [-x, y]).reverse(), [-h, 0]];
  p.add('pearl', molding(mid, F, sec, { caps: false, shade: sec.map((_, i) => i === 0 || i >= sec.length - 2 ? 0.55 : 1) }), {});
  const bead = Array.from({ length: 7 }, (_, i): V2 => { const a = Math.PI * i / 6; return [-Math.cos(a) * 0.02, Math.sin(a) * 0.02]; });
  p.add('plum', molding(loop(wide + 0.004), F, bead, { caps: false }).translate(0, 0, deep - 0.055), {});
  for (const x of [-left + h, right - h]) p.add('plum', box(wide + 0.02, 0.14, 0.03, 0.01, { open: ['-z', '-y'] }).translate(x, 0.07, deep + 0.012), {});
  for (const x of [-left + h, right - h]) for (let y = 0.5; y < 2.7; y += 0.72) p.add('stainless', hexBolt(0.012).translate(x, y, deep), {});
  // Inside the arch, plumbing: a white main and a gold line run up one side, over, and down the other, clipped to the padding.
  const run = (off: number, z: number) => loop(wide + off, R).filter(([, y]) => y > 0.01).map(([x, y]): V3 => [x, Math.max(0.5, y), z]);
  const pipe = run(0.085, 0.085).filter((_, i, all) => i === 0 || i === all.length - 1 || i % 2 === 1), gold = run(0.165, 0.07).filter((_, i, all) => i === 0 || i === all.length - 1 || i % 2 === 1);
  coolantMain(p, [[-left + wide + 0.085, 0.5, 0.085], ...pipe.slice(1, -1), [right - wide - 0.085, 0.5, 0.085]], 0.032, { every: 1.1, wall: { toward: [0, 0, -1], reach: 0.07 } });
  goldLine(p, [[-left + wide + 0.165, 0.5, 0.07], ...gold.slice(1, -1), [right - wide - 0.165, 0.5, 0.07]], 0.013, { joints: [], clips: 0.9 });
  // A lamp in the arch's soffit, over the pillow.
  const c = (right - left) / 2, W = Math.min(1.5, left + right - 1);
  p.add('pearl', box(W, 0.07, 0.15, 0.024, { open: ['-z'] }).translate(c, top - 0.42, 0.1), {});
  p.lens(box(W - 0.12, 0.014, 0.07, 0.003).translate(c, top - 0.459, 0.12), DAY, 1.7);
  p.wash(0xdfe4ff, 0.32, W * 1.5, 2.2, c, top - 1.25, 0.075);
  return p;
}
/** Padding cut to a closed loop above y0, puffed out from its edge. */
function pad(p: Part, loop: V2[], y0: number) {
  const f = new Faces(), xs = loop.map(([x]) => x), a = Math.min(...xs), c = Math.max(...xs), arch = loop.filter(([, y]) => y > 0.6);
  const top = (x: number) => { for (let i = 1; i < arch.length; i++) { const [x0, h0] = arch[i - 1]!, [x1, h1] = arch[i]!; if (x >= x0 - 1e-6 && x <= x1 + 1e-6 && x1 > x0) return h0 + (h1 - h0) * (x - x0) / (x1 - x0); } return arch[0]![1]; };
  const cols = [0, 0.02, 0.06, 0.12, 0.2, 0.35, 0.5, 0.65, 0.8, 0.88, 0.94, 0.98, 1].map((u) => a + (c - a) * u), rows = [0, 0.04, 0.12, 0.35, 0.65, 0.88, 0.96, 1];
  const V = cols.map((x) => { const t = top(x); return rows.map((v): Vert => { const y = y0 + (t - y0) * v, edge = Math.min(x - a, c - x, y - y0, t - y); return { p: [x, y, 0.012 + 0.028 * (1 - Math.exp(-edge / 0.06))], n: [0, 0, 1], uv: [x, y], shade: 1 - 0.55 * Math.exp(-edge / 0.09) }; }); });
  for (let i = 0; i < V.length - 1; i++) for (let j = 0; j < rows.length - 1; j++) f.quad(V[i]![j]!, V[i + 1]![j]!, V[i + 1]![j + 1]!, V[i]![j + 1]!);
  p.add('inkPad', f.build(), {});
}

// ---------------------------------------------------------------- cornice and roof

/** One pearl shelf right round the room with the ship's line of light in it. The roof springs from its top. */
function cornice(b: LevelBuilder) {
  const p = new Part(), [y0, y1] = CORNICE, loop = [...WARD].reverse(), up: V3 = [0, 1, 0];
  const line = loop.map(([x, z]): V3 => [x, y0, z]), D = 0.2, h = y1 - y0;
  // Section: how far into the room, how far up.
  const sec: V2[] = [[0, 0], [0.1, 0], [0.13, 0.012], [D - 0.012, 0.06], [D, 0.08], [D, 0.108], [D - 0.012, 0.118], [D - 0.012, 0.172], [D, 0.182], [D, 0.2], [D - 0.03, 0.24], [0.06, h], [0, h]];
  p.add('pearl', molding(line, up, sec, { closed: true, shade: sec.map((_, i) => i < 3 ? 0.8 : i === 6 ? 0.6 : 1) }), {});
  // The line itself, looking into the room.
  const n = loop.length, into = loop.map((_, i): V3 => {
    const dir = (k: number) => { const [ax, az] = loop[(k + n) % n]!, [bx, bz] = loop[(k + 1 + n) % n]!, l = Math.hypot(bx - ax, bz - az); return [(bz - az) / l, -(bx - ax) / l] as const; };
    const [px, pz] = dir(i - 1), [qx, qz] = dir(i), l = Math.hypot(px + qx, pz + qz); return [(px + qx) / l, 0, (pz + qz) / l];
  });
  const half = loop.map(([x, z], i): V3 => { const m = into[i]!, [ax, az] = loop[(i + n - 1) % n]!, l = Math.hypot(x - ax, z - az), c = Math.abs((x - ax) / l * m[2] - (z - az) / l * m[0]), k = (D - 0.004) / Math.max(0.3, c); return [x + m[0] * k, y0 + 0.145, z + m[2] * k]; });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, [ax, az] = loop[i]!, [bx, bz] = loop[j]!, l = Math.hypot(bx - ax, bz - az), o: V3 = [(bz - az) / l, 0, -(bx - ax) / l]; pulseLine(p, [half[i]!, half[j]!], o, { glow: [0.3, 0.14] }); }
  p.place(b, [0, 0, 0]);
}

/** Ribs across the ward, and the wide one over the way to the theatre. */
export const RIBS = [-90, -87, -84, -78, -75, -72] as const, SPINE = [-81, 0.62] as const;
function roof(b: LevelBuilder) {
  const N = 44, p = new Part(), ts = Array.from({ length: N + 1 }, (_, i) => i / N);
  // The enamel shell the lit cloth hangs in.
  const f = new Faces(), z0 = -93, z1 = -69; let run = 0;
  for (let i = 0; i < N; i++) {
    const a = barrel(ts[i]!, 0), c = barrel(ts[i + 1]!, 0), l = Math.hypot(c.p[0] - a.p[0], c.p[1] - a.p[1]);
    for (let k = 0; k < 8; k++) { const za = z0 + (z1 - z0) * k / 8, zc = z0 + (z1 - z0) * (k + 1) / 8, v = (q: typeof a, z: number, s: number): Vert => ({ p: [q.p[0], q.p[1], z], n: [q.n[0], q.n[1], 0], uv: [s, z], shade: 0.94 }); f.quad(v(a, za, run), v(c, za, run + l), v(c, zc, run + l), v(a, zc, run)); }
    run += l;
  }
  p.add('pearl', f.build(), {});
  // The barrel's two ends.
  const end = ts.map((t): V2 => barrel(t).p), cap: V2[] = [...end].map(([x, y]): V2 => [x, y + 0.02]);
  p.add('pearlCool', plate([[-32.7, CORNICE[1] - 0.02], [-21, CORNICE[1] - 0.02], ...[...cap].reverse()], 0.02, { c: 0 }).translate(0, 0, -92.97), {});
  p.add('pearlCool', plate([[21, CORNICE[1] - 0.02], [32.7, CORNICE[1] - 0.02], ...cap.map(([x, y]): V2 => [-x, y])], 0.02, { c: 0 }).rotateY(Math.PI).translate(0, 0, -69.03), {});
  // The two cut corners rise past the cornice to meet it.
  for (const [ax, az, cx, cz] of [[-21, -70.35, -22.35, -69], [-22.35, -93, -21, -91.65]] as const) {
    const L = Math.hypot(cx - ax, cz - az), top = Array.from({ length: 9 }, (_, i): V2 => { const k = 1 - i / 8; return [L * k, barrelAt(ax + (cx - ax) * k) + 0.03]; });
    p.add('pearlCool', plate([[0, CORNICE[1] - 0.02], [L, CORNICE[1] - 0.02], ...top], 0.02, { c: 0 }).applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.atan2(cz - az, cx - ax)).setPosition(ax, 0, az)), {});
  }
  p.place(b, [0, 0, 0]);
  // Ribs. In their own space they climb from the atrium's wall, so +z runs west.
  const across = (z: number, width: number, depth: number, o: { splices?: number[] } = {}) => {
    const line = [...ts].reverse().map((t): V2 => { const q = barrel(t, 0.0).p; return [-21 - q[0], q[1]]; });
    vaultRib(line, { width, depth, socket: null, splices: o.splices }).place(b, [-21, 0, z], -Math.PI / 2);
    const s = new Part();
    // The bracket each foot stands on.
    for (const x of [-21, -32.7]) { const d = x > -25 ? -1 : 1; s.add('pearlWarm', box(0.2, 0.16, width + 0.12, 0.02).translate(x + d * 0.12, CORNICE[1] + 0.03, z), {}); for (const u of [-1, 1]) s.add('stainless', hexBolt(0.014).rotateY(d * Math.PI / 2).translate(x + d * 0.22, CORNICE[1] + 0.03, z + u * (width / 2 - 0.04)), {}); }
    s.place(b, [0, 0, 0]);
  };
  for (const z of RIBS) across(z, 0.32, 0.17, { splices: [2.4, 10.2] });
  across(SPINE[0], SPINE[1] * 2, 0.15);
  spine(b);
  // Cloth between the ribs, hemmed in pearl.
  const lines = [-93, ...RIBS.slice(0, 3), SPINE[0], ...RIBS.slice(3), -69];
  for (let i = 1; i < lines.length; i++) {
    const pad = (z: number) => z === -93 || z === -69 ? 0.42 : z === SPINE[0] ? SPINE[1] + 0.26 : 0.4;
    cloth(b, lines[i - 1]! + pad(lines[i - 1]!), lines[i]! - pad(lines[i]!));
  }
}
/** One lit panel, its corners round, its hem a pearl bead. */
function cloth(b: LevelBuilder, za: number, zc: number) {
  // Even steps along the roof's own curve.
  const fine = Array.from({ length: 241 }, (_, i) => barrel(i / 240, 0.035)), dist = [0]; for (let i = 1; i < fine.length; i++) dist.push(dist[i - 1]! + Math.hypot(fine[i]!.p[0] - fine[i - 1]!.p[0], fine[i]!.p[1] - fine[i - 1]!.p[1]));
  const total = dist.at(-1)!, at = (s: number) => { let i = 1; while (i < 240 && dist[i]! < s) i++; const k = (s - dist[i - 1]!) / (dist[i]! - dist[i - 1]!), a = fine[i - 1]!, c = fine[i]!; return { p: [a.p[0] + (c.p[0] - a.p[0]) * k, a.p[1] + (c.p[1] - a.p[1]) * k] as V2, n: a.n }; };
  const s0 = 0.78, s1 = total - 0.78, R = 0.55, m = (za + zc) / 2, w = (zc - za) / 2, L = s1 - s0;
  const cuts = [0, 0.03, 0.1, 0.2, 0.34, 0.55, ...Array.from({ length: 15 }, (_, i) => 0.55 + (L - 1.1) * (i + 1) / 16), L - 0.55, L - 0.34, L - 0.2, L - 0.1, L - 0.03, L];
  const half = (d: number) => { const e = Math.min(d, L - d); return e >= R ? w : w - R + Math.sqrt(Math.max(0, R * R - (R - e) ** 2)); };
  const vs = [-1, -0.93, -0.8, -0.55, -0.25, 0, 0.25, 0.55, 0.8, 0.93, 1], pts: V3[][] = [], lit: number[][] = [];
  for (const d of cuts) { const q = at(s0 + d), h = half(d); pts.push(vs.map((v): V3 => [q.p[0], q.p[1], m + v * h])); lit.push(vs.map((v) => { const e = Math.min(d, L - d, (1 - Math.abs(v)) * h); return 0.62 + 0.38 * (1 - Math.exp(-e / 0.42)); })); }
  putGlow(b, pts, lit, DAY, 1.2);
  const p = new Part(), ring: V3[] = [], look: V3[] = [];
  const put = (d: number, z: number) => { const q = at(s0 + d); ring.push([q.p[0], q.p[1], z]); look.push([q.n[0], q.n[1], 0]); };
  for (const d of cuts) put(d, m - half(d)); for (const d of [...cuts].reverse()) if (d > 0.001 || half(0) > 0.01) put(d, m + half(d));
  p.add('pearlWarm', molding(ring, look, [[-0.045, -0.03], [-0.045, 0.02], [-0.03, 0.034], [0.018, 0.034], [0.03, 0.02], [0.03, -0.03]], { closed: true }), {});
  // The polished floor mirrors it as a long soft bar.
  const a = at(1.4).p, c = at(total - 1.4).p; for (const z of [m - w * 0.45, m + w * 0.45]) glint(p, [a[0], a[1], z], [c[0], c[1], z], DAY, 1.5);
  p.place(b, [0, 0, 0]);
}
/** White tiles of light down the middle of the wide rib: the way to the theatre is written on the roof. */
function spine(b: LevelBuilder) {
  const p = new Part(), n = 11;
  for (let i = 0; i < n; i++) {
    const x = -31.35 + i * 0.9, y = barrelAt(x) - 0.17, lean = Math.atan2(barrelAt(x + 0.1) - barrelAt(x - 0.1), 0.2), q = new Part();
    q.add('plum', box(0.78, 0.03, 0.66, 0.01).translate(0, 0, 0), {});
    q.lens(box(0.66, 0.02, 0.54, 0.004).translate(0, -0.014, 0), 0xf4f5ff, 2.4);
    p.merge(q, x, y, SPINE[0], 0, 0, lean);
  }
  for (const s of [-1, 1]) for (let x = -31.6; x < -22; x += 1.35) p.add('stainless', hexBolt(0.013).rotateX(Math.PI / 2).translate(x, barrelAt(x) - 0.152, SPINE[0] + s * 0.5), {});
  glint(p, [-31.6, 5, SPINE[0]], [-22.2, 5, SPINE[0]], 0xf4f5ff, 4);
  p.place(b, [0, 0, 0]);
}

// ---------------------------------------------------------------- the two ways through

/** A doorway's face toward one room: a deep pearl architrave with round shoulders, and half of its plum throat. */
function portal(b: LevelBuilder, side: 1 | -1, z: number, w: number) {
  const p = new Part(), F: V3 = [0, 0, 1], J = 0.29, x = w / 2 - 0.04, y = DOOR_H - 0.04, R = 0.34, D = 0.6, wall = 0.3;
  const loop = (g: number): V3[] => rounded([[-x - g, 0], [-x - g, y + g], [x + g, y + g], [x + g, 0]], [0, R + g, R + g, 0], 9).map(([a, c]): V3 => [a, c, 0]);
  // Across it: 0 at the opening, J at its outer edge. Up it: out from the partition's middle.
  const sec: V2[] = [[-0.0, 0.0], [0, D - 0.12], [0.02, D - 0.05], [0.07, D - 0.01], [0.1, D], [J - 0.05, D], [J - 0.012, D - 0.014], [J, D - 0.05], [J, wall - 0.02]];
  p.add('plum', molding(loop(0), F, [[0, 0], [0, D - 0.13], [0.05, D - 0.13], [0.05, 0]], { caps: false }), {});
  p.add('pearl', molding(loop(0.004), F, [[0, D - 0.14], ...sec.slice(2), [J, wall - 0.02], [0.06, wall - 0.02]], { caps: false }), {});
  // The wall behind the frame's round shoulders.
  for (const s of [-1, 1]) p.add('pearl', box(0.44, 0.44, 0.34, 0.004, { open: ['-z'] }).translate(s * (x + J - 0.2), y + J - 0.2, 0.17), {});
  // Screws up the face.
  for (const s of [-1, 1]) for (let h = 0.4; h < y - 0.4; h += 0.78) p.add('stainless', hexBolt(0.013).translate(s * (x + 0.17), h, D), {});
  for (let h = -w / 2 + 0.6; h < w / 2 - 0.5; h += 0.86) p.add('stainless', hexBolt(0.013).translate(h, y + 0.17, D), {});
  for (const s of [-1, 1]) p.add('plum', box(J - 0.03, 0.16, 0.03, 0.01, { open: ['-z', '-y'] }).translate(s * (x + J / 2 + 0.02), 0.08, D + 0.012), {});
  p.lens(box(w * 0.5, 0.012, 0.09, 0.003).translate(0, y - 0.002, D - 0.32), DAY, side > 0 ? 1.5 : 0.8);
  p.place(b, [WALL, 0, z], side * Math.PI / 2);
}

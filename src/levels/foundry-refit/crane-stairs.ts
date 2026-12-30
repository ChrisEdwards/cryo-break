// The way up to the crane: two flights in an open steel frame, set into the hall's wall and in full view of the floor.
// Drawn in the recess's own frame (x runs along the wall, +z into the hall, y from the hall's floor).
import type { LevelBuilder, V3 } from '../../game/level';
import { fringe, rime } from '../kit/ice';
import { Part, hash } from '../kit/paint';
import { barX, barY, box, Faces, plate, rod, tube, turn, type V2 } from '../kit/shape';
import { Quaternion, Vector3 } from 'three';
import { armoured, bolt } from './crane-cab-gear';
import { bent } from './soft-shapes';
import { foundryFlood } from '../kit/foundry-fittings';
import { stairPoint as stair, stairYaw } from './layout';

const { PI, sin, cos, atan2, hypot, round } = Math;
const LOW = 2, MID = 10.2, HIGH = 18.4, RUN = 13.7, RISE = 8.2, STEPS = 46, HALF = 8.44;
const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c = 0.006) =>
  box(x1 - x0, y1 - y0, z1 - z0, c).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** Sections as [z, y] for `barX`, [x, z] for `barY`. */
const ibeam = (w: number, h: number, t: number): V2[] => [
  [-w / 2, h / 2], [-w / 2, h / 2 - t], [-t / 2, h / 2 - t], [-t / 2, -h / 2 + t], [-w / 2, -h / 2 + t], [-w / 2, -h / 2],
  [w / 2, -h / 2], [w / 2, -h / 2 + t], [t / 2, -h / 2 + t], [t / 2, h / 2 - t], [w / 2, h / 2 - t], [w / 2, h / 2],
];
const angle = (w: number, t: number): V2[] => [[0, 0], [0, -w], [t, -w], [t, -t], [w, -t], [w, 0]];

/** Open grating seen from a stride away: bearing bars across, twisted rods between, a bound edge. */
function tread(p: Part, wide: number, deep: number, k: number) {
  const n = 7;
  for (let i = 0; i < n; i++) p.add('galv', box(wide, 0.03, 0.0055, 0).translate(0, -0.018, deep * ((i + 0.75) / (n + 0.4) - 0.5) + 0.012), { shadow: false, wear: 1.6, shade: 0.75 });
  for (let i = 0; i < 13; i++) p.add('galv', box(0.007, 0.007, deep - 0.02, 0).translate(wide * ((i + 0.5) / 13 - 0.5), -0.007, 0), { shadow: false, wear: 1.6, shade: 0.85 });
  // The nosing: a chequered strip, polished by boots down the middle.
  p.add('galv', box(wide, 0.036, 0.052, 0.005).translate(0, -0.018, -deep / 2 + 0.026), { wear: 2, shade: 1.05 + 0.15 * hash(k) });
  for (const s of [-1, 1]) p.add('galvDark', box(0.008, 0.062, deep, 0.002).translate((s * wide) / 2, -0.031, 0), { shadow: false, wear: 1.5 });
}

/** Rails along one side: a round top rail, two below it, and posts that stand on the stringer. */
function rails(p: Part, a: V3, c: V3, o: { posts?: number; frost?: number; skipEnds?: boolean } = {}) {
  const long = hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(1, round(long / (o.posts ?? 1.3)));
  const on = (t: number, h: number): V3 => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t + h, a[2] + (c[2] - a[2]) * t];
  for (const [h, r] of [[0.98, 0.026], [0.67, 0.016], [0.36, 0.016]]) p.add('galv', tube([on(0, h), on(1, h)], r, h > 0.9 ? 12 : 8, { caps: true }), { wear: 1.7, shade: 1.05 });
  for (let i = 0; i <= n; i++) {
    const [x, y, z] = on(i / n, 0);
    p.add('galv', rod(0.022, 0.99, 10).translate(x, y - 0.01, z), { wear: 1.5, shade: 0.95 });
    p.add('galvDark', box(0.1, 0.012, 0.09, 0.003).translate(x, y + 0.004, z), { wear: 1.5 });
    for (const h of [0.36, 0.67, 0.98]) p.add('galvDark', turn([[0.029, -0.022], [0.032, -0.014], [0.032, 0.014], [0.029, 0.022]], 10).translate(x, y + h, z), { shadow: false });
  }
  if (o.frost) rime(p, on(0.02, 1.004), on(0.98, 1.004), { r: 0.017, seed: o.frost, cover: 0.62, step: 0.1 });
}

function flight(b: LevelBuilder, p: Part, dir: number, base: number, d: number, wide: number) {
  const long = hypot(RUN, RISE), pitch = dir * atan2(RISE, RUN), step = RUN / STEPS;
  const end = (s: number, off = 0) => stair((s * dir * RUN) / 2, base + ((s + 1) * RISE) / 2, d + off);
  b.ramp(end(-1), end(1), wide, null, 0.22, false, false);
  for (const s of [-1, 1]) {
    const off = s * (wide / 2 - 0.025), inset = dir === 1 && s === 1 ? 0.84 : 0;
    const a: V3 = [dir * (-RUN / 2 + inset), base + (RISE * inset) / RUN, d + off], c: V3 = [(dir * RUN) / 2, base + RISE, d + off];
    b.physics.addRail(new Vector3(...stair(...a)), new Vector3(...stair(...c)), 0.98);
    // Channel stringer, lips outward, with a dust strip and the bolts that hold each tread.
    const beam = new Part(), lip = 0.085, tall = 0.29, t = 0.013;
    const section: V2[] = [[0, -tall / 2], [lip, -tall / 2], [lip, -tall / 2 + t], [t, -tall / 2 + t], [t, tall / 2 - t], [lip, tall / 2 - t], [lip, tall / 2], [0, tall / 2]];
    beam.add('craneOrange', barX(s > 0 ? section : section.map(([z, y]): V2 => [-z, y]).reverse(), long).translate(-long / 2, 0, 0), { slide: true, wear: 1.3, shade: 0.7 });
    for (let j = 0; j < 9; j++) {
      const x = long * ((j + 0.5) / 9 - 0.5);
      beam.decal({ kind: j % 3 ? 'rust' : 'drip', w: 1.5, h: 0.24, seed: j + round(base) + s, strength: 0.75 }, x, 0, s * (t + 0.0015), s > 0 ? 0 : PI);
      if (j) beam.add('dispatchSteel', box(0.02, tall - 0.03, lip - 0.012, 0).translate(x - long / 18, 0, s * lip * 0.52), { shade: 1.2, shadow: false });
    }
    p.merge(beam, 0, base + RISE / 2 - 0.075, d + s * (wide / 2 - 0.012), 0, 0, pitch);
    rails(p, a, c, { posts: 1.37, frost: s * 3 + round(base) });
    for (let i = 0; i < STEPS; i++) {
      const x = dir * ((i + 0.5) * step - RUN / 2), y = base + ((i + 1) * RISE) / STEPS;
      for (const e of [-0.07, 0.07]) p.add('railSteel', rod(0.011, 0.012, 6).rotateX((s * PI) / 2).translate(x + e, y - 0.035, d + s * (wide / 2 + 0.001)), { shadow: false });
    }
  }
  for (let i = 0; i < STEPS; i++) {
    const one = new Part();
    tread(one, wide - 0.05, step - 0.028, i + base);
    p.merge(one, dir * ((i + 0.5) * step - RUN / 2), base + ((i + 1) * RISE) / STEPS, d, (dir * PI) / 2);
  }
}

/** The hall's own pale block behind the frame, smoked from the foot up and streaked from the joints down. */
function backWall(p: Part) {
  const posts = [-HALF, -5.05, -1.68, 1.68, 5.05, HALF], z = -3.8;
  const smoke = (x: number, y: number) => {
    const low = Math.max(0, 1 - (y - 1.5) / (7 + 1.7 * sin(x * 0.9) + 0.9 * sin(x * 2.7 + 1))), high = Math.max(0, (y - 16.8) / 5);
    return (0.5 + 0.06 * sin(x * 1.3 + y * 0.6)) * (1 - 0.86 * low ** 0.62) * (1 - 0.6 * high);
  };
  for (let i = 1; i < posts.length; i++) {
    const x0 = posts[i - 1] + 0.12, x1 = posts[i] - 0.12, sheet = new Faces(), n = 6, m = 34;
    const v = (a: number, c: number) => {
      const x = x0 + ((x1 - x0) * a) / n, y = 1.5 + (20 * c) / m;
      return { p: [x, y, z] as V3, n: [0, 0, 1] as V3, uv: [x + i * 7.2, y] as V2, shade: smoke(x, y), wear: 0 };
    };
    for (let a = 0; a < n; a++) for (let c = 0; c < m; c++) sheet.quad(v(a, c), v(a + 1, c), v(a + 1, c + 1), v(a, c + 1));
    p.add('hallScorched', sheet.build(), { shadow: false });
    for (const [y, k] of [[17.6, 0], [9.4, 3]]) p.decal({ kind: 'drip', w: x1 - x0 - 0.2, h: 5, seed: i + k, strength: 1, color: 0x17120e }, (x0 + x1) / 2, y - 2.5, z + 0.004);
    p.decal({ kind: 'rust', w: 1.4, h: 3.2, seed: i * 2, strength: 1, color: 0x34190c }, x0 + 0.75, 16, z + 0.006);
  }
  for (const x of posts) {
    p.add('dispatchSteel', slab(x - 0.13, x + 0.13, 1.5, 21.5, z - 0.02, z + 0.03), { shade: 0.95, wear: 1.5, shadow: false });
    p.add('hullBlack', slab(x - 0.05, x + 0.05, 1.5, 21.5, z + 0.03, z + 0.12), { wear: 1.4, shadow: false });
    for (let y = 2.4; y < 21; y += 1.1) for (const s of [-1, 1]) p.add('railSteel', rod(0.019, 0.014, 6).rotateX(PI / 2).translate(x + s * 0.09, y, z + 0.03), { shadow: false });
  }
  for (const y of [5.9, 14.1]) p.add('hullBlack', slab(-HALF, HALF, y - 0.06, y + 0.06, z, z + 0.05), { shadow: false });
  // Side cheeks: ribbed plate, darker.
  for (const s of [-1, 1]) {
    p.add('dispatchSteel', slab(s * 8.345 - 0.02, s * 8.345 + 0.02, 1.52, 21.48, z, 0.06), { shade: 0.8, slide: true, shadow: false });
    for (const y of [3.6, 6.1, 8.6, 11.9, 14.4, 16.9, 19.9]) p.add('hullBlack', slab(s * 8.3 - 0.045, s * 8.3 + 0.045, y - 0.05, y + 0.05, z, 0.04), { shadow: false });
  }
}

function frame(p: Part) {
  // Columns: rolled sections with their feet bolted down and a cleat at every beam.
  for (const u of [-8.2, -6.78, 0, 6.78, 8.2]) for (const d of [0.2, -3.58]) {
    if (u === -6.78 && d > 0) continue;
    p.add('craneOrange', barY(ibeam(0.2, 0.2, 0.016), 19.4).translate(u, LOW, d), { slide: true, wear: 1.3, shade: d > 0 ? 0.62 : 0.5 });
    p.add('dispatchSteel', box(0.42, 0.03, 0.42, 0.006).translate(u, LOW + 0.015, d), { wear: 1.6, shade: 1.2 });
    for (const x of [-0.15, 0.15]) for (const z of [-0.15, 0.15]) bolt(p, 0.019, u + x, LOW + 0.03, d + z);
    for (const s of [-1, 1]) p.add('craneOrange', plate([[0, 0], [0.13, 0], [0, 0.26]], 0.012, { back: true, c: 0.002 }).rotateY(s > 0 ? 0 : PI).translate(u + s * 0.1, LOW + 0.03, d + s * 0.006), { wear: 1.4 });
    for (let k = 0; k < 4; k++) p.decal({ kind: k % 2 ? 'drip' : 'rust', w: 0.17, h: 2.4, seed: k + round(u * 3), strength: 0.8 }, u, 4 + k * 4.6, d + 0.1015);
  }
  for (const y of [MID, HIGH]) {
    for (const u of [-8.2, -6.78, 0, 6.78, 8.2]) p.add('dispatchSteel', barX(ibeam(0.14, 0.24, 0.014), 3.56).translate(-1.78, 0, 0).rotateY(PI / 2).translate(u, y - 0.34, -1.69), { wear: 1.5, shade: 1.25 });
    p.add('dispatchSteel', barX(ibeam(0.16, 0.3, 0.016), 16.4).translate(-8.2, y - 0.34, -3.58), { wear: 1.5, shade: 1.25 });
  }
  // The front beam at the turn, the full width of the opening.
  p.add('dispatchSteel', barX(ibeam(0.18, 0.4, 0.018), 16.4).translate(-8.2, MID - 0.31, 0.2), { wear: 1.6, shade: 1.45, slide: true });
  for (const u of [-8.2, 0, 6.78, 8.2]) {
    p.add('craneOrange', box(0.44, 0.5, 0.016, 0.004).translate(u, MID - 0.31, 0.312), { wear: 1.5 });
    for (const x of [-0.16, 0, 0.16]) for (const y of [-0.18, 0, 0.18]) p.add('railSteel', rod(0.018, 0.018, 6).rotateX(PI / 2).translate(u + x, MID - 0.31 + y, 0.32), { shadow: false });
  }
  // Cross-bracing in angle, lapped on a plate in the middle.
  for (const u of [-3.39, 3.39]) for (const y of [(LOW + MID) / 2, (MID + HIGH) / 2]) {
    const l = hypot(6.5, 7.6), a = atan2(7.6, 6.5);
    for (const s of [-1, 1]) p.add('dispatchSteel', barX(angle(0.09, 0.011), l).translate(-l / 2, 0, 0).rotateZ(s * a).translate(u, y, -3.52 + s * 0.03), { wear: 1.5, shade: 1.5 });
    p.add('dispatchSteel', box(0.42, 0.42, 0.014, 0.003).rotateZ(PI / 4).translate(u, y, -3.4), { wear: 1.5, shade: 1.6 });
    for (const x of [-0.12, 0.12]) for (const v of [-0.12, 0.12]) p.add('railSteel', rod(0.016, 0.016, 6).rotateX(PI / 2).translate(u + x, y + v, -3.393), { shadow: false });
  }
}

/** A grated platform with a channel edge and a kick plate; solid underfoot. */
function platform(b: LevelBuilder, p: Part, x0: number, x1: number, z0: number, z1: number, y: number) {
  const mid = stair((x0 + x1) / 2, y - 0.13, (z0 + z1) / 2);
  b.physics.addStaticBox(new Vector3(...mid), new Vector3((x1 - x0) / 2, 0.13, (z1 - z0) / 2), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), stairYaw));
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const n = Math.ceil(w / 0.045), m = Math.ceil(d / 0.1);
  for (let i = 1; i < n; i++) p.add('galv', box(0.0065, 0.034, d - 0.06, 0).translate(x0 + (w * i) / n, y - 0.019, cz), { shadow: false, wear: 1.5, shade: 0.72 });
  for (let i = 1; i < m; i++) p.add('galv', box(w - 0.06, 0.009, 0.007, 0).translate(cx, y - 0.008, z0 + (d * i) / m), { shadow: false, wear: 1.5, shade: 0.85 });
  for (const z of [z0, z1]) p.add('dispatchSteel', slab(x0, x1, y - 0.2, y + 0.002, z - 0.012, z + 0.012, 0.004), { wear: 1.6, shade: 1.3 });
  for (const x of [x0, x1]) p.add('dispatchSteel', slab(x - 0.012, x + 0.012, y - 0.2, y + 0.002, z0, z1, 0.004), { wear: 1.6, shade: 1.3 });
  for (let x = x0 + 0.9; x < x1 - 0.3; x += 1.4) p.add('dispatchSteel', slab(x - 0.03, x + 0.03, y - 0.17, y - 0.04, z0, z1, 0.004), { shade: 1.1, shadow: false });
  }

function hoseReel(p: Part, x: number, y: number, z: number) {
  const r = new Part();
  for (const s of [-1, 1]) {
    r.add('craneOrange', turn([[0.1, -0.012], [0.5, -0.012], [0.52, 0], [0.5, 0.012], [0.1, 0.012]], 36).rotateX(PI / 2).translate(0, 0, s * 0.24), { wear: 1.4 });
    for (let i = 0; i < 6; i++) r.add('dispatchSteel', box(0.44, 0.035, 0.012, 0.002).translate(0.28, 0, 0).rotateZ((i * PI) / 3).translate(0, 0, s * 0.262), { wear: 1.5, shade: 1.4 });
    r.add('dispatchSteel', plate([[-0.3, 0.75], [0.3, 0.75], [0.08, -0.1], [-0.08, -0.1]], 0.016, { back: true, c: 0.003 }).translate(0, 0, s * 0.33), { shade: 1.4, wear: 1.5 });
  }
  for (let i = 0; i < 7; i++) for (const lay of [0, 1]) r.add('rubber', turn([[0.33 + lay * 0.055, -0.029], [0.36 + lay * 0.055, 0], [0.33 + lay * 0.055, 0.029]], 30, { soft: true }).rotateX(PI / 2).translate(0, 0, -0.19 + i * 0.0625 + lay * 0.015), { shade: 1.6 });
  r.add('rubber', tube(bent([[0.4, 0, 0.1], [0.42, -0.5, 0.1], [0.3, -0.85, 0.12], [0.34, -1.02, 0.12]], 0.2), 0.028, 9), { shade: 1.6 });
  r.add('brass', rod(0.034, 0.13, 12).rotateZ(PI).translate(0.34, -1.0, 0.12));
  r.add('railSteel', rod(0.045, 0.74, 14).rotateX(PI / 2).translate(0, 0, -0.37));
  rime(r, [-0.35, 0.5, -0.24], [0.35, 0.5, -0.24], { r: 0.02, seed: 3, cover: 0.8 });
  p.merge(r, x, y, z, PI / 2);
}

/** Webbing over a hook, the way it is left by someone who means to come back for it. */
function harness(p: Part, x: number, y: number, z: number) {
  const web = (pts: V3[], paint: 'yellow' | 'black' = 'yellow') => {
    const line = bent(pts, 0.12);
    for (let i = 1; i < line.length; i++) {
      const [a, c] = [new Vector3(...line[i - 1]), new Vector3(...line[i])], l = a.distanceTo(c);
      if (l < 0.002) continue;
      const g = box(0.045, l + 0.006, 0.005, 0).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), c.clone().sub(a).normalize()));
      p.add(paint, g.translate(x + (a.x + c.x) / 2, y + (a.y + c.y) / 2, z + (a.z + c.z) / 2), { shadow: false, shade: 0.8 });
    }
  };
  p.add('railSteel', tube(bent([[x, y + 0.3, z], [x, y + 0.05, z], [x + 0.05, y - 0.02, z], [x + 0.08, y + 0.05, z]], 0.04), 0.012, 8));
  for (const s of [-1, 1]) {
    web([[0, 0, 0.01], [s * 0.17, -0.25, 0.03 * s], [s * 0.09, -0.55, 0.02], [s * 0.19, -0.82, 0], [s * 0.2, -1.12, 0.02 * s], [s * 0.05, -1.2, 0], [s * 0.04, -0.85, 0.02]]);
    p.add('railSteel', box(0.07, 0.05, 0.014, 0.004).translate(x + s * 0.12, y - 0.42, z + 0.03));
  }
  web([[-0.18, -0.5, 0.02], [0, -0.56, 0.03], [0.18, -0.5, 0.02]], 'black');
  web([[-0.21, -0.86, 0.01], [0, -0.92, 0.04], [0.21, -0.86, 0.01]], 'black');
  p.add('rubber', tube(bent([[x + 0.03, y - 0.5, z + 0.05], [x + 0.12, y - 1.1, z + 0.08], [x + 0.02, y - 1.45, z + 0.06], [x - 0.08, y - 1.2, z + 0.05]], 0.15), 0.011, 7), { shade: 2 });
}

function ropeCoil(p: Part, x: number, y: number, z: number) {
  for (let i = 0; i < 9; i++) {
    const r = 0.36 + 0.05 * (i % 3) + 0.03 * hash(i), h = 0.03 + Math.floor(i / 3) * 0.042;
    p.add('jacket', tube(Array.from({ length: 33 }, (_, j): V3 => {
      const a = (j / 32) * PI * 2 + i, w = 1 + 0.05 * sin(a * 3 + i * 2);
      return [x + r * w * 1.25 * cos(a), y + h + 0.012 * sin(a * 2 + i), z + r * w * 0.8 * sin(a)];
    }), 0.021, 7), { shade: 0.8 + 0.15 * hash(i, 2), shadow: false });
  }
  p.add('jacket', tube(bent([[x + 0.4, y + 0.04, z + 0.2], [x + 0.9, y + 0.024, z + 0.3], [x + 1.15, y + 0.024, z], [x + 1.6, y + 0.024, z + 0.2]], 0.2), 0.021, 7), { shade: 0.8, shadow: false });
}

function greaseDrum(p: Part, x: number, y: number, z: number) {
  const r = 0.36, h = 1.05;
  p.add('dispatchSteel', turn([[0, 0], [r, 0], [r + 0.012, 0.012], [r, 0.03], [r, 0.33], [r + 0.017, 0.345], [r + 0.017, 0.365], [r, 0.38], [r, 0.68], [r + 0.017, 0.695], [r + 0.017, 0.715], [r, 0.73], [r, h - 0.02], [r + 0.014, h], [r - 0.012, h + 0.004], [r - 0.02, h - 0.02], [0, h - 0.02]], 36).translate(x, y, z), { wear: 1.8, shade: 1.5 });
  p.add('dispatchSteel', turn([[0.13, 0], [0.13, 0.05], [0.06, 0.09], [0.06, 0.34], [0.045, 0.36], [0, 0.36]], 22).translate(x, y + h - 0.02, z), { wear: 1.6, shade: 1.8 });
  p.add('railSteel', tube(bent([[x, y + h + 0.36, z], [x, y + h + 0.44, z], [x + 0.5, y + h + 0.52, z + 0.1]], 0.05), 0.014, 8));
  p.add('rubber', tube(bent([[x - 0.05, y + h + 0.2, z], [x - 0.42, y + h + 0.24, z + 0.1], [x - 0.5, y + 0.5, z + 0.22], [x - 0.36, y + 0.2, z + 0.3]], 0.2), 0.016, 8), { shade: 1.8 });
  p.decal({ kind: 'stencil', text: 'GREASE', size: 0.13, color: 0xd8cfbb, worn: 0.3 }, x, y + 0.54, z + r + 0.02);
  p.decal({ kind: 'drip', w: 0.4, h: 0.6, seed: 4, strength: 0.9 }, x + 0.05, y + 0.6, z + r + 0.022);
}

/** Amber bulkhead lamp in its guard. The one by the harness has gone out. */
function bulkhead(p: Part, x: number, y: number, z: number, lit: boolean) {
  const q = new Part();
  q.add('hullBlack', box(0.36, 0.46, 0.09, 0.02).translate(0, 0, 0.045), { wear: 1.5 });
  if (lit) q.lens(box(0.25, 0.34, 0.1, 0.035).translate(0, 0, 0.12), 0xffa23c, 2.2);
  else q.add('rubberGrey', box(0.25, 0.34, 0.1, 0.035).translate(0, 0, 0.12), { shade: 0.8 });
  for (const h of [-0.12, 0, 0.12]) q.add('steelDark', tube([[-0.17, h, 0.06], [-0.16, h, 0.2], [0.16, h, 0.2], [0.17, h, 0.06]], 0.009, 6));
  for (const v of [-0.08, 0.08]) q.add('steelDark', tube([[v, -0.21, 0.06], [v, -0.2, 0.2], [v, 0.2, 0.2], [v, 0.21, 0.06]], 0.009, 6));
  q.add('galvDark', rod(0.016, 0.6, 8).translate(0.1, 0.22, 0.03));
  if (lit) q.wash(0xff9a3a, 0.5, 2.1, 2.6, 0, -0.2, 0.012);
  p.merge(q, x, y, z);
}

export function craneStairs(b: LevelBuilder) {
  const p = new Part(), quiet = new Part();
  const solid = (u: number, y: number, d: number, w: number, h: number, t: number) =>
    b.physics.addStaticBox(new Vector3(...stair(u, y, d)), new Vector3(w / 2, h / 2, t / 2), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), stairYaw));
  // The enclosure's walls stop players and light.
  solid(0, 11.5, -3.9, 17.2, 20, 0.12);
  p.add('hullBlack', box(17.2, 20, 0.06, 0).translate(0, 11.5, -3.93));
  for (const s of [-1, 1]) {
    solid(8.51 * s, 11.5, -1.75, 0.14, 20, 4.5);
    p.add('hullBlack', box(0.08, 20, 4.5, 0).translate(8.54 * s, 11.5, -1.75));
  }
  solid(0, 21.5, -1.8, 17.2, 0.18, 4);
  p.add('hullBlack', box(17.2, 0.18, 4, 0).translate(0, 21.5, -1.8));
  backWall(quiet);
  frame(p);
  flight(b, p, 1, LOW, -2.87, 1.92);
  flight(b, p, -1, MID, -0.85, 1.94);
  // Landings where they always were; the floor inside the cage is new. Without it a jump off the flight fell out of the hall.
  platform(b, p, -8.55, -6.75, -3.83, 1.19, LOW);
  platform(b, p, -6.75, 8.4, -3.83, 0.1, LOW - 0.02);
  platform(b, p, 6.83, 8.42, -3.83, 0.13, MID);
  platform(b, p, -8.55, -6.75, -3.83, 4.05, HIGH);
  platform(b, p, -6.72, -6.3, 0.34, 2.5, HIGH);
  // A ledge along the frame at the turn, for whoever greased the sheaves.
  platform(b, p, -8.1, 0.1, -1.05, 0.08, MID);
  const rail = (a: V3, c: V3, frost = 0, seen: [V3, V3] = [a, c]) => { b.physics.addRail(new Vector3(...stair(...a)), new Vector3(...stair(...c)), 0.98); rails(p, ...seen, { frost }); };
  rail([6.85, MID, 0.095], [8.4, MID, 0.095], 7, [[6.92, MID, 0.045], [8.07, MID, 0.045]]);
  rail([-8.4, HIGH, -1.79], [-6.85, HIGH, -1.79]);
  // (The width between these two is what lets a runner swing onto the track: 45 cm less cost 6 crossings in 20.)
  for (const u of [-8.45, -6.35]) rail([u, HIGH, 0.18], [u, HIGH, 2.44], 4);
  rail([-8.05, MID, 0.04], [0.06, MID, 0.04], 9);
  // The cage at the foot, too tall to jump from the hall.
  b.physics.addRail(new Vector3(...stair(-6.18, LOW, 0.15)), new Vector3(...stair(8.46, LOW, 0.15)), 3.4);
  for (let i = 0; i <= 97; i++) p.add('galvDark', rod(0.0165, 3.32, 7).translate(-6.15 + i * 0.15, LOW + 0.05, 0.15), { wear: 1.5, shade: 0.75, shadow: false });
  for (const y of [LOW + 0.1, LOW + 1.75, LOW + 3.38]) p.add('galvDark', slab(-6.18, 8.42, y - 0.03, y + 0.03, 0.125, 0.175, 0.008), { wear: 1.6, shade: 0.9 });
  for (const u of [-6.18, -2.5, 1.2, 4.9, 8.4]) p.add('galvDark', slab(u - 0.04, u + 0.04, LOW, LOW + 3.44, 0.11, 0.19, 0.01), { wear: 1.5, shade: 1.1 });

  // The track rests on the frame here: an arm from each front column to the girder, with a knee under it.
  const arms = new Part();
  for (const u of [0, 6.78]) {
    const [x, , z] = stair(u, 0, 0.2), dx = -52 - x, dz = -30 - z, far = hypot(dx, dz), l = far - 32.02, yaw = -atan2(dz, dx);
    const arm = new Part();
    arm.add('dispatchSteel', barX(ibeam(0.2, 0.34, 0.018), l), { wear: 1.5, shade: 1.3 });
    arm.add('dispatchSteel', barX(ibeam(0.12, 0.12, 0.012), hypot(l - 0.15, 1.1)).rotateZ(atan2(1.1, l - 0.15)).translate(0.1, -1.3, 0), { wear: 1.5, shade: 1.2 });
    arm.add('craneOrange', box(0.02, 0.56, 0.36, 0.004).translate(0.115, -0.02, 0), { wear: 1.5 });
    for (const y of [-0.2, 0.18]) for (const c of [-0.12, 0.12]) arm.add('railSteel', rod(0.018, 0.02, 6).rotateZ(-PI / 2).translate(0.126, y, c), { shadow: false });
    arms.merge(arm, x, 17.72, z, yaw);
  }
  arms.place(b, [0, 0, 0], 0, { shadow: false });

  ropeCoil(quiet, -5.6, MID, -0.5);
  harness(quiet, -7.35, 16.9, 0.02);
  hoseReel(quiet, 8.0, 13.0, -1.9);
  greaseDrum(quiet, 6.2, LOW - 0.02, -0.7);
  greaseDrum(quiet, 7.1, LOW - 0.02, -0.95);
  for (const [u, y, d] of [[-8.2, 5.7, 0.33], [8.2, 16.4, 0.33], [-6.78, 13.2, -3.44], [6.78, 7.4, -3.44]] as const) bulkhead(quiet, u, y, d, u !== -6.78);
  // The lamps' feed climbs the frame in clips.
  armoured(quiet, bent([[8.2, 2.2, -3.3], [8.2, 9.6, -3.3], [8.2, 12.8, -3.32], [8.2, 21, -3.3]], 0.3), 0.026);
  for (let y = 3; y < 21; y += 1.6) quiet.add('galvDark', box(0.05, 0.04, 0.12, 0.004).translate(8.24, y, -3.3));
  // Melt off the crane's track found the frame, and froze where it fell.
  fringe(quiet, [1.6, MID - 0.52, 0.27], [6.5, MID - 0.52, 0.27], { max: 0.62, seed: 5, density: 9, cover: 0.62 });
  fringe(quiet, [-7.9, MID - 0.21, 0.08], [-4.2, MID - 0.21, 0.08], { max: 0.34, seed: 8, density: 8, cover: 0.5 });
  fringe(quiet, [6.9, MID - 0.21, 0.13], [8.3, MID - 0.21, 0.13], { max: 0.5, seed: 2, density: 9, cover: 0.7 });
  fringe(quiet, [-8.3, HIGH - 0.21, 0.4], [-8.3, HIGH - 0.21, 3.8], { max: 0.4, seed: 6, density: 8, cover: 0.6 });
  rime(quiet, [-8, MID - 0.1, 0.29], [8, MID - 0.1, 0.29], { r: 0.02, seed: 6, cover: 0.6, step: 0.12 });
  // One work flood on the hall's frame throws the whole stair's shadow on the wall behind it.
  const from: V3 = [-10.3, 15.6, 4.7], to: V3 = [1.4, 8.4, -3.7];
  quiet.merge(foundryFlood(0.4), ...from, atan2(to[0] - from[0], to[2] - from[2]));
  for (const s of [-1, 1]) quiet.add('dispatchSteel', tube([[from[0] + s * 0.3, from[1] - 0.6, from[2]], [from[0] + s * 0.75, from[1] - 0.5, from[2] - 3.6]], 0.045, 8), { shade: 1.3 });
  quiet.add('dispatchSteel', tube([[from[0], from[1] - 0.6, from[2] - 0.1], [from[0], from[1] - 2.3, from[2] - 3.5]], 0.045, 8), { shade: 1.3 });
  quiet.add('dispatchSteel', slab(from[0] - 0.42, from[0] + 0.42, from[1] - 0.68, from[1] - 0.6, from[2] - 0.25, from[2] + 0.2), { shade: 1.3, wear: 1.5 });
  const eye = new Vector3(...stair(from[0] + 0.35, from[1] - 0.1, from[2] - 0.2)), way = new Vector3(...stair(...to)).sub(eye).normalize();
  b.lamp(eye.toArray(), 0xe6efff, 1350, 26, { spot: { dir: way.toArray(), angle: 0.52, len: 24, beam: 0.05 } });
  const [ox, oy, oz] = stair(0, 0, 0);
  p.place(b, [ox, oy, oz], stairYaw);
  quiet.place(b, [ox, oy, oz], stairYaw, { shadow: false });
}

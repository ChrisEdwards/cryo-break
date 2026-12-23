// The Heart's drum: padded wall and dome on twelve ring frames, the pipes and fans that keep it alive, and the banks of
// grow panels. A machine for making a garden.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh } from '../shared/blockout';
import { quads } from '../shared/blockout-round';
import { day } from './heart-bounce';
import { bar, beam, dress, front, mover, pillow, stitches, stud } from './heart-kit';
import {
  ARRIVAL, BLOCK_TOP, COLLAR, collarEdge, CORRIDOR, domeAt, domeY, drumAt, GROUND, GROW_PANELS, HEART_CENTER, HEART_PLAN, HEART_TOP, inDrum, MAIN, RIBS,
  THROAT, WAKE_TERRACE, WEST_TERRACE, WIRES,
} from './heart-layout';
import { controlBox, manway } from '../kit/machines';
import { mount } from '../kit/fixtures';
import { collidersOnly, hash, Part, pick, type Paint } from '../kit/paint';
import { panel, type PanelKind } from '../kit/panels';
import { box, Faces, plate, rod, tube, turn, unit, type V2 } from '../kit/shape';
import { GARDEN_PORTAL } from './tower-layout';

const STEEL: Paint = 'aluminium', BEAM: Paint = 'galv', FRAME: Paint = 'galvDark';
const N = RIBS.length, span = (i: number): [number, number] => [RIBS[i]!, i + 1 < N ? RIBS[i + 1]! : RIBS[0]! + 360];
const wrap = (d: number) => (d % 360 + 360) % 360;
/** The hatch's housing: nothing of the wall shows below its top. */
const HOUSING = GARDEN_PORTAL.top + 4.6, FLAT = 3.5;

/** The wall's face by angle, flat behind the hatch. */
export function wallAt(degrees: number, inward = 0): [number, number] {
  const d = wrap(degrees), z = HEART_PLAN.at(-1)![1];
  const [x, y] = d > 264 && d < 276 ? [HEART_CENTER[0] + (d - 270) / 6 * FLAT, z] : drumAt(1, d), [nx, , nz] = inwards(d);
  return [x + nx * inward, y + nz * inward];
}
const inwards = (degrees: number): V3 => {
  const d = wrap(degrees);
  if (d > 264 && d < 276) return [0, 0, 1];
  const [x, z] = drumAt(1, d), a = 35.2, b = 26.2;
  return unit([-(x - HEART_CENTER[0]) / a ** 2, 0, -(z - HEART_CENTER[1]) / b ** 2]);
};
const domeNormal = (r: number, d: number): V3 => {
  const e = 0.01, [ax, ay, az] = domeAt(r - e, d), [bx, by, bz] = domeAt(r + e, d), [cx, cy, cz] = domeAt(r, d - 0.5), [ex, ey, ez] = domeAt(r, d + 0.5);
  const u = [bx - ax, by - ay, bz - az], v = [ex - cx, ey - cy, ez - cz], n = unit([u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!]);
  return n[1] < 0 ? n : [-n[0], -n[1], -n[2]];
};
/** Where the wall starts to show. */
const footAt = (degrees: number) => {
  const d = wrap(degrees);
  return d > 263 && d < 277 ? HOUSING : d >= 219 && d < 263 ? ARRIVAL : d >= 160 && d < 219 ? WEST_TERRACE : d >= 98 && d < 160 ? WAKE_TERRACE : d >= 277 && d < 305 ? ARRIVAL : GROUND;
};
const wires = [...WIRES].sort((p, q) => p.from - q.from);
/** How high the service pipes run: above the vines' wire, over the top of the hatch. */
const serviceY = (degrees: number) => {
  const level = (d: number) => {
    d = wrap(d);
    if (d > 257 && d < 283) return HOUSING + 0.75;
    const w = wires.find(({ from, to }) => (d >= from - 1.5 && d <= to + 1.5) || (d + 360 >= from && d + 360 <= to));
    return w ? w.y + 1.15 : ARRIVAL + 6.7;
  };
  let sum = 0; for (let k = -3; k <= 3; k++) sum += level(degrees + k * 0.55);
  return sum / 7;
};
/** Fans in the wall. heart.ts gives each its sound. */
export const FANS = [[228, 14], [300, 13.6], [165, 11.3], [98, 8.35], [36, 8.7]].map(([degrees, up]) => ({ degrees: degrees!, y: GROUND + up! }));
export const fanAt = ({ degrees, y }: (typeof FANS)[number]): V3 => { const [x, z] = wallAt(degrees, 0.5); return [x, y, z]; };

/** Local space on the wall: x to the right as you face it, y up from the world's zero, z into the room. */
const onWall = (degrees: number, inward = 0) => {
  const [x, z] = wallAt(degrees, inward), n = inwards(degrees);
  return new THREE.Matrix4().makeBasis(new THREE.Vector3(n[2], 0, -n[0]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n)).setPosition(x, 0, z);
};

export function heartShell(b: LevelBuilder) {
  collidersOnly(b, () => {
    HEART_PLAN.forEach(([ax, az], i) => {
      const [cx, cz] = HEART_PLAN[(i + 1) % HEART_PLAN.length]!, roof = Math.max(domeY(1, inDrum(ax, az).degrees), domeY(1, inDrum(cx, cz).degrees)) + 0.3;
      const foot = i === HEART_PLAN.length - 2 ? HOUSING - 0.2 : GROUND - 0.4, run = Math.hypot(cx - ax, cz - az);
      blockMesh(b, 'lining', new THREE.BoxGeometry(run + 0.04, roof - foot, 0.32).rotateY(-Math.atan2(cz - az, cx - ax)).translate((ax + cx) / 2, (foot + roof) / 2, (az + cz) / 2));
    });
    // The dome stops inside the main's skin, so the bore stays open for the climb.
    const at = (r: number, d: number): V3 => {
      if (r > 0) return domeAt(r, d);
      const t = d * Math.PI / 180; return [MAIN.x + 1.9 * Math.cos(t), HEART_TOP, MAIN.z + 1.9 * Math.sin(t)];
    };
    const rows = [1.01, 0.8, 0.6, 0.4, 0.2, 0], list: [V3, V3, V3, V3][] = [];
    for (let k = 0; k < rows.length - 1; k++) for (let d = 0; d < 360; d += 9) list.push([at(rows[k]!, d), at(rows[k]!, d + 9), at(rows[k + 1]!, d + 9), at(rows[k + 1]!, d)]);
    blockMesh(b, 'vault', quads(list));
  });
  dress(b, 'dome', () => dome(b));
  dress(b, 'skirt', () => skirting(b));
  // A quarter of the wall at a time, so that what is behind you isn't drawn.
  for (let q = 0; q < 4; q++) dress(b, `wall-${q}`, () => { for (let i = q * 3; i < q * 3 + 3; i++) wallBay(b, i); });
  dress(b, 'services', () => { services(b); fans(b); });
  growPanels(b);
  dress(b, 'gate', () => gate(b));
}

/** Black behind the wall's foot and under the edge of the ground: where a planter stops short, the gap is dark and not a hole. */
function skirting(b: LevelBuilder) {
  const p = new Part(), sheet = new Faces(), low = GROUND - 0.45;
  for (let d = 0; d < 360; d += 7.5) {
    const [ax, az] = wallAt(d, -0.05), [cx, cz] = wallAt(d + 7.5, -0.05), [ex, ez] = wallAt(d, 6), [gx, gz] = wallAt(d + 7.5, 6), top = Math.min(footAt(d + 0.1), footAt(d + 7.4)) + 0.25, uv = [[0, 0], [1, 0], [1, 1], [0, 1]] as [V2, V2, V2, V2];
    const wall: V3[] = [[ax, low, az], [cx, low, cz], [cx, top, cz], [ax, top, az]], floor: V3[] = [[ax, low, az], [cx, low, cz], [gx, low, gz], [ex, low, ez]];
    for (const [q, r, s, t] of [wall, floor]) { sheet.flat(q!, r!, s!, t!, uv); sheet.flat(t!, s!, r!, q!, uv); }
  }
  p.add('black', sheet.build(), {}); p.place(b, [0, 0, 0]);
}

// ---- The dome
const ROWS = [1, 0.89, 0.775, 0.66, 0.54, 0.41, 0.27];
function dome(b: LevelBuilder) {
  const p = new Part(), rim = (d: number) => collarEdge(d), rows = [...ROWS, 0];
  for (let i = 0; i < N; i++) {
    const [from, to] = span(i), at = (k: number, d: number): [number, number] => [rows[k] || rim(d), d];
    for (let k = 0; k < rows.length - 1; k++) {
      const n = k < 5 ? 2 : 1, step = (to - from) / n;
      for (let j = 0; j < n; j++) {
        const a = from + j * step, z = a + step, [r0, r1] = [at(k, a)[0], at(k + 1, a)[0]], seed = hash(i, j, k);
        const corners = [domeAt(r0, a), domeAt(at(k, z)[0], z), domeAt(at(k + 1, z)[0], z), domeAt(r1, a)] as const, m = (r0 + r1) / 2, nn = domeNormal(m, a + step / 2);
        const w = Math.hypot(corners[1][0] - corners[0][0], corners[1][2] - corners[0][2]), h = Math.hypot(...corners[3].map((v, q) => v - corners[0][q]!));
        const paint = seed < 0.3 ? 'quiltTanDark' : 'quiltTan', shade = pick(0.72, 1, seed, 1);
        p.add(paint, pillow(corners, nn, pick(0.1, 0.16, seed), { cells: 4, uv: [w, h] }), { shade, slide: [pick(0, 4, seed, 2), pick(0, 4, seed, 3)] });
        for (const g of stitches(corners, nn, pick(0.1, 0.16, seed), 2)) p.add(paint, g, { shade: shade * 1.05 }); // sewn in the blanket's own colour: relief, not a drawn grid
        // Straps over the seams.
        if (j) p.add('castGrey', beam([corners[0], corners[3]], [[-0.1, 0], [-0.1, 0.15], [0.1, 0.15], [0.1, 0]], nn, { open: true, wear: 0 }), { shade: 0.6 });
        if (k) p.add('warmGreyDark', beam([corners[0], corners[1]], [[-0.07, 0], [-0.06, 0.04], [0.06, 0.04], [0.07, 0]], nn, { open: true, wear: 0 }), { shade: 0.62 });
      }
    }
    // Purlins between the frames.
    for (const [r, deep] of [[0.775, 0.3], [0.54, 0.26], [0.27, 0.2]] as const) {
      const line = Array.from({ length: 7 }, (_, j) => domeAt(r, from + (to - from) * j / 6));
      p.add(BEAM, beam(line, [[-0.07, 0], [0.07, 0], [0.07, 0.02], [0.02, 0.03], [0.02, deep - 0.03], [0.07, deep - 0.02], [0.07, deep], [-0.07, deep], [-0.07, deep - 0.02], [-0.02, deep - 0.03], [-0.02, 0.03], [-0.07, 0.02]], (j) => domeNormal(r, from + (to - from) * Math.min(6, j) / 6), { caps: false }), { slide: true, shade: 0.95 });
    }
    rafter(p, from);
  }
  // The mains for the panels and the mist go round it in one band, clamped at every frame.
  const mains = (r: number, off: number): V3[] => Array.from({ length: 121 }, (_, i) => { const d = i * 3, [x, y, z] = domeAt(r, d), n = domeNormal(r, d); return [x + n[0] * off, y + n[1] * off, z + n[2] * off]; });
  for (const [r, w, paint] of [[0.628, 0.085, 'pipeBlue'], [0.6215, 0.055, 'pipeRed'], [0.616, 0.055, 'pipeYellow'], [0.6105, 0.05, 'pvcWhite'], [0.604, 0.07, 'pipeBlue']] as [number, number, Paint][]) p.add(paint, tube(mains(r, 0.7), w, 6, { swap: true }), { slide: true });
  for (let d = 4; d < 360; d += 7.5) p.mergeAt(new Part().add('galvDark', box(1.2, 0.1, 0.07, 0.01).translate(0, 0, 0.6), {}).add('galvDark', box(0.07, 0.07, 0.6, 0.01).translate(0, 0, 0.3), {}), mount(domeAt(0.616, d), domeNormal(0.616, d), unit(domeAt(0.6, d).map((v, i) => v - domeAt(0.63, d)[i]!) as V3)));
  // Behind the blankets, where wide ones meet narrow ones.
  const back = (r: number, d: number): V3 => { const [x, y, z] = domeAt(r, d), n = domeNormal(Math.max(0.05, r), d); return [x - n[0] * 0.05, y - n[1] * 0.05, z - n[2] * 0.05]; };
  for (let d = 0; d < 360; d += 7.5) for (let k = 0; k < rows.length - 1; k++) for (let h = 0; h < 2; h++) {
    const [r0, r1] = [rows[k]!, rows[k + 1] || 0.12], a = r0 + (r1 - r0) * h / 2, c = r0 + (r1 - r0) * (h + 1) / 2;
    p.add('quiltTanDark', pillow([back(a, d), back(a, d + 7.5), back(c, d + 7.5), back(c, d)], domeNormal((a + c) / 2, d + 3.75), 0, { cells: 1, uv: [3, 2] }), { shade: 0.7 });
  }
  // The collar round the main, and the padded cone inside it.
  const ring = (r: number, y: number, n = 36) => Array.from({ length: n }, (_, i): V3 => [MAIN.x + r * Math.cos(i / n * Math.PI * 2), y, MAIN.z + r * Math.sin(i / n * Math.PI * 2)]);
  p.add(STEEL, beam(ring(COLLAR.r, COLLAR.y), [[-0.24, -0.34], [0.24, -0.34], [0.26, -0.32], [0.26, 0.34], [-0.26, 0.34], [-0.26, -0.32]], [0, 1, 0], { closed: true }), { slide: true, shade: 0.62 });
  for (const s of [-1, 1]) p.add(BEAM, beam(ring(COLLAR.r + s * 0.3, COLLAR.y - 0.3), bar(0.12, -0.03, 0.03, 0.01), [0, 1, 0], { closed: true }), { slide: true });
  const inner = ring(2.35, HEART_TOP - 0.5, 12), outer = ring(COLLAR.r - 0.2, COLLAR.y + 0.2, 12);
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12;
    p.add('quiltTanDark', pillow([outer[i]!, outer[j]!, inner[j]!, inner[i]!], [0, -1, 0], 0.12, { cells: 3, uv: [2, 2] }), { slide: true, shade: pick(0.85, 1.05, i) });
    p.add(STEEL, beam([outer[i]!, inner[i]!], bar(0.09, -0.02, 0.1), [0, -1, 0]), { slide: true });
  }
  p.place(b, [0, 0, 0]);
}
/** One frame: up the wall, a knee, and across the dome to the collar, with the lamps' cable run along it. */
function rafter(p: Part, degrees: number) {
  const foot = footAt(degrees) - 0.1, [wx, wz] = wallAt(degrees, 0.02), n = inwards(degrees), top = domeY(1, degrees), end = collarEdge(degrees) * 0.98;
  p.add(FRAME, beam([[wx, foot, wz], [wx, top - 0.15, wz]], bar(0.44, 0, 0.36, 0.03), n, { caps: false }), { slide: true, shade: 0.74 });
  for (const s of [-1, 1]) p.add(BEAM, beam([[wx, foot, wz], [wx, top - 0.3, wz]].map(([x, y, z]): V3 => [x! + n[2] * s * 0.25, y!, z! - n[0] * s * 0.25]), bar(0.07, 0, 0.1, 0.01), n, { caps: false }), { slide: true });
  const line = [1, 0.93, 0.85, 0.76, 0.66, 0.56, 0.46, 0.36, 0.26, end].filter((r) => r >= end).map((r) => domeAt(r, degrees)), out = (i: number) => domeNormal(Math.max(end, 1 - i * 0.09), degrees);
  // A box beam with a proud bottom flange.
  p.add(FRAME, beam(line, [[-0.21, 0], [0.21, 0], [0.21, 0.56], [0.32, 0.57], [0.325, 0.6], [0.315, 0.63], [-0.315, 0.63], [-0.325, 0.6], [-0.32, 0.57], [-0.21, 0.56]], out, { caps: false }), { slide: true, shade: 0.8 });
  // Its cover plates, bolted at every other panel.
  for (const r of [0.89, 0.71, 0.51, 0.33]) {
    const [x, y, z] = domeAt(r, degrees), nn = domeNormal(r, degrees), tangent = unit([domeAt(r - 0.02, degrees)[0] - x, domeAt(r - 0.02, degrees)[1] - y, domeAt(r - 0.02, degrees)[2] - z]);
    const q = new Part(); q.add('castGrey', box(0.7, 0.5, 0.02, 0.006, { open: ['-z'] }).translate(0, 0, 0.64), { slide: true });
    for (const sx of [-1, 0, 1]) for (const sy of [-1, 1]) q.add('stainless', stud(0.024).rotateX(Math.PI / 2).translate(sx * 0.27, sy * 0.19, 0.65), {});
    p.mergeAt(q, mount([x, y, z], nn, tangent));
  }
  // Knee: a gusset either side of the corner.
  const up: V3 = [0, 1, 0], d1 = domeAt(0.955, degrees), run = Math.hypot(d1[0] - wx, d1[2] - wz), rise = d1[1] - top;
  const knee: V2[] = [[0.02, 0], [run, rise], [run, rise - 0.62], [run * 0.62, -0.95], [0.38, -1.7], [0.02, -1.7]];
  for (const s of [-1, 1]) p.mergeAt(new Part().add('castGrey', plate(knee.map(([x, y]): V2 => [x * s, y]), 0.025, { back: true, c: 0.006 }), { slide: true }),
    new THREE.Matrix4().makeBasis(new THREE.Vector3(...n).multiplyScalar(s), new THREE.Vector3(...up), new THREE.Vector3(...n).multiplyScalar(s).cross(new THREE.Vector3(...up))).setPosition(wx + n[2] * s * 0.228, top, wz - n[0] * s * 0.228));
  // Cable to the panels.
  const side: V3 = unit([n[2], 0, -n[0]]), lift = (r: number): V3 => { const [x, y, z] = domeAt(r, degrees), nn = domeNormal(r, degrees); return [x + nn[0] * 0.42 + side[0] * 0.2, y + nn[1] * 0.42, z + nn[2] * 0.42 + side[2] * 0.2]; };
  p.add('rubber', tube([1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4].map(lift), 0.035, 5, { swap: true }), {});
}

// ---- The wall
const ROW = 2.35;
function wallBay(b: LevelBuilder, i: number) {
  const p = new Part(), [from, to] = span(i), edges = i === 0 ? [254, 259, 264, 268, 272, 276, 281, 286] : Array.from({ length: 7 }, (_, j) => from + (to - from) * j / 6);
  for (let j = 0; j + 1 < edges.length; j++) {
    const [d0, d1] = [edges[j]!, edges[j + 1]!], mid = (d0 + d1) / 2, [ax, az] = wallAt(d0), [cx, cz] = wallAt(d1), run = Math.hypot(cx - ax, cz - az), n = inwards(mid), foot = footAt(mid);
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3((cx - ax) / run, 0, (cz - az) / run), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n)).setPosition(ax, 0, az), q = new Part();
    const top0 = domeY(1, d0), top1 = domeY(1, d1), low = Math.min(top0, top1); let y = GROUND - 0.1; while (y + ROW <= foot) y += ROW;
    for (let k = 0; y < low - 0.2; k++) {
      const last = y + ROW * 1.45 > low, y0 = Math.max(foot - 0.05, y), y1 = last ? low : y + ROW, seed = hash(i, j, k, 3), lift = y0 - foot;
      y = last ? low : y + ROW;
      const fan = FANS.some((f) => Math.abs(((f.degrees - mid + 540) % 360) - 180) < (d1 - d0) / 2 && f.y > y0 - 0.3 && f.y < y1 + 0.3), hard = fan || (lift < 2.4 ? seed < 0.6 : lift < 7 ? seed < 0.3 : seed < 0.12);
      if (hard) {
        const kinds: PanelKind[] = fan ? ['plain'] : ['plain', 'vent', 'pressed', 'split', 'ribbed', 'plain'], kind = kinds[Math.floor(hash(seed, 5) * kinds.length)]!;
        q.add('black', box(run, y1 - y0, 0.02, 0.001, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(run / 2, (y0 + y1) / 2, 0.02), {});
        panel(q, kind, 0.04, run - 0.04, y0 + 0.03, y1 - 0.03, 0.045, { paint: 'warmGreyDark', metal: 'aluminium', seed, far: lift > 3 });
        if (last && top0 !== top1) q.add('padDark', pillow([[0, low, 0.02], [run, low, 0.02], [run, top1, 0.02], [0, top0, 0.02]], [0, 0, 1], 0.02, { cells: 2 }), {});
        if (kind === 'plain' && !fan && hash(seed, 7) < 0.5 && lift > 2) q.merge(manway(0.62, hash(seed, 8) < 0.5 ? 'castSage' : 'castWhite', 0), run / 2, (y0 + y1) / 2, 0.09);
        else if (hash(seed, 9) < 0.18 && lift < 7 && !fan) q.merge(controlBox(0.5, 0.62, 0.2, { paint: 'warmGreyDark', frost: 0, lamp: hash(seed, 1) < 0.5 ? 0x7dff9a : 0xffb45c, lead: 0.5 }), run * 0.36, (y0 + y1) / 2 + 0.2, 0.09);
      } else {
        const t0 = last ? top0 : y1, t1 = last ? top1 : y1;
        q.add('pad', pillow([[0, y0, 0.02], [run, y0, 0.02], [run, t1, 0.02], [0, t0, 0.02]], [0, 0, 1], pick(0.13, 0.18, seed), { uv: [run, y1 - y0] }), { shade: pick(0.94, 1.06, seed, 1), slide: [pick(0, 4, seed, 2), pick(0, 4, seed, 3)] });
      }
      if (k) q.add('cream', box(run, 0.08, 0.035, 0.008, { open: ['-z'] }).translate(run / 2, y0, 0.04), { shade: 0.8 });
    }
    if (j) q.add('cream', box(0.085, low - foot, 0.04, 0.008, { open: ['-z'] }).translate(0, (low + foot) / 2, 0.042), { shade: 0.8 });
    // A small panel on a bracket over every other column washes the padding warm.
    if (j % 2 === 1) {
      const y2 = low - 1.35, warm = 0xffc98a;
      q.add('aluminiumDark', box(1.3, 0.34, 0.09, 0.012).rotateX(0.5).translate(run / 2, y2, 0.62), { slide: true });
      q.lens(box(1.2, 0.25, 0.01, 0.002, { open: ['-z'] }).translate(0, 0, 0.05).rotateX(0.5).translate(run / 2, y2, 0.62), warm, 2.2);
      for (const x of [-0.45, 0.45]) q.add('galvDark', box(0.05, 0.05, 0.6, 0.006).translate(run / 2 + x, y2 + 0.1, 0.32), {});
      q.wash(warm, 0.2, 5, 5.4, run / 2, y2 - 1.5, 0.2);
    }
    p.mergeAt(q, m);
  }
  p.place(b, [0, 0, 0]);
}

/** Pipes round the wall in their colours, the air main under the eaves, and brackets for both. */
function services(b: LevelBuilder) {
  const p = new Part(), step = 3;
  const loop = (up: number, r: number, paint: Paint, inward: number, seg = 8) => {
    const line = Array.from({ length: 360 / step + 1 }, (_, i): V3 => { const d = i * step, [x, z] = wallAt(d, inward); return [x, serviceY(d) + up, z]; });
    p.add(paint, tube(line, r, seg, { swap: true }), { slide: true });
    // Unions where lengths meet.
    for (let i = 2; i < line.length - 1; i += 4) {
      const a = line[i]!, c = line[i + 1]!, d = unit([c[0] - a[0], c[1] - a[1], c[2] - a[2]]), to = (t: number): V3 => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
      p.add('castGrey', tube([to(-0.07), to(0.07)], r * 1.28, 7, { caps: true }), {});
    }
  };
  loop(0, 0.13, 'pipeBlue', 0.36, 8); loop(0.31, 0.075, 'pipeRed', 0.33, 6); loop(0.5, 0.06, 'pipeYellow', 0.33, 6); loop(0.72, 0.1, 'pvcWhite', 0.36, 7); loop(-0.26, 0.045, 'copper', 0.32, 5); loop(-0.38, 0.03, 'rubber', 0.3, 5);
  const air = Array.from({ length: 91 }, (_, i): V3 => { const d = i * 4, [x, z] = wallAt(d, 0.62); return [x, domeY(1, d) - 0.55, z]; });
  p.add('galv', tube(air, 0.3, 14, { swap: true }), { slide: true });
  for (let d = 2; d < 360; d += 5) {
    const q = new Part(), y = serviceY(d);
    q.add('galvDark', box(0.055, 1.45, 0.05, 0.006, { open: ['-z'] }).translate(0, y + 0.2, 0.2), { slide: true });
    for (const v of [-0.13, 0.17, 0.62]) q.add('galvDark', box(0.05, 0.035, 0.32, 0.005, { open: ['-z'] }).translate(0, y + v, 0.36), {});
    // The air main's joints, and a grille blowing down every third length.
    const at = domeY(1, d) - 0.55;
    p.mergeAt(q, onWall(d));
    const [ax, az] = wallAt(d - 0.25, 0.62), [cx, cz] = wallAt(d + 0.25, 0.62);
    p.add('galvDark', tube([[ax, at, az], [cx, at, cz]], 0.335, 14, { caps: true }), {});
    if (d % 15 === 2) p.mergeAt(new Part().add('aluminiumDark', box(0.7, 0.16, 0.24, 0.02).translate(0, at - 0.3, 0.74), {}).add('black', box(0.6, 0.02, 0.16, 0.002).translate(0, at - 0.385, 0.74), {}), onWall(d));
  }
  // Risers: from the loops down behind the beds, beside every frame.
  for (const degrees of RIBS) {
    if (degrees === 254 || degrees === 286) continue;
    const foot = footAt(degrees) + 0.3;
    for (const [off, r, paint, up] of [[1.0, 0.07, 'pipeBlue', 0], [1.35, 0.045, 'pvcWhite', 0.72], [-1.0, 0.04, 'pipeYellow', 0.5]] as const) {
      const d = degrees + off, [x, z] = wallAt(d, 0.26);
      p.add(paint, tube([[x, foot, z], [x, serviceY(d) + up, z]], r, 7, { swap: true }), { slide: true });
      for (let y = foot + 0.8; y < serviceY(d) - 0.3; y += 1.7) p.mergeAt(new Part().add('galvDark', box(r * 3.4, 0.05, 0.3, 0.006, { open: ['-z'] }).translate(0, y, 0.15), {}), onWall(d));
    }
  }
  p.place(b, [0, 0, 0]);
}

/** Slow fans that turn the air over. */
function fans(b: LevelBuilder) {
  const R = 0.92;
  FANS.forEach((f, i) => {
    const p = new Part(), circle = (r: number, n = 28): V2[] => Array.from({ length: n }, (_, k): V2 => [Math.cos(k / n * Math.PI * 2) * r, Math.sin(k / n * Math.PI * 2) * r]), W = R * 1.16, c = 0.3;
    p.add('warmGrey', plate([[-W + c, -W], [W - c, -W], [W, -W + c], [W, W - c], [W - c, W], [-W + c, W], [-W, W - c], [-W, -W + c]], 0.32, { holes: [circle(R)], c: 0.02 }).translate(0, 0, 0.42), { slide: true });
    p.add('black', plate(circle(R * 1.02), 0.004).translate(0, 0, 0.11), {});
    p.add('aluminiumDark', turn([[R, 0.1], [R * 0.985, 0.4]], 28).rotateX(Math.PI / 2).scale(-1, 1, 1), {});
    for (const k of [0.36, 0.68, 0.98]) p.add('stainless', tube([...circle(R * k, 24), circle(R * k, 24)[0]!].map(([x, y]): V3 => [x, y, 0.44]), 0.009, 5), {});
    for (let k = 0; k < 6; k++) p.add('stainless', rod(0.009, R * 2.1, 5).translate(0, -R * 1.05, 0).rotateZ(k / 6 * Math.PI).translate(0, 0, 0.45), {});
    const at = onWall(f.degrees, 0); at.elements[13] = f.y;
    p.place(b, at);
    const rotor = new Part();
    for (let k = 0; k < 5; k++) {
      const blade: V2[] = [[-0.09, 0.14], [0.1, 0.14], [0.24, R * 0.86], [0.12, R * 0.95], [-0.2, R * 0.9]];
      rotor.add('aluminium', plate(blade, 0.014, { back: true, c: 0.004 }).rotateY(0.5).rotateZ(k / 5 * Math.PI * 2), { shade: pick(0.9, 1.05, k) });
    }
    rotor.add('castDark', turn([[0.19, -0.05], [0.19, 0.06], [0.12, 0.11], [0, 0.12]], 16, { soft: true }).rotateX(Math.PI / 2), {});
    const mesh = mover(b, rotor), speed = [1.7, 1.3, 1.5, 1.9, 1.4][i]!, still = new THREE.Matrix4().makeTranslation(0, 0, 0.27).premultiply(at), spin = new THREE.Matrix4();
    mesh.matrixAutoUpdate = false; mesh.matrix.copy(still); let turned = i;
    b.live(mesh, fanAt(f), (dt) => { turned = (turned + dt * speed) % (Math.PI * 2); mesh.matrix.copy(still).multiply(spin.makeRotationZ(-turned)); mesh.matrixWorldNeedsUpdate = true; });
  });
}

// ---- The grow panels
const GOLD = new THREE.Color(1, 0.46, 0.2), BLUSH = new THREE.Color(1, 0.3, 0.24);
function growPanels(b: LevelBuilder) {
  const cells: number[] = [], tint: number[] = [], uv: number[] = [];
  dress(b, 'panels', () => {
    const p = new Part();
    GROW_PANELS.forEach(({ at, roof, w, h, yaw, tilt, rose }, i) => {
      const q = new Part(), d = 0.13, m = mount(at, [-Math.sin(yaw) * tilt, -1, -Math.cos(yaw) * tilt], [Math.cos(yaw), 0, -Math.sin(yaw)]), rim: V2[] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
      q.add('aluminium', plate(rim, d, { holes: [rim.map(([x, y]): V2 => [x - Math.sign(x) * 0.075, y - Math.sign(y) * 0.075])], c: 0.012 }), { slide: true });
      q.add('aluminiumDark', box(w, h, 0.03, 0.004, { open: ['+z'] }).translate(0, 0, -d - 0.005), {});
      // Drivers with their fins, on the back.
      for (const s of [-1, 1]) q.add('castDark', box(0.5, 0.7, 0.14, 0.015).translate(s * w * 0.27, 0, -d - 0.09), { slide: true });
      // Slats, which keep the light off the path and out of your eyes.
      const cols = 9, rows = 5, iw = w - 0.15, ih = h - 0.15;
      for (let k = 1; k < cols; k++) q.add('castDark', box(0.018, ih, 0.075, 0.003).translate(iw * (k / cols - 0.5), 0, -0.05), {});
      for (let k = 1; k < rows; k++) q.add('castDark', box(iw, 0.018, 0.06, 0.003).translate(0, ih * (k / rows - 0.5), -0.055), {});
      for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
        // One cell in thirty has failed; rows alternate gold and rose, as LED strips do.
        const dead = hash(i, x, y) < 0.03, glow = new THREE.Color().copy(GOLD).lerp(BLUSH, THREE.MathUtils.clamp(rose * 0.75 + (y % 2 ? 0.16 : 0), 0, 1)).multiplyScalar(dead ? 0.06 : pick(0.8, 1.25, i, x, y, 2));
        const x0 = iw * (x / cols - 0.5) + 0.02, x1 = iw * ((x + 1) / cols - 0.5) - 0.02, y0 = ih * (y / rows - 0.5) + 0.02, y1 = ih * ((y + 1) / rows - 0.5) - 0.02;
        for (const [u, w] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) { const vx = u ? x1 : x0, vy = w ? y1 : y0; uv.push(u, w); const v = new THREE.Vector3(vx, vy, -0.1).applyMatrix4(m); cells.push(v.x, v.y, v.z); tint.push(glow.r, glow.g, glow.b); }
      }
      p.mergeAt(q, m);
      // Hung on rods from the dome, with a lead.
      const eye = new THREE.Vector3();
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        eye.set(sx * w * 0.42, sy * h * 0.4, -d).applyMatrix4(m); const y = roofAbove(eye.x, eye.z);
        p.add('galvDark', tube([[eye.x, eye.y, eye.z], [eye.x, y, eye.z]], 0.016, 5), {});
        p.add('castGrey', box(0.16, 0.05, 0.16, 0.01).translate(eye.x, y - 0.12, eye.z), {});
      }
      p.add('rubber', tube([[at[0], at[1] + 0.2, at[2]], [at[0] + 0.25, at[1] + 0.75, at[2] + 0.1], [roof[0] - 0.1, roof[1] - 0.5, roof[2]], [roof[0], roof[1], roof[2]]], 0.02, 5), {});
    });
    p.place(b, [0, 0, 0]);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(cells, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const lit = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), mesh = new THREE.Mesh(g, lit);
  // Each cell is a lamp and not a lit tile: a hot core that blooms, falling off to amber at its edges. Far off, the average.
  lit.defines = { USE_UV: '' };
  lit.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = vUv * 2.0 - 1.0; float core = exp(-dot(q, q) * 2.6), blur = smoothstep(0.15, 0.7, length(fwidth(vUv)));
        core = mix(core, 0.36, blur); diffuseColor.rgb *= 0.55 + 7.0 * core * vec3(1.0, 1.02, 1.05); }`);
  };
  mesh.name = 'Grow panels';
  b.live(mesh, [HEART_CENTER[0], GROUND + 6, HEART_CENTER[1]], () => { lit.color.setScalar(0.12 + 0.88 * day.value); });
}
const roofAbove = (x: number, z: number) => { const { r, degrees } = inDrum(x, z); return domeY(Math.min(1, r), degrees); };

// ---- What the garden sees of the airlock: a planted block on the top terrace, with the hatch's housing behind it.
function gate(b: LevelBuilder) {
  const { x, w } = GARDEN_PORTAL, y = ARRIVAL, face = CORRIDOR.south + 0.3, [h0, h1] = [x - w / 2 - 0.62, x + w / 2 + 0.62], p = new Part(), { x0, x1, z, roof } = THROAT;
  collidersOnly(b, () => {
    const solid = (a: V3, c: V3) => blockMesh(b, 'lining', new THREE.BoxGeometry(c[0] - a[0], c[1] - a[1], c[2] - a[2]).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2));
    solid([h0, y, face], [x0 - 0.3, BLOCK_TOP, face + 0.3]); solid([h0, y, -82.1], [h0 + 0.28, BLOCK_TOP, face]); solid([x0 - 0.6, y, face + 0.3], [x0 - 0.3, BLOCK_TOP, z]); solid([x1 + 0.3, y, -79.95], [x1 + 0.6, BLOCK_TOP, z]);
    solid([x0 - 0.3, roof + 0.3, z - 0.3], [x1 + 0.3, BLOCK_TOP, z]); solid([h0 + 0.28, BLOCK_TOP - 0.3, -81.4], [x0 - 0.3, BLOCK_TOP - 0.02, face]); solid([x0 - 0.3, BLOCK_TOP - 0.3, -81.4], [x1 + 0.3, BLOCK_TOP - 0.02, z - 0.3]);
    solid([h0, BLOCK_TOP - 0.3, -81.7], [h1, HOUSING, -81.4]); for (const s of [h0, h1 - 0.28]) solid([s, BLOCK_TOP - 0.3, -82.36], [s + 0.28, HOUSING, -81.7]); solid([h0, HOUSING, -82.36], [h1, HOUSING + 0.2, -81.4]);
  });
  const e = 0.02, skin = { lamps: 0, row: 1.5, pitch: 1.6, foot: true };
  front(p, [[x0 - 0.6 - e, z + e], [x0 - 0.6 - e, face + 0.3 + e], [h0 - e, face + 0.3 + e], [h0 - e, -82]], y, BLOCK_TOP, skin);
  front(p, [[x1 + 0.6 + e, -79.9], [x1 + 0.6 + e, z + e]], y, BLOCK_TOP, skin);
  p.add('soil', box(x0 - 0.3 - h0, 0.02, face + 81.4, 0.001).translate((h0 + x0 - 0.3) / 2, BLOCK_TOP - 0.03, (face - 81.4) / 2), {}); p.add('soil', box(x1 - x0 + 0.6, 0.02, z + 81.1, 0.001).translate((x0 + x1) / 2, BLOCK_TOP - 0.028, (z - 0.3 - 81.4) / 2), {});
  front(p, [[h1, -81.4 + e], [h0, -81.4 + e]], BLOCK_TOP - 0.02, HOUSING + 0.2, { ...skin, foot: false }); for (const [sx, a, c] of [[h0 - e, -81.38, -82.3], [h1 + e, -82.3, -81.38]] as const) front(p, [[sx, a], [sx, c]], BLOCK_TOP - 0.02, HOUSING + 0.2, { ...skin, foot: false });
  // The mouth: a deep frame round the doorway, its lamp turned down over the sill.
  const cx = (x0 + x1) / 2, W = x1 - x0, H = roof - y, hole: V2[] = [[-W / 2, -0.2], [W / 2, -0.2], [W / 2, H - 0.35], [W / 2 - 0.35, H], [-W / 2 + 0.35, H], [-W / 2, H - 0.35]], B = 0.6;
  const q = new Part(), yoke: V2[] = [[-W / 2 - B, 0], [-W / 2, 0], hole[5]!, hole[4]!, hole[3]!, hole[2]!, [W / 2, 0], [W / 2 + B, 0], [W / 2 + B, H + 0.1], [W / 2 + 0.2, H + 0.5], [-W / 2 - 0.2, H + 0.5], [-W / 2 - B, H + 0.1]];
  q.add('aluminium', plate(yoke, 0.34, { c: 0.03 }).translate(0, 0, 0.3), { slide: true });
  q.add('warmGrey', box(W + 1.2, BLOCK_TOP - roof - 0.52, 0.05, 0.012, { open: ['-z'], border: 0.3 }).translate(0, (H + 0.5 + BLOCK_TOP - y) / 2, 0.03), { slide: true });
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) q.add('stainless', stud(0.024).rotateX(Math.PI / 2).translate(s * (W / 2 + 0.42), 0.35 + k * 0.62, 0.3), {});
  q.add('castDark', box(1.9, 0.13, 0.2, 0.02).translate(0, H + 0.25, 0.38), {}); q.lens(box(1.74, 0.012, 0.13, 0.002).translate(0, H + 0.182, 0.39), 0xffc27a, 3);
  for (const s of [-1, 1]) q.add('rubber', box(0.05, H - 0.4, 0.06, 0.01).translate(s * (W / 2 - 0.02), (H - 0.4) / 2, 0.1), {});
  p.merge(q, cx, y, z);
  p.place(b, [0, 0, 0]);
}

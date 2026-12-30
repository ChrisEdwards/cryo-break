import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cbox, front } from '../../render/models';
import type { LevelBuilder } from '../../game/level';
import type { Run } from '../kit/run';
import type { G, V2 } from '../kit/shape';
import { mount, workshop, branch } from './pattern-bay';
import { carve, blend, roundBlock } from './pattern-field';
import { patternFinish, Stock } from './pattern-finish';

const { PI, cos, sin, abs, max, min, hypot } = Math;
const { Oxide, Yellow, Pine, Print, Plug, Lime, Brass } = Stock;
const tau = PI * 2;
const chamfer = cbox(1, 1, 1, 0.055);
const plain = new T.BoxGeometry();
const block = (w: number, h: number, d: number, coarse = false) => (coarse ? plain : chamfer).clone().scale(w, h, d);
function turned(profile: V2[], n: number) {
  return new T.LatheGeometry(
    profile.map(([r, z]) => new T.Vector2(r, z)),
    n,
  ).rotateX(PI / 2);
}
function arc(inner: number, outer: number, start: number, sweep: number, d: number, n: number) {
  const pts: [number, number][] = [];
  for (const r of [outer, inner])
    for (let i = 0; i <= n; i++) {
      const a = start + sweep * (r === outer ? i / n : 1 - i / n);
      pts.push([cos(a) * r, sin(a) * r]);
    }
  return front(pts, d, 0.004);
}

// Scroll case. The throat grows continuously from the cutwater to the tangent outlet.
function scroll(n: number) {
  const path: T.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const a = 0.93 + (3.93 * i) / n,
      r = 0.245 + (0.042 * i) / n;
    path.push(new T.Vector3(r * cos(a), r * sin(a), 0));
  }
  path.push(new T.Vector3(0.27, -0.262, 0), new T.Vector3(0.39, -0.25, 0));
  const curve = new T.CatmullRomCurve3(path);
  const g = new T.TubeGeometry(curve, n + 4, 1, n / 2, false);
  const pos = g.getAttribute('position');
  for (let i = 0; i <= n + 4; i++) {
    const t = i / (n + 4),
      center = curve.getPointAt(t),
      radius = 0.083 + 0.06 * t;
    for (let j = 0; j <= n / 2; j++) {
      const k = i * (n / 2 + 1) + j;
      const v = new T.Vector3().fromBufferAttribute(pos, k).sub(center).multiplyScalar(radius).add(center);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  // Keep TubeGeometry's shared radial normals across the UV seam.
  return g;
}

// Negative working surface on the exposed half, with the flanges left on the joint.
function hollow(x: number, y: number, z: number) {
  const end = max(abs(x), y),
    r = hypot(end === y ? x : y, z);
  const rim = roundBlock(r - 0.123, abs(end - 0.17) - 0.018, -1, 0.005);
  const shell = blend(max(branch(x, y, z, 0.094), end - 0.17), rim, 0.019);
  return max(shell, z, -branch(x, y, z, 0.062));
}

// Bay IDs use the wall run and the bay along its local +x. At the doorway
// the player sees 62 on the left and 12 on the right. Row zero is eye level.
function stock(level: number, id: number, width: number) {
  const { pieces, put, tag, cord } = workshop(level, id);
  const n = [48, 24, 12][level],
    fine = level === 0;
  const bar = (x: number, y: number, z: number, w: number, h: number, d: number, s = Pine, a = 0) =>
    put(block(w, h, d, !fine), s, x, y, z, 0, 0, a);
  const pin = (x: number, y: number, z: number, r = 0.012, s = Plug, d = 0.012) =>
    put(new T.CylinderGeometry(r * 0.91, r, d, fine ? 12 : 6), s, x, y, z, PI / 2);
  const ring = (x: number, y: number, z: number, r: number, hole: number, d: number, s: Stock, segments = n) => {
    const b = min(0.007, (r - hole) * 0.22, d * 0.24);
    put(
      turned(
        [
          [hole, 0],
          [r - b, 0],
          [r, b],
          [r, d - b],
          [r - b, d],
          [hole + b, d],
          [hole, d - b],
          [hole, 0],
        ],
        segments,
      ),
      s,
      x,
      y,
      z,
    );
  };
  const studs = (x: number, y: number, z: number, r: number, count: number, size: number, s = Plug) => {
    if (level === 2) return;
    for (let i = 0; i < count; i++) pin(x + r * cos((i * tau) / count), y + r * sin((i * tau) / count), z, size, s);
  };
  const feet = (x: number, y: number, dx: number, h = 0.061, z = 0.3) => {
    for (const side of [-1, 1]) {
      bar(x + side * dx, y + h / 2, z, 0.106, h, 0.29);
      if (fine && h > 0.053) pin(x + side * dx, y + h * 0.52, z + 0.146, 0.007, Plug);
    }
  };
  const shelf = (row: number, job = 0) => {
    const y = row * 0.58;
    put(block(width, 0.071, 0.515, true), Stock.Shelf, 0, y - 0.0355, 0.269, 0, 0, 0, job);
    put(block(width, 0.05, 0.057), Stock.Lip, 0, y - 0.026, 0.529);
    put(block(width, 0.031, 0.044, true), Stock.Lip, 0, y - 0.065, 0.52);
    if (job > 0) {
      const x = id === 62 ? -0.15 : id === 12 ? 0.104 : width * 0.26;
      tag(x, y - 0.026, 0.561, job, 0, 1.35);
    }
  };
  function pump() {
    const start = pieces.length;
    const x = -0.079,
      y = 0.494,
      z = 0.264;
    put(scroll(n), Stock.Scroll, x, y, z);
    // Covered ends, inlet flange, web and black core print.
    put(
      turned(
        [
          [0, 0],
          [0.099, 0],
          [0.099, 0.044],
          [0.091, 0.051],
          [0, 0.051],
        ],
        n,
      ),
      Oxide,
      x + 0.136,
      y + 0.192,
      z,
      0,
      PI / 2,
      -0.61,
    );
    pin(x + 0.143, y + 0.192, z, 0.08, Oxide, 0.146);
    ring(x, y, 0.17, 0.225, 0.119, 0.185, Oxide);
    ring(x, y, 0.35, 0.19, 0.133, 0.086, Oxide);
    ring(x, y, 0.43, 0.216, 0.134, 0.043, Oxide);
    pin(x, y, 0.287, 0.128, Print, 0.042);
    pin(x, y, 0.374, 0.055, Print, 0.158);
    studs(x, y, 0.474, 0.188, 12, 0.011);
    put(
      turned(
        [
          [0.105, 0],
          [0.167, 0],
          [0.177, 0.009],
          [0.177, 0.04],
          [0.17, 0.046],
          [0.105, 0.046],
          [0.105, 0],
        ],
        n,
      ),
      Oxide,
      x + 0.373,
      y - 0.25,
      z,
      0,
      PI / 2,
    );
    for (let i = 0; i < 8 && level < 2; i++) {
      const a = (tau * i) / 8;
      put(
        new T.CylinderGeometry(0.011, 0.011, 0.021, 8),
        Plug,
        x + 0.417,
        y - 0.25 + 0.144 * cos(a),
        z + 0.144 * sin(a),
        0,
        0,
        PI / 2,
      );
    }
    feet(x, 0.0, 0.157, 0.114, z);
    bar(x - 0.302, 0.5, 0.27, 0.177, 0.063, 0.274, Oxide);
    bar(x - 0.302, 0.5, 0.414, 0.077, 0.147, 0.019, Pine);
    for (const dy of [-0.047, 0.047]) pin(x - 0.302, 0.5 + dy, 0.425);
    for (let i = start; i < pieces.length; i++)
      pieces[i].scale(0.81, 0.81, 0.9).translate(0, 0, -0.2376).rotateY(-0.26).translate(0.061, 0, 0.253);
    // Removable segment hung by a loop from the shelf above.
    put(arc(0.177, 0.259, -1.16, 2.32, 0.083, n / 2), Oxide, 0.356, 0.513, 0.398);
    for (const a of [-0.91, 0, 0.91]) pin(0.356 + 0.213 * cos(a), 0.513 + 0.213 * sin(a), 0.444, 0.012, Brass);
    bar(0.481, 1.056, 0.402, 0.045, 0.086, 0.055, Print);
    pin(0.481, 1.046, 0.443, 0.018, Brass, 0.065);
    cord(
      [
        [0.456, 0.704, 0.442],
        [0.475, 1.06, 0.452],
        [0.493, 1.059, 0.452],
        [0.534, 0.636, 0.441],
      ],
      0.005,
    );
    const y0 = -0.58;
    put(
      carve(hollow, [-0.2, -0.131, -0.131], [0.2, 0.2, 0.009], [0.007, 0.012, 0.021][level]).scale(1.26, 1.26, 1.26),
      Stock.Split,
      -0.092,
      y0 + 0.155,
      0.409,
    );
    for (const sign of [-1, 1]) for (const k of [-1, 1]) pin(-0.092 + sign * 0.214, y0 + 0.155 + k * 0.119, 0.434, 0.014, Lime, 0.069);
    bar(0.377, y0 + 0.202, 0.182, 0.427, 0.404, 0.052);
    for (const k of [-1, 1]) {
      bar(0.377 + k * 0.185, y0 + 0.201, 0.318, 0.058, 0.31, 0.269);
      bar(0.377, y0 + 0.202 + k * 0.177, 0.313, 0.429, 0.052, 0.284);
      for (const l of [-1, 1]) pin(0.377 + k * 0.18, y0 + 0.202 + l * 0.177, 0.459, 0.009);
    }
    for (const k of [-1, 1]) {
      put(arc(0.095, 0.143, 0, PI, 0.041, n / 2), Yellow, 0.377, y0 + 0.134, 0.285 + 0.085 * k);
      for (const side of [-1, 1]) bar(0.377 + 0.119 * side, y0 + 0.092, 0.285 + 0.085 * k, 0.048, 0.085, 0.041, Yellow);
    }
  }
  function wheel() {
    const x = -0.124,
      y = 0.507;
    feet(x, 0, 0.178, 0.079);
    ring(x, y, 0.233, 0.464, 0.39, 0.112, Yellow);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + 0.17;
      for (const offset of [-0.25, 0.25]) pin(x + 0.436 * cos(a + offset), y + 0.436 * sin(a + offset), 0.358, 0.007, Plug);
    }
    ring(x, y, 0.339, 0.458, 0.417, 0.017, Yellow);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + 0.17;
      const spoke = (r: number) => [x + cos(a) * r, y + sin(a) * r] as const;
      bar(...spoke(0.248), 0.284, 0.323, 0.073, 0.094, Yellow, a);
      bar(...spoke(0.392), 0.34, 0.074, 0.099, 0.024, Yellow, a);
      pin(...spoke(0.413), 0.36, 0.012);
    }
    ring(x, y, 0.191, 0.138, 0.062, 0.184, Yellow);
    ring(x, y, 0.368, 0.112, 0.066, 0.024, Pine);
    pin(x, y, 0.366, 0.074, Print, 0.147);
    studs(x, y, 0.378, 0.123, 6, 0.007);
    // Deep impeller, pressed back against a pair of timber stops.
    const rotor = pieces.length;
    const u = -0.098,
      v = -0.335;
    feet(u, -0.58, 0.106, 0.036);
    ring(u, v, 0.19, 0.239, 0.035, 0.047, Oxide);
    ring(u, v, 0.22, 0.073, 0.032, 0.144, Pine);
    pin(u, v, 0.38, 0.047, Print, 0.069);
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9;
      put(arc(0.141, 0.159, -0.54, 1.12, 0.106, n / 3).translate(-0.078, 0.111, 0), Oxide, u, v, 0.286, 0, 0, a);
    }
    for (let i = rotor; i < pieces.length; i++) pieces[i].translate(-u, 0, -0.29).rotateY(0.49).translate(u, 0, 0.29);
    for (let i = 0; i < 2; i++)
      put(arc(0.135, 0.163, -0.61, 1.22, 0.086, n / 3), Oxide, 0.196 + i * 0.134, -0.528, 0.316, -PI / 2, 0.33);
    const start = pieces.length;
    hook();
    for (let i = start; i < pieces.length; i++) pieces[i].rotateY(PI).translate(-0.111, 0, 0.54);
  }
  function hook() {
    const x = 0.21,
      y = -0.897;
    feet(x, -1.16, 0.152, 0.057);
    ring(x, y, 0.15, 0.207, 0.044, 0.166, Print);
    ring(x, y, 0.225, 0.211, 0.046, 0.035, Pine);
    const pts: [number, number][] = [
      [-0.276, -0.083],
      [-0.063, -0.211],
      [0.13, -0.194],
      [0.22, -0.083],
      [0.22, 0.103],
      [0.081, 0.218],
      [-0.109, 0.192],
      [-0.276, 0.081],
    ];
    for (const z of [0.113, 0.354]) {
      put(front(pts, 0.061, 0.009), Yellow, x, y, z);
      for (const [a, b] of pts) {
        const face = z + (z < 0.2 ? -0.034 : 0.034);
        pin(x + a * 0.84, y + b * 0.84, face, 0.023, Plug);
        pin(x + a * 0.84, y + b * 0.84, face + (z < 0.2 ? -0.007 : 0.007), 0.013, Print);
      }
    }
    ring(x, y, 0.064, 0.081, 0.042, 0.023, Pine);
    pin(x, y, 0.386, 0.059, Print, 0.046);
    pin(x, y, 0.057, 0.046, Print, 0.046);
    const path = new T.Shape();
    path.moveTo(0, 0.066);
    path.lineTo(-0.13, 0.066);
    path.bezierCurveTo(-0.394, 0.145, -0.504, -0.107, -0.323, -0.19);
    path.bezierCurveTo(-0.245, -0.226, -0.151, -0.183, -0.128, -0.104);
    path.bezierCurveTo(-0.21, -0.171, -0.361, -0.129, -0.316, -0.039);
    path.bezierCurveTo(-0.301, 0.004, -0.227, -0.052, -0.136, -0.046);
    path.lineTo(0, -0.046);
    path.closePath();
    put(
      new T.ExtrudeGeometry(path, {
        depth: 0.085,
        curveSegments: n / 3,
        bevelSize: 0.012,
        bevelThickness: 0.012,
        bevelSegments: fine ? 3 : 1,
      }),
      Oxide,
      -0.036,
      y,
      0.2,
    );
    put(new T.CylinderGeometry(0.091, 0.091, 0.056, n), Print, -0.115, y, 0.24, 0, 0, PI / 2);
    bar(-0.33, -1.129, 0.24, 0.218, 0.062, 0.193);
  }
  function gear() {
    const x = 0.013,
      y = -0.338;
    ring(x, y, 0.178, 0.202, 0.063, 0.234, Pine);
    ring(x, y, 0.403, 0.104, 0.056, 0.035, Pine);
    pin(x, y, 0.398, 0.059, Print, 0.166);
    for (let i = 0; i < 21; i++) {
      const a = ((i + 0.25) * tau) / 21;
      bar(x + 0.216 * cos(a), y + 0.216 * sin(a), 0.293, 0.064, 0.034, 0.231, Pine, a);
    }
    studs(x, y, 0.416, 0.151, 7, 0.011);
  }
  function valve() {
    const x = 0.062,
      y = 0.343;
    feet(x, 0, 0.243, 0.154);
    put(
      turned(
        [
          [0, -0.37],
          [0.148, -0.37],
          [0.168, -0.36],
          [0.168, -0.31],
          [0.105, -0.298],
          [0.097, -0.221],
          [0.15, -0.162],
          [0.196, -0.074],
          [0.21, 0],
          [0.191, 0.1],
          [0.134, 0.171],
          [0.101, 0.212],
          [0.101, 0.298],
          [0.161, 0.311],
          [0.161, 0.363],
          [0.152, 0.37],
          [0, 0.37],
        ],
        n,
      ),
      Oxide,
      x,
      y,
      0.275,
      0,
      PI / 2,
    );
    for (const k of [-1, 1]) put(new T.CylinderGeometry(0.076, 0.076, 0.096, n), Print, x + k * 0.387, y, 0.275, 0, 0, PI / 2);
    put(
      turned(
        [
          [0.109, 0],
          [0.122, 0.1],
          [0.162, 0.129],
          [0.164, 0.18],
          [0.115, 0.193],
          [0.094, 0.219],
          [0.082, 0.298],
          [0.114, 0.312],
          [0.114, 0.339],
          [0.061, 0.345],
          [0.061, 0.403],
          [0, 0.405],
        ],
        n,
      ),
      Oxide,
      x,
      y + 0.133,
      0.275,
      -PI / 2,
    );
    ring(x, y, 0.42, 0.132, 0.046, 0.067, Oxide);
    pin(x, y, 0.486, 0.057, Print, 0.069);
    studs(x, y, 0.49, 0.106, 8, 0.009, Brass);
    for (const a of [-1, 1]) {
      bar(x + 0.21 * a, 0.178, 0.276, 0.054, 0.14, 0.062, Oxide, 0.35 * a);
      bar(x + 0.22 * a, 0.164, 0.279, 0.116, 0.029, 0.101, Oxide);
    }
  }
  function bearing(x: number, y: number, s: Stock, size: number) {
    const r = 0.176 * size;
    bar(x, y + 0.029, 0.297, r * 2.47, 0.058, 0.304, s);
    for (const sign of [-1, 1]) {
      bar(x + sign * 0.806 * r, y + 0.116, 0.297, 0.392 * r, 0.15, 0.249, s);
      bar(x + sign * 0.818 * r, y + 0.17, 0.297, 0.51 * r, 0.038, 0.27, Pine);
      pin(x + sign * 0.815 * r, y + 0.102, 0.423, 0.009);
    }
    put(arc(0.61 * r, r, 0, PI, 0.25, n / 2), s, x, y + 0.19, 0.297);
    put(arc(0.57 * r, r * 1.04, 0, PI, 0.034, n / 2), s, x, y + 0.19, 0.434);
    pin(x, y + 0.19 + 0.8 * r, 0.454, 0.011);
  }
  function shroud(x: number, y: number, s: Stock, r: number) {
    const start = 0.27;
    put(arc(r - 0.041, r, start, PI - 2 * start, 0.277, n / 2), s, x, y - 0.063, 0.287);
    for (const z of [0.141, 0.434]) put(arc(r - 0.069, r + 0.032, start, PI - 2 * start, 0.043, n / 2), s, x, y - 0.063, z);
    for (let i = 0; i < 5; i++) {
      const a = 0.46 + (i * (PI - 0.92)) / 4;
      bar(x + r * cos(a), y - 0.063 + r * sin(a), 0.284, 0.039, 0.029, 0.261, Pine, a);
      pin(x + r * cos(a), y - 0.063 + r * sin(a), 0.46, 0.009);
    }
    feet(x, y, r - 0.033, 0.058);
  }
  // Different draw lengths, socket diameters, shoulders and core seats for each job.
  function spare(x: number, y: number, seed: number, scale: number) {
    const first = pieces.length;
    const kind = seed % 8,
      r = (0.111 + 0.031 * sin(seed)) * scale,
      h = (0.251 + 0.084 * cos(seed * 7)) * scale;
    const s = [Pine, Yellow, Pine, Oxide, Lime, Pine, Oxide, Yellow, Pine][seed % 9];
    const z = 0.28 + 0.059 * cos(seed * 1.8);
    const sides = level === 2 ? 10 : level || y > 0.9 ? 16 : 28;
    if (kind < 3) {
      const neck = r * (0.38 + 0.1 * kind);
      put(
        turned(
          [
            [0.029, 0],
            [r, 0],
            [r, 0.043],
            [r * 0.91, 0.05],
            [neck, h * 0.48],
            [neck, h - 0.06],
            [r * 0.86, h - 0.045],
            [r * 0.86, h],
            [0.029, h],
            [0.029, 0],
          ],
          sides,
        ),
        s,
        x,
        y,
        z,
        -PI / 2,
      );
      if (kind === 0) put(new T.CylinderGeometry(0.04, 0.045, 0.064, sides), Print, x, y + h + 0.019, z);
      if (kind === 2) put(new T.CylinderGeometry(r * 0.81, r * 0.89, 0.022, sides), Pine, x, y + h * 0.54, z);
    } else if (kind < 5) {
      const d = 0.126 + 0.063 * abs(sin(seed));
      feet(x, y, r * 0.61, 0.039, z);
      ring(x, y + r + 0.014, z - d / 2, r, r * (kind === 3 ? 0.42 : 0.24), d, s, sides);
      ring(x, y + r + 0.014, z + d / 2 - 0.005, r * 0.81, r * (kind === 3 ? 0.45 : 0.24), 0.026, Pine, sides);
      if (fine) studs(x, y + r + 0.014, z + d / 2 + 0.022, r * 0.65, 5, 0.006);
    } else if (kind === 5) {
      bar(x, y + 0.032, z, 0.301, 0.064, 0.246, s);
      for (const sign of [-1, 1]) {
        bar(x + 0.108 * sign, y + 0.074, z, 0.07, 0.094, 0.194, s);
        pin(x + 0.108 * sign, y + 0.09, z + 0.097, 0.009);
      }
      put(arc(0.077, 0.143, 0, PI, 0.194, sides), s, x, y + 0.119, z);
    } else {
      const top = kind === 6 ? 0.055 : 0.089;
      put(
        turned(
          [
            [0, 0],
            [r, 0],
            [r, 0.038],
            [r * 0.77, 0.049],
            [top, h * 0.74],
            [top, h],
            [0.04, h],
            [0.04, h - 0.061],
            [0, h - 0.061],
          ],
          sides,
        ),
        s,
        x,
        y,
        z,
        -PI / 2,
      );
      put(new T.CylinderGeometry(top + 0.012, top + 0.014, 0.032, sides), kind === 6 ? Print : Pine, x, y + h - 0.033, z);
      if (kind === 7) bar(x, y + h * 0.48, z, 2.5 * r, 0.043, 0.054, s);
    }
    const yaw = 0.28 * sin(seed * 4);
    for (let k = first; k < pieces.length; k++) pieces[k].translate(-x, 0, -z).rotateY(yaw).translate(x, 0, z);
  }
  for (let j = -2; j <= 3; j++) {
    const y = j * 0.58;
    if (j === 1 && [62, 12, 50].includes(id)) continue;
    const job = id === 62 ? [0, 517, 482] : id === 12 ? [407, 961, 873] : id === 11 ? [-1, 573] : id === 50 ? [0, 728, 305] : [];
    if (id === 51 && (j === -1 || j === 0)) continue;
    shelf(j, job[j + 2]);
    if (id === 62 && j === 0) {
      pump();
      continue;
    }
    if (id === 62 && j === -1) continue;
    if (id === 12 && j <= 0) {
      if (j === 0) wheel();
      continue;
    }
    if (id === 11 && j === -2) continue;
    if (id === 11 && j === -1) {
      gear();
      spare(-0.449, y, 83, 1);
      continue;
    }
    if (id === 50 && j === 0) {
      valve();
      continue;
    }
    if (id === 50 && j === -1) {
      bearing(-0.13, y, Yellow, 1.37);
      spare(0.42, y, 103, 1.12);
      continue;
    }
    if (id === 50 && j === -2) {
      shroud(-0.186, y, Yellow, 0.39);
      spare(0.459, y, 76, 0.91);
      continue;
    }
    if (id === 11 && j === 0) {
      for (const dx of [-0.333, 0.333]) {
        studs(dx, y + 0.206, 0.448, 0.111, 5, 0.008);
        ring(dx, y + 0.206, 0.44, 0.085, 0.065, 0.019, Plug);
      }
      for (const dx of [-0.333, 0.333]) ring(dx, y + 0.206, 0.167, 0.145, 0.066, 0.278, Pine);
      for (const h of [0.091, 0.313]) bar(0, y + h, 0.307, 0.535, 0.074, 0.239, Pine);
      bar(0.062, 0.201, 0.284, 0.073, 0.179, 0.177, Pine, -0.32);
      feet(0, y, 0.331, 0.068);
      continue;
    }
    const seed = id * 43 + (j + 2) * 17;
    const side = seed % 2 ? 1 : -1;
    if (seed % 5 === 1 || (id === 10 && j === -1)) {
      shroud(0, y, seed % 3 ? Pine : Oxide, 0.324 + 0.052 * sin(seed));
      if (width > 1.46) spare(0.566 * side, y, seed, 0.72);
    } else if (seed % 5 === 3) {
      bearing(-0.254 * side, y, seed % 4 ? Pine : Yellow, 1 + 0.23 * sin(seed));
      spare(0.254 * side, y, seed, 0.99);
    } else {
      const count = width > 1.49 && seed % 3 ? 4 : 3;
      const pitch = (width - 0.185) / count;
      for (let i = 0; i < count; i++) {
        if (i === 1 && seed % 7 === 0) continue;
        const x = (i - (count - 1) / 2) * pitch + 0.027 * sin(i + seed);
        spare(x, y, seed + 11 * i, 0.93 + 0.086 * cos(seed + i));
      }
    }
  }
  return mergeGeometries(pieces);
}

export function patternLoft(b: LevelBuilder, r: Run, span: number) {
  const material = patternFinish();
  for (let k = 0; k < 3; k++) {
    const id = r.edge * 10 + k;
    mount(b, r, r.length / 2 + (k - 1) * span, 'Pattern rack ' + id, (level) => stock(level, id, span - 0.004), material);
  }
}

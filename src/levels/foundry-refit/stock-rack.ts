import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cbox, cyl, front, lathe, rod, taper, torus } from '../../render/models';
import { hash } from '../kit/paint';
import type { G, V3 } from '../kit/shape';
import { Finish } from './stock-finish';

export const loaded = -7,
  cleared = -11;
const { PI, sin, cos } = Math;
const sides = [-1, 1];
const diameter = 0.244;

// Blank space survives mounting. The finish knows the distance to each arris,
// even after the shelf is bent or the whole rack follows the gallery curve.
export function rackGeometry(bay: number, close: boolean) {
  const pieces: G[] = [];
  function put(g: G, type: Finish, at: V3, size: V3 = [0, 0, 0], heat = 0) {
    const p = g.getAttribute('position'),
      data = new Float32Array(p.count * 4),
      bounds = new Float32Array(p.count * 4);
    const seed = hash(bay, type, ...at);
    for (let i = 0; i < p.count; i++) {
      data.set([p.getX(i), p.getY(i), p.getZ(i), seed], 4 * i);
      bounds.set([size[0] / 2, size[1] / 2, size[2] / 2, type], 4 * i);
    }
    for (const key of Object.keys(g.attributes)) if (key !== 'position' && key !== 'normal') g.deleteAttribute(key);
    if (!g.index) g.setIndex(Array.from({ length: p.count }, (_, i) => i));
    g.setAttribute('blank', new T.BufferAttribute(data, 4));
    g.setAttribute('extent', new T.BufferAttribute(bounds, 4));
    g.setAttribute('heat', new T.BufferAttribute(new Float32Array(p.count).fill(heat), 1));
    g.translate(...at);
    pieces.push(g);
  }
  function block(type: Finish, at: V3, size: V3, bevel = 0.006) {
    put(close ? cbox(...size, bevel) : new T.BoxGeometry(...size), type, at, size);
  }
  for (const x of [-0.742, 0.742]) {
    for (const z of [-1.174, 1.124]) {
      block(Finish.Frame, [x, 3.52, z], [0.11, 6.96, 0.122], 0.009);
      block(Finish.Frame, [x, 0.025, z], [0.212, 0.05, 0.214]);
      if (!close) continue;
      for (const s of sides) {
        const a = x + s * 0.079,
          b = z - 0.076;
        put(cyl(0.022, 0.006, 12), Finish.Wire, [a, 0.053, b]);
        put(cyl(0.014, 0.017, 6), Finish.Frame, [a, 0.0645, b]);
        put(cyl(0.008, 0.008, 10), Finish.Wire, [a, 0.077, b]);
      }
    }
    block(Finish.Frame, [x, 0.092, -0.025], [0.092, 0.096, 2.17]);
  }
  const empty = bay === cleared;
  for (let j = 0; j < (empty ? 6 : 2); j++) {
    const y = 0.2 + j * 1.12;
    function shelf(type: Finish, at: V3, size: V3) {
      if (j !== 1 || !empty) return block(type, at, size);
      // The unloaded lip has yielded locally, the rear seat is still straight.
      const g = new T.BoxGeometry(...size, 32, 1, 4),
        p = g.getAttribute('position');
      put(g, type, at, size);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          depth = (1.16 - p.getZ(i)) / 2.32;
        p.setY(i, p.getY(i) - 0.155 * depth * depth * Math.exp(-(((x + 0.09) / 0.253) ** 2)) * (1 - (x / 0.69) ** 2));
      }
      g.computeVertexNormals();
    }
    shelf(Finish.Orange, [0, y, 0], [1.38, 0.118, 2.32]);
    shelf(empty ? Finish.Ghost : Finish.Bed, [0, y + 0.082, 0], [1.344, 0.046, 2.222]);
    if (close)
      for (const x of [-0.657, 0.657]) {
        block(Finish.Frame, [x, y, -1.17], [0.064, 0.113, 0.018], 0.003);
        for (const h of [-0.03, 0.03]) put(cyl(0.012, 0.014, 6).rotateX(PI / 2), Finish.Wire, [x, y + h, -1.186]);
      }
    if (empty) continue;
    const base = y + 0.105,
      timber = j ? 0.061 : 0.108;
    // Short runners and a transverse packing board distribute the bearing
    // across both rows. The exposed fibres have burst out along the grain.
    for (const s of sides) {
      const x = s * 0.47;
      block(Finish.Oak, [x, base + timber / 2, -0.026], [0.172, timber, 2.082], 0.009);
      if (close)
        for (let i = 0; i < (j ? 4 : 17); i++) {
          const r = hash(i, s, j),
            l = 0.033 + 0.156 * r;
          put(
            taper(0.02, l, 0.011, 0.001, 0.002, 0.001)
              .rotateZ(s * (1.32 + r * 0.49))
              .rotateY(s * (-0.31 - r * 0.4)),
            Finish.Splinter,
            [x - s * (0.012 + 0.074 * hash(i, j)), base + timber - 0.011 + r * 0.016, -1.055],
          );
        }
    }
    // Leave slots under the bundle for the two transverse bindings.
    if (j) block(Finish.Oak, [0, base + timber + 0.004, 0], [1.3, 0.008, 2.054], 0.002);
    const planks = j
      ? [
          [-1.027, -0.863],
          [-0.837, 0.677],
          [0.703, 1.027],
        ]
      : [[-1.027, 1.027]];
    const slot = 1.5 * diameter;
    const widths = j
      ? [
          [-0.65, -slot - 0.009],
          [-slot + 0.009, slot - 0.009],
          [slot + 0.009, 0.65],
        ]
      : [[-0.65, 0.65]];
    for (const [lo, hi] of planks)
      for (const [left, right] of widths)
        block(
          Finish.Oak,
          [(left + right) / 2, base + timber + (j ? 0.015 : 0.011), (lo + hi) / 2],
          [right - left, j ? 0.014 : 0.022, hi - lo],
          0.004,
        );
    const seat = base + timber + 0.022;
    if (j === 0) {
      for (let row = 0; row < 2; row++)
        for (let i = -1; i <= 1; i++) {
          const size: V3 = [0.406, 0.326, 1.97 + 0.089 * hash(row, i, 1)];
          // A torn perimeter on the sheared ends, with broad flats left
          // along the bearing faces. Keep a real bevel through every nick.
          const outline: [number, number][] = [];
          for (let k = 0; k < 4; k++) {
            const a = (k * PI) / 2,
              w = k % 2 ? 0.163 : 0.203,
              h = k % 2 ? 0.203 : 0.163;
            for (let t = 0; t <= 14; t++) {
              const u = (w - 0.021) * (t / 7 - 1),
                v = -h + 0.006 * hash(i, row, k, t) ** 2;
              outline.push([u * cos(a) - v * sin(a), u * sin(a) + v * cos(a)]);
            }
          }
          const g = close ? front(outline, size[2], 0.012) : new T.BoxGeometry(...size);
          put(g, Finish.Cast, [0.415 * i, seat + 0.163 + 0.326 * row, 0.012], size, 57412);
        }
    } else bundle(seat);
    if (close)
      for (let i = 0; i < (j ? 54 : 215); i++) {
        const floor = !j && i % 2 === 0,
          r = hash(bay, i, j),
          x = (hash(i, 11) - 0.5) * 1.25;
        const z = floor ? -1.18 - 0.33 * r * r : -1.048 - 0.06 * r;
        const flake = cyl(0.006 + 0.033 * hash(i, 9), 0.004, 5, 0.004 + 0.026 * r)
          .scale(1, 0.9, 0.56)
          .rotateY(8 * r);
        put(flake, Finish.Scale, [x, (floor ? 0 : base) + 0.002, z]);
      }
  }
  function bundle(seat: number) {
    const d = diameter,
      r = d / 2;
    for (let row = 0; row < 2; row++)
      for (let i = -2; i <= 2; i++) {
        const h = 0.998 + 0.028 * hash(row, i, 2);
        const profile: [number, number][] = [
          [0, -h],
          [r - 0.009, -h],
        ];
        for (let k = 0; k <= 12; k++) profile.push([r - 0.002 * (k % 2), (h - 0.012) * (k / 6 - 1)]);
        profile.push([r - 0.009, h], [0, h]);
        const g = (close ? lathe(profile, 36) : cyl(r, 2 * h, 16)).rotateX(PI / 2);
        put(g, Finish.Round, [i * d, seat + r + row * d, 0], [d, d, 2 * h], 57826);
      }
    for (const s of sides)
      for (const z of [-0.72, 0.72]) {
        put(
          front(
            [
              [0, 0],
              [0.095, 0],
              [0.095, 0.083],
              [0.068, 0.083],
              [0.054, 0.045],
            ],
            0.155,
            0.003,
          ).rotateY(s < 0 ? PI : 0),
          Finish.Oak,
          [s * 0.536, seat, z],
        );
      }
    if (!close) return;
    const mid = seat + d;
    function wire(path: V3[]) {
      const curve = new T.CatmullRomCurve3(
        path.map((v) => new T.Vector3(...v)),
        true,
      );
      put(new T.TubeGeometry(curve, path.length * 3, 0.005, 6, true), Finish.Wire, [0, 0, 0]);
    }
    // Two transverse ties bear on the outer rolls. Longitudinal returns
    // lock the two courses together and trap the centre binding at each end.
    for (const z of [-0.85, 0.69]) {
      const path: V3[] = [];
      for (let k = 0; k < 4; k++)
        for (let j = 0; j <= 6; j++) {
          const a = ((k + j / 6) * PI) / 2;
          path.push([(k === 0 || k === 3 ? 2 : -2) * d + (r + 0.006) * cos(a), mid + (k < 2 ? r : -r) + (r + 0.006) * sin(a), z]);
        }
      wire(path);
    }
    function loop(a: number, b: number, point: (u: number, v: number) => V3) {
      const path: V3[] = [];
      for (const s of sides) {
        for (let i = -8; i <= 8; i++) path.push(point((s * a * i) / 8, -s * b));
        for (let i = -16; i <= 16; i++) path.push(point(s * a, (s * b * i) / 16));
      }
      wire(path);
    }
    // Tension seats the returns in the valleys between two bars.
    const valley = Math.sqrt((r + 0.005) ** 2 - r ** 2);
    loop(2 * d + valley, 1.034, (u, v) => [u, mid, v]);
    for (const s of sides) {
      loop(r + valley, 1.042, (u, v) => [s * 1.5 * d, mid + u, v]);
      for (const end of sides) {
        for (let j = -2; j <= 2; j++)
          put(torus(0.012, 0.0034, 5, 12).rotateY(PI / 2), Finish.Wire, [s * 1.5 * d + j * 0.007, mid, end * 1.038]);
        put(rod([0, 0, 0], [s * 0.04, 0.021, end * 0.009], 0.0035, 6), Finish.Wire, [s * (1.5 * d + 0.014), mid, end * 1.046]);
      }
    }
  }
  return mergeGeometries(pieces);
}

export function stockRack(bay: number, material: T.Material, x: number, z: number, yaw: number) {
  const near = rackGeometry(bay, true),
    far = rackGeometry(bay, false);
  const mesh = new T.Mesh(mergeGeometries([near, far]), material);
  mesh.geometry.setDrawRange(0, near.index!.count);
  mesh.position.set(x, 2, z);
  mesh.rotation.y = yaw;
  mesh.name = 'Gallery stock ' + (20 + bay);
  const n = near.index!.count,
    f = far.index!.count;
  mesh.onBeforeRender = (_r, _s, camera) => {
    const close = camera.position.distanceToSquared(mesh.position) < 81;
    mesh.geometry.setDrawRange(close ? 0 : n, close ? n : f);
  };
  return mesh;
}

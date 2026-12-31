import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cbox, cyl, front, lathe } from '../../render/models';
import { hash } from '../kit/paint';
import type { G, V3 } from '../kit/shape';
import { ingot } from './layout';
import { Finish } from './stock-finish';

export const loaded = -7,
  cleared = -11;
const { PI, sin, cos } = Math;
const sides = [-1, 1];
const diameter = 0.244;

// Bottom shelf first. An omitted tier is swept clean. Keep the tallest
// silhouette on the entry bend and the torn binding facing the pit.
// Section counts and pitch in metres. The short lot is a single row of four.
const sections = {
  drawn: [1, 2, 0.56],
  plates: [1, 3, 1.18],
  deep: [1, 5, 1.18],
  hex: [5, 3, 0.226],
  short: [4, 1, 0.186],
  shifted: [6, 2, 0.186],
  covered: [6, 3, 0.186],
  tube: [6, 3, 0.186],
};
type Section = keyof typeof sections;
type Load = Section | 'billets' | 'rounds' | 'runners' | 'bin';
const loads: Record<number, (Load | null)[]> = {
  [-19]: ['plates', 'hex', 'tube', 'tube'],
  [-15]: ['drawn', 'runners', 'short', null, 'hex'],
  [cleared]: [],
  [loaded]: ['billets', 'rounds', 'hex', 'short'],
  [-3]: ['bin', 'short', null, 'tube', 'tube'],
  1: ['plates', 'shifted', 'runners', 'hex'],
  5: ['billets', 'covered', 'short', 'tube'],
  9: [],
  13: ['deep', 'plates', 'hex', null, 'short'],
  17: ['billets', 'hex', 'tube', 'short', 'tube', 'short'],
};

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
    const bevelled = close && (type !== Finish.Frame || at[1] < 0.2 || at[2] < -1);
    put(bevelled ? cbox(...size, bevel) : new T.BoxGeometry(...size), type, at, size);
  }
  for (const x of [-0.742, 0.742]) {
    for (const z of [-1.174, 1.124]) {
      block(Finish.Upright, [x, 3.52, z], [0.11, 6.96, 0.122], 0.009);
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
  if (bay === -15 || bay === -3 || bay === 13) {
    const x = bay === -3 ? -0.742 : 0.742;
    block(Finish.Frame, [x, 6.93, 1.37], [0.107, 0.104, 0.48]);
    block(Finish.Frame, [x, 6.93, 1.56], [0.252, 0.22, 0.048]);
  }
  // A channel at each end and two bearers under the folded decking.
  // Keep the mill coordinates before folding so rust follows the crease.
  const pivot = -0.09;
  function drop(x: number) {
    return 0.147 * Math.max(0, 1 - Math.abs(x - pivot) / (x < pivot ? 0.6 : 0.78));
  }
  function shelf(y: number, broken: boolean, occupied: boolean) {
    function beam(at: V3, size: V3, flange = false) {
      const type = broken ? Finish.Crease : Finish.Orange;
      if (!broken) return block(type, at, size, 0.003);
      const g = new T.BoxGeometry(...size, close ? 46 : 6, 1, 1),
        p = g.getAttribute('position');
      put(g, type, at, size);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          dx = x - pivot;
        const wrinkle = flange ? 0.021 * Math.exp((-dx * dx) / 0.003) * cos(dx * 93) : 0;
        p.setXYZ(i, x, p.getY(i) - drop(x) + wrinkle, p.getZ(i) - wrinkle * 0.67);
      }
      g.computeVertexNormals();
    }
    beam([0, y, -1.145], [1.38, 0.094, 0.026]);
    for (const s of sides) beam([0, y + s * 0.053, -1.114], [1.38, 0.012, 0.096], s < 0);
    block(Finish.Frame, [0, y, 1.11], [1.38, 0.118, 0.081]);
    for (const z of [-0.38, 0.43]) {
      if (!close || y > 3) {
        put(new T.BoxGeometry(1.38, 0.098, 0.052), Finish.Frame, [0, y + 0.003, z], [1.38, 0.098, 0.052]);
        continue;
      }
      block(Finish.Frame, [0, y + 0.003, z], [1.38, 0.086, 0.028]);
      for (const s of sides) block(Finish.Frame, [0, y + 0.003 + s * 0.049, z], [1.38, 0.012, 0.092], 0.002);
    }
    for (const x of [-0.654, 0.654]) {
      block(Finish.Frame, [x, y - 0.017, -0.01], [0.064, 0.083, 2.19]);
      const loose = broken && x < 0;
      const plate = close ? cbox(0.094, 0.118, 0.016, 0.003) : new T.BoxGeometry(0.094, 0.118, 0.016);
      if (loose) plate.translate(0, 0.032, 0).rotateX(-0.57).rotateZ(0.24).translate(0, -0.032, 0);
      put(plate, Finish.Frame, [x, y, -1.168], [0.094, 0.118, 0.016]);
      if (!close || y > 3) continue;
      for (const h of [-0.032, 0.032]) {
        const snapped = loose && h > 0;
        const washer = cyl(0.016, 0.004, 10)
          .rotateX(PI / 2)
          .translate(0, h, -0.01);
        if (loose) washer.translate(0, 0.032, 0).rotateX(-0.57).rotateZ(0.24).translate(0, -0.032, 0);
        put(washer, Finish.Contact, [x, y, -1.168]);
        if (!snapped) put(cyl(0.012, 0.014, 6).rotateX(PI / 2), Finish.Wire, [x, y + h, -1.186]);
        else put(cyl(0.008, 0.009, 9).rotateX(PI / 2), Finish.Crust, [x, y + h, -1.162]);
      }
    }

    const pitch = 0.168;
    for (let k = 0; k < 8; k++) {
      const x = (k + 0.5) * pitch - 0.672,
        slipped = broken && (k === 3 || k === 4);
      const type = broken ? Finish.Scar : occupied ? Finish.Bed : Finish.Ghost;
      // Each pan has an open underside, two downturned edges and a narrow return.
      function fold(at: V3, size: V3) {
        if (!broken) return put(new T.BoxGeometry(...size), type, at, size);
        const g = new T.BoxGeometry(...size, 2, 1, 3),
          p = g.getAttribute('position');
        put(g, type, at, size);
        for (let i = 0; i < p.count; i++) {
          const u = p.getX(i),
            z = p.getZ(i),
            bend = Math.max(0, (-z - 0.38) / 0.731);
          const lift = slipped ? 0.079 * Math.max(0, (u - x) / pitch + 0.5) * bend : 0;
          p.setXYZ(i, u, p.getY(i) - drop(u) * bend + lift, z - (slipped ? 0.061 : 0));
        }
        g.computeVertexNormals();
      }
      if (!close && !broken) {
        // Drop the hidden rear caps, keeping the U profile and sharp corners.
        const points = [
          -0.081, 0.059, -0.081, 0.105, 0.081, 0.105, 0.081, 0.059, 0.073, 0.059, 0.073, 0.097, -0.073, 0.097, -0.073, 0.059,
        ];
        const vertices: number[] = [],
          indices: number[] = [];
        for (const z of [-1.111, 1.111]) for (let i = 0; i < 16; i += 2) vertices.push(points[i], points[i + 1] - 0.082, z);
        for (const k of [0, 1, 2, 3, 4, 5, 6]) indices.push(k, k + 8, k + 1, k + 1, k + 8, k + 9);
        indices.push(7, 15, 0, 0, 15, 8);
        indices.push(0, 1, 6, 0, 6, 7, 1, 2, 5, 1, 5, 6, 2, 3, 4, 2, 4, 5);
        const pan = new T.BufferGeometry()
          .setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
          .setIndex(indices)
          .toNonIndexed();
        pan.computeVertexNormals();
        put(pan, type, [x, y + 0.082, 0], [0.162, 0.046, 2.222]);
        continue;
      }
      fold([x, y + 0.101, 0], [0.162, 0.008, 2.222]);
      for (const side of sides) fold([x + side * 0.077, y + 0.078, 0], [0.008, 0.038, 2.222]);
    }
  }
  const schedule = loads[bay];
  for (let j = 0; j < 6; j++) {
    const y = 0.2 + j * 1.12;
    const load = schedule[j];
    shelf(y, bay === cleared && j === 1, !!load);
    if (!load) {
      if (j === 1 && (bay === cleared || bay === 9)) remnants(y + 0.105);
      continue;
    }
    const heat = 61000 + (bay + 19) * 83 + j * 37;
    if (load === 'bin') {
      offcuts(y + 0.105, heat);
      continue;
    }
    const base = y + 0.105,
      timber = j ? 0.061 : 0.108;
    // Short runners and a transverse packing board distribute the bearing
    // across both rows. The exposed fibres have burst out along the grain.
    for (const s of sides) {
      const x = s * 0.47;
      block(Finish.Oak, [x, base + timber / 2, -0.026], [0.172, timber, 2.082], 0.009);
      if (close && (bay === loaded || load === 'drawn'))
        for (let i = 0; i < (j ? 4 : 17); i++) {
          const r = hash(i, s, j),
            l = 0.033 + 0.156 * r;
          put(
            new T.ConeGeometry(0.009, l, 3)
              .translate(0, l * 0.39, 0)
              .rotateZ(s * (1.32 + r * 0.49))
              .rotateY(s * (-0.31 - r * 0.4)),
            Finish.Splinter,
            [x - s * (0.012 + 0.074 * hash(i, j)), base + timber - 0.011 + r * 0.016, -1.055],
          );
        }
    }
    if (load === 'runners') continue;
    const seat = base + timber + 0.022;
    if (load !== 'billets' && load !== 'rounds') {
      cargo(load, seat, heat);
      continue;
    }
    // Leave slots under the bundle for the two transverse bindings.
    if (j) block(Finish.Oak, [0, base + timber + 0.002, 0], [1.3, 0.004, 2.054], 0.002);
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
          [(left + right) / 2, base + timber + (j ? 0.013 : 0.011), (lo + hi) / 2],
          [right - left, j ? 0.018 : 0.022, hi - lo],
          0.004,
        );
    if (load === 'billets') {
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
              const u = (w - 0.022 - 0.015 * hash(i, row, k)) * (t / 7 - 1),
                v = -h + (k % 2 ? 0.011 : 0.005) * hash(i, row, k, t) ** 2;
              outline.push([u * cos(a) - v * sin(a), u * sin(a) + v * cos(a)]);
            }
          }
          const g = close ? front(outline, size[2], 0.014 + 0.009 * hash(i, row, 8)) : new T.BoxGeometry(...size);
          const centre: V3 = [0.415 * i, seat + 0.163 + 0.326 * row, 0.012];
          put(g, Finish.Cast, centre, size, bay === loaded ? 57412 : heat);
          if (close)
            for (let n = 0; n < 30; n++) {
              const u = hash(n, i, row);
              curl(
                [centre[0] + (hash(i, n, 2) - 0.5) * 0.34, centre[1] + 0.142 - u * 0.009, 0.012 - size[2] / 2 + 0.0007],
                0.006 + 0.014 * u,
                n,
                Finish.Crust,
              );
            }
        }
    } else bundle(seat);
    if (close && bay === loaded)
      for (let i = 0; i < (j ? 74 : 480); i++) {
        const floor = !j && i % 5 !== 0;
        const r = hash(bay, i, j),
          x = (hash(i, 11) - 0.5) * 1.24;
        const z = floor ? -1.155 - 0.34 * r ** 2.45 : -1.043 - 0.052 * r;
        const radius = 0.0015 + 0.0235 * hash(i, 9) ** 2.55;
        const at: V3 = [x, floor ? 0 : base, z];
        curl(at, radius, i, Finish.Scale);
      }
  }
  // A thin broken scale curls up at one edge. A small footprint underneath
  // anchors the flake to the plate, even where the upward face turns away.
  function curl(at: V3, r: number, i: number, type: Finish) {
    const pos: number[] = [0, 0.0016, 0],
      idx: number[] = [];
    for (let k = 0; k < 6; k++) {
      const a = (2 * PI * k) / 6,
        scale = r * (0.53 + 0.47 * hash(i, k, 7));
      pos.push(scale * cos(a), 0.00055 + (k === 0 ? r * 0.28 : 0.00065 * hash(i, k)), scale * 0.67 * sin(a));
      idx.push(0, 1 + ((k + 1) % 6), k + 1);
    }
    // Roll the exposed edge down into a dark contact rim. A flat
    // shadow disc here shares a plane with the deck at grazing angles.
    if (type === Finish.Scale && r > 0.007) {
      for (let k = 0; k < 6; k++) {
        const a = k + 1,
          b = ((k + 1) % 6) + 1;
        pos.push(pos[a * 3] * 1.14, 0, pos[a * 3 + 2] * 1.14);
        idx.push(a, b, b + 6, a, b + 6, a + 6);
      }
    }
    const g = new T.BufferGeometry().setIndex(idx).setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    g.rotateY(i * 2.39);
    if (type === Finish.Crust) g.rotateX(-PI * 0.39);
    put(g, type, at);
  }
  function wire(path: V3[], radius = 0.009, closed = true, segments = path.length + 8, finish = Finish.Wire) {
    const curve = new T.CatmullRomCurve3(
      path.map((v) => new T.Vector3(...v)),
      closed,
    );
    put(
      new T.TubeGeometry(curve, close ? segments : Math.max(path.length, Math.ceil(segments / 3)), radius, close ? 7 : 4, closed),
      finish,
      [0, 0, 0],
    );
  }

  function remnants(deck: number) {
    if (bay === cleared) {
      // The right-hand pans missed the fork. The coil has unwound a turn.
      const turns: V3[] = [];
      for (let i = 0; i <= 84; i++) {
        const t = i / 84,
          a = t * 8.7 * PI,
          radius = 0.118 + 0.011 * sin(a * 0.73) + 0.038 * t ** 8;
        turns.push([0.435 + radius * cos(a), deck + 0.008 + 0.049 * (1 - t), -0.844 + radius * sin(a)]);
      }
      turns.push(
        [0.34, deck + 0.009, -0.977],
        [0.43, deck + 0.012, -1.058],
        [0.551, deck + 0.014, -1.034],
        [0.611, deck + 0.034, -1.005],
      );
      // Follow the same crease as the pan under the unwound tail.
      for (const point of turns) point[1] -= drop(point[0]) * Math.max(0, (-point[2] - 0.38) / 0.731);
      wire(turns, 0.006, false, 152, Finish.Tie);
      return;
    }
    // Flattened, thumb out, the gauntlet cuff still holding its shape. It lies across the shelf: end on, fingers read as buns.
    const first = pieces.length;
    const palm = new T.SphereGeometry(1, close ? 16 : 8, close ? 10 : 5).scale(0.077, 0.023, 0.082);
    put(palm, Finish.Hide, [-0.218, deck + 0.022, -0.898]);
    const cuff = lathe(
      [
        [0.042, -0.057],
        [0.078, 0.042],
        [0.078, 0.056],
        [0.066, 0.056],
        [0.04, -0.036],
      ],
      close ? 18 : 9,
    )
      .rotateX(PI / 2)
      .scale(1, 0.48, 1);
    put(cuff, Finish.Hide, [-0.219, deck + 0.038, -0.802]);
    put(new T.TorusGeometry(0.077, 0.005, 5, 18).scale(1, 0.48, 1), Finish.Tie, [-0.219, deck + 0.038, -0.757]);
    for (let i = 0; i < 4; i++) {
      const x = -0.269 + i * 0.034,
        tip = -1.038 + 0.013 * (i - 1) ** 2;
      wire(
        [
          [x, deck + 0.022, -0.931],
          [x + 0.003, deck + 0.03, -0.978],
          [x + 0.011, deck + 0.019, tip],
          [x + 0.019, deck + 0.013, tip - 0.008],
        ],
        0.016,
        false,
        11,
        Finish.Hide,
      );
    }
    wire(
      [
        [-0.17, deck + 0.02, -0.888],
        [-0.127, deck + 0.028, -0.902],
        [-0.112, deck + 0.021, -0.949],
      ],
      0.02,
      false,
      10,
      Finish.Hide,
    );
    for (const g of pieces.slice(first)) g.translate(0.2, 0, 0.9).rotateY(-1.15).translate(-0.24, 0, -0.93);
    put(
      cyl(0.012, 0.096, 10)
        .rotateZ(PI / 2)
        .rotateY(-0.41),
      Finish.Chalk,
      [0.126, deck + 0.012, -1.01],
    );
    put(
      cyl(0.009, 0.022, 7)
        .rotateZ(PI / 2)
        .rotateY(0.68),
      Finish.Chalk,
      [0.195, deck + 0.009, -0.996],
    );
  }

  function offcuts(base: number, heat: number) {
    // Open skip with a dropped front lip and two lifting eyes.
    block(Finish.Frame, [0, base + 0.035, 0], [1.27, 0.07, 1.94]);
    for (const s of sides) {
      block(Finish.Orange, [s * 0.62, base + 0.32, 0], [0.03, 0.52, 1.93]);
      block(Finish.Frame, [s * 0.62, base + 0.59, 0], [0.056, 0.039, 1.94]);
      block(Finish.Frame, [0, base + (s < 0 ? 0.19 : 0.32), s * 0.959], [1.21, s < 0 ? 0.26 : 0.52, 0.03]);
      if (close) {
        put(new T.TorusGeometry(0.055, 0.013, 6, 14), Finish.Wire, [s * 0.52, base + 0.342, -0.963]);
        block(Finish.Orange, [s * 0.52, base + 0.185, -0.99], [0.076, 0.302, 0.03]);
      }
    }
    block(Finish.Orange, [0, base + 0.324, -0.964], [1.28, 0.032, 0.059]);
    for (let row = 0; row < 5; row++)
      for (let i = 0; i < 5 - (row % 2); i++) {
        const h = 0.36 + 0.51 * hash(i, row, 13);
        const radius = 0.077 + 0.033 * hash(row, i);
        const g = cyl(radius, h, i % 3 ? (close ? 18 : 8) : 6).rotateX(PI / 2);
        const at: V3 = [(i - 2 + (row % 2) / 2) * 0.237, base + 0.07 + h / 2, -0.81 + row * 0.265];
        put(g, Finish.Round, at, [2 * radius, 2 * radius, h], heat);
        g.translate(-at[0], -at[1], -at[2])
          .rotateX(-PI / 2)
          .translate(...at);
      }
  }

  function cargo(load: Section, seat: number, heat: number) {
    const ties = [-0.754, 0.654];
    // Packing boards stop either side of each band.
    for (const [a, b] of [
      [-1.04, ties[0] - 0.013],
      [ties[0] + 0.013, ties[1] - 0.013],
      [ties[1] + 0.013, 1.04],
    ])
      block(Finish.Oak, [0, seat - 0.011, (a + b) / 2], [1.29, 0.022, b - a], 0.003);
    const drawn = load === 'drawn',
      shifted = load === 'shifted';
    const plate = load === 'plates' || load === 'deep' || drawn;
    const hex = load === 'hex';
    const [columns, rows, pitch] = sections[load];
    // The top row settles into the valleys when the front binding lets go.
    const slip = shifted ? pitch / 2 : 0;
    const settle = slip * (2 - Math.sqrt(3));
    const rise = plate ? 0.115 : hex ? pitch * 0.8660254 : pitch;
    const spacer = plate ? 0.048 : 0;
    const height = rows * rise + (rows - 1) * spacer;
    const centre = drawn ? -0.29 : load === 'short' ? 0.192 : 0;
    const half = (columns * pitch) / 2;
    for (let row = 0; row < rows; row++) {
      const bottom = seat + row * (rise + spacer) - row * settle;
      if (plate && row)
        for (const side of sides) block(Finish.Oak, [centre + side * half * 0.69, bottom - spacer / 2, 0], [0.087, spacer, 1.92]);
      for (let i = 0; i < columns; i++) {
        const shift = shifted ? 0.036 + row * slip : 0;
        const x = centre + (i - (columns - 1) / 2) * pitch + shift;
        const h = 0.974 + 0.051 * hash(heat, row, i);
        if (plate) {
          const size: V3 = [pitch, rise, h * 2];
          put(close ? cbox(...size, 0.009) : new T.BoxGeometry(...size), Finish.Cast, [x, bottom + rise / 2, 0], size, heat);
          continue;
        }
        const r = pitch / 2;
        const g = hex
          ? cyl(r, 2 * h, 6).rotateY(PI / 6)
          : close
            ? lathe(
                [
                  [r * 0.74, h],
                  [r * 0.74, -h],
                  [r - 0.005, -h],
                  [r, -h + 0.005],
                  [r, h - 0.005],
                  [r - 0.005, h],
                  [r * 0.74, h],
                ],
                seat > 3 ? 14 : 20,
              )
            : lathe(
                [
                  [r * 0.74, h],
                  [r * 0.74, -h],
                  [r, -h],
                  [r, h],
                ],
                12,
              );
        // Keep the ends in blank space for saw marks even on the slipped row.
        const at: V3 = [x, bottom + rise / 2, shifted ? -0.14 : 0];
        put(g.rotateX(PI / 2), hex ? Finish.Hex : Finish.Tube, at, [pitch, rise, 2 * h], heat);
      }
    }
    if (shifted) {
      // One roll is trapped between the fallen chock and front post.
      block(Finish.Oak, [0.641, seat + (pitch - settle) / 2, -0.108], [0.092, pitch - settle, 1.94]);
    }
    if (!plate && !hex) {
      for (const side of sides) {
        if (shifted && side > 0) continue;
        for (const z of [-0.54, 0.49])
          block(Finish.Oak, [centre + side * (half + 0.015) + (shifted ? 0.036 : 0), seat + 0.032, z], [0.037, 0.064, 0.172]);
      }
    }
    for (const z of ties) {
      const l = centre - half - 0.009 + (shifted ? 0.036 : 0),
        right = centre + half + 0.009 + (shifted ? 0.036 : 0);
      const top = seat + height + 0.009 - settle;
      if (shifted && z < 0) {
        // The stored tension throws the severed ends into opposing curls.
        wire(
          [
            [right, seat - 0.009, z],
            [0, seat - 0.009, z],
            [l + 0.065, seat - 0.009, z],
            [l, seat + 0.01, z],
            [l - 0.056, seat + 0.113, -0.956],
            [l - 0.06, seat + 0.214, -1.135],
            [-0.539, seat + 0.303, -1.21],
            [-0.407, seat + 0.316, -1.241],
            [-0.282, seat + 0.254, -1.243],
            [-0.234, seat + 0.138, -1.222],
            [-0.275, seat + 0.069, -1.204],
            [-0.338, seat + 0.077, -1.195],
          ],
          0.009,
          false,
          112,
          Finish.Tie,
        );
        wire(
          [
            [right, seat - 0.009, z],
            [right + 0.012, seat + 0.115, z],
            [right + 0.05, top - 0.052, -0.85],
            [0.592, top + 0.05, -1.076],
            [0.49, top + 0.097, -1.184],
            [0.345, top + 0.083, -1.217],
            [0.239, top + 0.009, -1.23],
            [0.211, top - 0.094, -1.222],
            [0.254, top - 0.159, -1.21],
            [0.314, top - 0.158, -1.199],
          ],
          0.009,
          false,
          76,
          Finish.Tie,
        );
        continue;
      }
      const corner = plate ? 0.01 : pitch * 0.26;
      const path: V3[] = [
        [l + corner, seat - 0.009, z],
        [right - corner, seat - 0.009, z],
        [right, seat + corner, z],
        [right + slip, top - corner, z],
        [right + slip - corner, top, z],
        [l + slip + corner, top, z],
        [l + slip, top - corner, z],
        [l, seat + corner, z],
      ];
      // Straight steel band between the shoulders, with a crimp on the crown.
      for (let i = 0; i < path.length; i++) {
        const a = new T.Vector3(...path[i]),
          b = new T.Vector3(...path[(i + 1) % path.length]);
        const d = b.clone().sub(a);
        put(new T.BoxGeometry(d.length() + 0.006, 0.014, 0.039).rotateZ(Math.atan2(d.y, d.x)), Finish.Wire, a.lerp(b, 0.5).toArray());
      }
      if (close) block(Finish.Frame, [centre + 0.127, top + 0.006, z], [0.091, 0.023, 0.049], 0.003);
    }
    if (load === 'covered') tarpaulin(seat + height);
  }

  function tarpaulin(top: number) {
    // The crowns carry the cloth. The pulled corner doubles back on
    // itself and the weight of the cord draws the opposite corner down.
    const nx = close ? 60 : 30,
      ny = close ? 40 : 14;
    const cloth = new T.PlaneGeometry(1, 1, nx, ny);
    const p = cloth.getAttribute('position');
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const u = i / nx,
          v = j / ny,
          drop = Math.max(0, 2 * v - 1),
          lip = Math.min(1, v * 2);
        const turn = Math.max(0, (u - 0.84) / 0.16);
        const fold = 0.022 * sin(24 * u + v * 5) + 0.012 * sin(53 * u - v * 7) + 0.006 * cos(86 * u + v * 2);
        const x = 0.566 - (1.06 - 0.32 * v) * u + 0.202 * turn ** 2 + 0.051 * drop * sin(8 * u + drop * 2);
        const sag = 0.024 * cos((PI * x) / 0.186) ** 2;
        const z = 1.024 - 2.06 * lip - drop * (0.026 + fold) - 0.057 * turn;
        const strap = Math.exp(-(((z + 0.754) * 11) ** 2)) + Math.exp(-(((z - 0.654) * 11) ** 2));
        const fall = 0.412 + 0.18 * Math.exp(-18 * u * u) - 0.173 * u + 0.054 * sin(10 * u + 0.2) + 0.028 * sin(23 * u);
        const y = top + 0.012 + (0.026 * strap - sag * (1 - strap) + Math.abs(fold) * 0.32 + 0.037 * turn) * (1 - drop) - drop * fall;
        p.setXYZ(j * (nx + 1) + i, x, y, z);
      }
    const edge = (i: number, j: number): V3 => new T.Vector3().fromBufferAttribute(p, j * (nx + 1) + i).toArray();
    // Give the doubled-back flap an underside.
    const index = Array.from(cloth.index!.array);
    for (let j = 0; j < ny; j++)
      for (let i = Math.floor(0.82 * nx); i < nx; i++) {
        const k = (j * nx + i) * 6;
        index.push(...index.slice(k, k + 6).reverse());
      }
    cloth.computeVertexNormals();
    cloth.setIndex(index);
    put(cloth, Finish.Canvas, [0, 0, 0]);
    wire(
      Array.from({ length: nx + 1 }, (_, i) => edge(i, ny)),
      0.006,
      false,
      nx,
      Finish.Canvas,
    );
    wire(
      Array.from({ length: ny + 1 }, (_, j) => edge(nx, j)),
      0.007,
      false,
      ny,
      Finish.Canvas,
    );
    const [x, y, z] = edge(Math.round(0.066 * nx), ny - Math.round(0.05 * ny));
    put(cyl(0.018, 0.006, 14).rotateX(PI / 2), Finish.Contact, [x, y, z - 0.009]);
    put(new T.TorusGeometry(0.021, 0.005, 6, 18), Finish.Wire, [x, y, z - 0.013]);
    wire(
      [
        [x, y, z - 0.011],
        [x - 0.009, y - 0.014, z - 0.041],
        [x - 0.014, y - 0.054, -1.19],
        [x - 0.019, y - 0.16, -1.223],
        [x - 0.025, y - 0.302, -1.224],
        [x - 0.049, y - 0.398, -1.216],
        [x - 0.071, y - 0.425, -1.207],
      ],
      0.006,
      false,
      34,
      Finish.Cord,
    );
  }
  function bundle(seat: number) {
    const d = diameter,
      r = d / 2;
    for (let row = 0; row < 2; row++)
      for (let i = -2; i <= 2; i++) {
        const h = 1.009 + 0.003 * hash(row, i, 2);
        const profile: [number, number][] = [
          [0, -h],
          [r - 0.009, -h],
        ];
        for (let k = 0; k <= 8; k++) profile.push([r - 0.002 * (k % 2), (h - 0.012) * (k / 4 - 1)]);
        profile.push([r - 0.009, h], [0, h]);
        const g = (close ? lathe(profile, 32) : cyl(r, 2 * h, 16)).rotateX(PI / 2);
        put(g, Finish.Round, [i * d, seat + r + row * d, 0], [d, d, 2 * h], 57826);
      }
    for (const s of sides)
      for (const z of [-0.62, 0.51]) {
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
    if (!close) {
      for (const z of [-0.85, 0.69]) {
        block(Finish.Wire, [0, seat + 2 * d + 0.009, z], [5 * d, 0.018, 0.018]);
        for (const side of sides) block(Finish.Wire, [side * (2.5 * d + 0.009), seat + d, z], [0.018, 2 * d, 0.018]);
      }
      for (const side of sides) block(Finish.Wire, [side * 1.5 * d, seat + d, -1.017], [0.018, 2 * d, 0.018]);
      return;
    }
    const mid = seat + d,
      gauge = 0.009;
    // Pull the transverse bindings across both flats, then around the four
    // shoulders. Intermediate tangent points keep the long runs straight.
    for (const z of [-0.85, 0.69]) {
      const path: V3[] = [];
      for (let k = 0; k < 4; k++) {
        for (let j = 0; j <= 6; j++) {
          const a = ((k + j / 6) * PI) / 2;
          path.push([(k === 0 || k === 3 ? 2 : -2) * d + (r + gauge) * cos(a), mid + (k < 2 ? r : -r) + (r + gauge) * sin(a), z]);
        }
        if (k % 2 === 0)
          for (let i = -7; i <= 7; i++) path.push([((k === 0 ? -1 : 1) * i * d) / 4, mid + (k === 0 ? 1 : -1) * (d + gauge), z]);
        else
          for (let i = -2; i <= 2; i++)
            path.push([(k === 1 ? -1 : 1) * (2 * d + r + gauge), mid + ((k === 1 ? -1 : 1) * i * r) / 3, z]);
      }
      wire(path);
    }
    // In the valleys the centre of the wire is one wire radius off each
    // roll. Both loops turn behind the sawn shoulder, under the cross ties.
    const valley = Math.sqrt((r + gauge) ** 2 - r * r);
    function loop(a: number, z: number, point: (u: number, v: number) => V3) {
      const path: V3[] = [];
      for (const s of sides) {
        for (let i = -8; i <= 8; i++) path.push(point((s * (a - 0.023) * i) / 8, -s * z));
        path.push(point(s * (a - 0.006), -s * (z - 0.006)));
        for (let i = -16; i <= 16; i++) path.push(point(s * a, (s * (z - 0.026) * i) / 16));
        path.push(point(s * (a - 0.006), s * (z - 0.006)));
      }
      wire(path, gauge, true, 108);
    }
    loop(2 * d + valley, 1.001, (u, v) => [u, mid, v]);
    for (const s of sides) {
      const x = s * 1.5 * d;
      loop(r + valley, 1.017, (u, v) => [x, mid + u, v]);
      for (const end of sides) {
        const knot: V3[] = [];
        for (let i = 0; i <= 42; i++) {
          const theta = (i * PI) / 6;
          knot.push([x + s * (i - 21) * 0.0014, mid + 0.017 * cos(theta), end * (1.009 + 0.019 * sin(theta))]);
        }
        knot.push(
          [x + s * 0.044, mid - 0.02, end * 1.025],
          [x + s * 0.054, mid - 0.004, end * 1.028],
          [x + s * 0.046, mid + 0.006, end * 1.021],
          [x + s * 0.029, mid + 0.004, end * 1.01],
        );
        wire(knot, 0.005, false, 53);
      }
    }
  }
  return mergeGeometries(pieces);
}

// Small groups keep the index ranges bounded. Each visible rack chooses
// its tier independently, even when a neighbour is nearer the camera.
export function stockRun(material: T.Material) {
  const run = new T.Group();
  for (const bays of [
    [-19, -15, -11],
    [-7, -3],
    [1, 5],
    [9, 13, 17],
  ])
    run.add(stockGroup(material, bays));
  return run;
}
function stockGroup(material: T.Material, bays: number[]) {
  const centres: T.Vector3[] = [];
  const bounds: T.Box3[] = [];
  const pieces: G[] = [];
  const offsets = [0];
  for (const bay of bays) {
    const [x, z] = ingot(bay, 77);
    const yaw = (bay * PI) / 180;
    centres.push(new T.Vector3(x, 3.6, z));
    for (const close of [false, true]) {
      const g = rackGeometry(bay, close);
      const local = g.getAttribute('position').clone();
      g.setAttribute('shelf', local);
      g.setAttribute('yaw', new T.BufferAttribute(new Float32Array(local.count).fill(yaw), 1));
      g.rotateY(yaw).translate(x, 2, z);
      if (close) {
        g.computeBoundingBox();
        bounds.push(g.boundingBox!.clone().expandByScalar(0.08));
      }
      pieces.push(g);
      offsets.push(offsets[offsets.length - 1] + g.index!.count);
    }
  }
  const geometry = mergeGeometries(pieces);
  const source = geometry.index!.array;
  const ranges: { start: number; count: number }[] = [];
  const slices: ArrayLike<number>[] = [];
  let count = 0;
  for (let mask = 0; mask < 1 << centres.length; mask++) {
    const start = count;
    for (let i = 0; i < centres.length; i++) {
      const slot = 2 * i + ((mask >> i) & 1);
      const slice = source.subarray(offsets[slot], offsets[slot + 1]);
      slices.push(slice);
      count += slice.length;
    }
    ranges.push({ start, count: count - start });
  }
  const indices = new Uint32Array(count);
  let cursor = 0;
  for (const slice of slices) {
    indices.set(slice, cursor);
    cursor += slice.length;
  }
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  geometry.setDrawRange(0, ranges[0].count);
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Gallery stock';
  const frustum = new T.Frustum(),
    projection = new T.Matrix4();
  const choose = (camera: T.Camera, seen: boolean) => {
    if (seen) frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    let mask = 0;
    for (let i = 0; i < centres.length; i++) {
      const centre = centres[i];
      const dx = centre.x - camera.position.x,
        dz = centre.z - camera.position.z;
      // 9 m clear of the footprint, including the projecting front plates.
      if (dx * dx + dz * dz < 10.6 ** 2 && (!seen || frustum.intersectsBox(bounds[i]))) mask |= 1 << i;
    }
    const { start, count } = ranges[mask];
    geometry.setDrawRange(start, count);
  };
  mesh.onBeforeRender = (_r, _s, camera) => choose(camera, true);
  // A shadow goes by distance alone. Left to the last view's choice, it changed as the player turned.
  mesh.onBeforeShadow = (_r, _o, camera) => choose(camera, false);
  return mesh;
}

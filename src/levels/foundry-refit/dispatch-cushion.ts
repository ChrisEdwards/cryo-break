import { Vector3 } from 'three';
import { tiered } from '../../render/tiers';
import { Part } from '../kit/paint';
import { Faces, ball, tube, type Vert, type V3 } from '../kit/shape';

const { PI, cos, sin, exp } = Math;

// A soft rectangular pad. Each row rolls a little farther over the welt.
// The depression is biased toward the back, under the sitter's weight.
function pad(back: boolean, id: number, steps: number) {
  const f = new Faces(),
    w = back ? 0.258 : 0.273,
    d = back ? 0.306 : 0.26;
  const rows = [
    [0.001, 1],
    [0.18, 1],
    [0.36, 1],
    [0.53, 0.99],
    [0.68, 0.97],
    [0.79, 0.92],
    [0.89, 0.77],
    [0.952, 0.52],
    [0.99, 0.28],
    [1, 0],
    [0.987, -0.27],
    [0.936, -0.51],
    [0.855, -0.62],
    [0.001, -0.62],
  ];
  const point = (a: number, i: number) => {
    const [r, h] = rows[i],
      x = cos(a),
      z = sin(a),
      k = r / (x ** 8 + z ** 8) ** 0.125;
    const u = k * x,
      v = k * z;
    const dent = back ? 0.022 * exp(-3 * u * u - 5 * v * v) : 0.052 * exp(-4.1 * u * u - 4 * (v - 0.12) ** 2);
    const crease = 0.004 * cos(29 * a + id + 6 * r) * exp(-34 * (r - 0.885) ** 2);
    return new Vector3(w * u, (back ? 0.058 : 0.084) * h - (i < 9 ? dent * (1 - r ** 5) : 0) + crease, d * v);
  };
  const vertex = (j: number, i: number): Vert => {
    const a = (j * 2 * PI) / steps;
    const tangent = point(a + 0.001, i).sub(point(a - 0.001, i));
    const slope = point(a, Math.min(rows.length - 1, i + 1)).sub(point(a, Math.max(0, i - 1)));
    const p = point(a, i);
    return {
      p: p.toArray(),
      n: tangent.cross(slope).normalize().toArray(),
      uv: [p.x * 2, p.z * 2 + p.y],
      shade: 0.72 + 0.37 * rows[i][1] + 0.06 * rows[i][0] * cos(a * 7 + id),
      wear: 0.32 + 0.56 * rows[i][0],
    };
  };
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < steps; j++) f.quad(vertex(j, i), vertex(j + 1, i), vertex(j + 1, i + 1), vertex(j, i + 1));
  for (const i of [0, rows.length - 1]) {
    const center = vertex(0, i);
    center.p = [0, center.p[1], 0];
    for (let j = 0; j < steps; j++) {
      const a = vertex(j, i),
        b = vertex(j + 1, i);
      if (i === 0) f.tri(center, b, a);
      else f.tri(center, a, b);
    }
  }
  return f.build();
}

export function cushion(p: Part, back: Part, id: number) {
  const mesh = (upright: boolean) => tiered(pad(upright, id, 48), 0.005, () => pad(upright, id, 16));
  p.add('dispatchHide', mesh(false).translate(0, 0.521, 0));
  back.add('dispatchHide', mesh(true).rotateX(-PI / 2));
  const rim = Array.from({ length: 49 }, (_, i): V3 => {
    const a = (i * PI) / 24,
      k = 1 / (cos(a) ** 8 + sin(a) ** 8) ** 0.125;
    return [0.273 * k * cos(a), 0.521, 0.26 * k * sin(a)];
  });
  p.add('leather', tube(rim, 0.004, 6));
  const x0 = id === 9 ? -0.194 : 0.166 * Math.sign(id - 3.5);
  // The vinyl opens around the stuffing. Frayed cover follows the ragged lip.
  const edge: V3[] = [];
  for (let i = 0; i <= 14; i++) {
    const x = x0 + 0.006 * i - 0.041,
      h = 0.012 + 0.006 * sin(i * 1.85);
    const z = -0.26 * (1 - (x / 0.273) ** 8) ** 0.125;
    edge.push([x, 0.521 + h, z - 0.001]);
    if (i % 2 === 0)
      p.add(
        i % 3 ? 'quiltTan' : 'quiltTanDark',
        ball(0.012, 7, 4)
          .scale(1.19, h * 95, 0.75)
          .translate(x, 0.52, z - 0.001),
      );
  }
  p.add('leather', tube(edge, 0.0034, 5));
  for (let i = 0; i < 14; i++) {
    const x = -0.161 + i * 0.025 + 0.009 * cos(i * 3 + id);
    const path = Array.from({ length: 7 }, (_, j): V3 => {
      const y = 0.496 + 0.008 * j;
      return [x + 0.003 * sin(i + j * 2.4) + j * 0.001, y, -0.261 * (1 - (x / 0.273) ** 8) ** 0.125 + 0.004 * ((y - 0.521) / 0.025) ** 2];
    });
    p.add('leatherDark', tube(path, 0.0014, 4));
  }
}

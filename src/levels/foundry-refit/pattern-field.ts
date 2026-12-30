import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { V3 } from '../kit/shape';

export type Field = (x: number, y: number, z: number) => number;
const { min, max, abs, sqrt } = Math;
export function blend(a: number, b: number, k: number) {
  const h = max(k - abs(a - b), 0);
  return min(a, b) - (h * h) / (4 * k);
}
export function roundBlock(x: number, y: number, z: number, r: number) {
  x += r;
  y += r;
  z += r;
  return min(0, max(x, y, z)) + sqrt(max(x, 0) ** 2 + max(y, 0) ** 2 + max(z, 0) ** 2) - r;
}

// Surface nets. Each mixed cell owns one vertex, the mean of its zero crossings.
// A sign change on a grid edge joins the four cells sharing that edge.
export function carve(field: Field, low: V3, high: V3, h: number) {
  const [nx, ny, nz] = high.map((v, i) => Math.ceil((v - low[i]) / h) + 3);
  const stride = [1, nx, nx * ny],
    n = nx * ny * nz;
  const d = new Float32Array(n),
    id = new Int32Array(n);
  const [x0, y0, z0] = low.map((v) => v - h);
  for (let z = 0, i = 0; z < nz; z++)
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) d[i++] = field(x0 + x * h, y0 + y * h, z0 + z * h);
  const pos: number[] = [],
    normals: number[] = [],
    index: number[] = [],
    bend: number[] = [];
  const corners = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const e = 0.0025;
  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const i = x + nx * (y + ny * z);
        let mask = 0;
        for (let j = 0; j < 8; j++) if (d[i + corners[j]] < 0) mask |= 1 << j;
        if (mask === 0 || mask === 255) continue;
        let X = 0,
          Y = 0,
          Z = 0,
          count = 0;
        for (let j = 0; j < 8; j++)
          for (let a = 0; a < 3; a++) {
            if (j & (1 << a)) continue;
            const k = i + corners[j],
              u = d[k],
              v = d[k + stride[a]];
            if (u < 0 === v < 0) continue;
            const t = u / (u - v);
            X += (j & 1) + (a === 0 ? t : 0);
            Y += ((j >> 1) & 1) + (a === 1 ? t : 0);
            Z += (j >> 2) + (a === 2 ? t : 0);
            count++;
          }
        X = x0 + h * (x + X / count);
        Y = y0 + h * (y + Y / count);
        Z = z0 + h * (z + Z / count);
        const ax = field(X + e, Y, Z),
          bx = field(X - e, Y, Z),
          ay = field(X, Y + e, Z),
          by = field(X, Y - e, Z),
          az = field(X, Y, Z + e),
          bz = field(X, Y, Z - e);
        const dx = ax - bx,
          dy = ay - by,
          dz = az - bz,
          l = sqrt(dx * dx + dy * dy + dz * dz) || 1;
        const p = (id[i] = pos.length / 3);
        pos.push(X, Y, Z);
        normals.push(dx / l, dy / l, dz / l);
        // Signed curvature distinguishes rubbed shoulders from sand traps.
        bend.push(max(-1, min(1, (ax + bx + ay + by + az + bz - 6 * field(X, Y, Z)) * 900)));
        for (let a = 0; a < 3; a++) {
          if (d[i] < 0 === d[i + stride[a]] < 0) continue;
          const u = stride[(a + 1) % 3],
            v = stride[(a + 2) % 3],
            b = id[i - u],
            c = id[i - u - v],
            f = id[i - v];
          if (d[i] < 0) index.push(p, b, c, p, c, f);
          else index.push(p, f, c, p, c, b);
        }
      }
  return new BufferGeometry()
    .setIndex(index)
    .setAttribute('position', new Float32BufferAttribute(pos, 3))
    .setAttribute('normal', new Float32BufferAttribute(normals, 3))
    .setAttribute('bend', new Float32BufferAttribute(bend, 1));
}

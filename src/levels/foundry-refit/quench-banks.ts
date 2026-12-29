import { BufferGeometry, Float32BufferAttribute } from 'three';
import { hash } from '../kit/paint';
import { channel } from './layout';

type Vertex = [number, number, number];
type Wall = (z: number) => number;

function floor(z: number) {
  const i = channel.findIndex((r) => r.left[1] >= z);
  if (i <= 0) return channel[0].y;
  const a = channel[i - 1],
    b = channel[i];
  return a.y + ((b.y - a.y) * (z - a.left[1])) / (b.left[1] - a.left[1]);
}

// Long tears run along the bank. A second, shorter fracture takes a bite
// out of one corner. Each spoke has a shoulder and an undercut below it.
export function bank(sign: number, wall: Wall) {
  const pos: number[] = [],
    ice: number[] = [];
  function fall(z: number, offset: number, width: number, length: number, thick: number, tilt: number, skew: number) {
    const rand = (i: number) => hash(z, offset, i);
    const large = width > 0.6;
    const count = large ? 15 + Math.floor(rand(1) * 9) : width > 0.23 ? 10 : 5;
    const yaw = Math.atan((wall(z + 0.35) - wall(z - 0.35)) / 0.7) + skew;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const x = wall(z) + sign * offset;
    const centre: Vertex = [x, floor(z), z];
    const corner = rand(3) * Math.PI * 2,
      rake = rand(4) * 0.52 - 0.26;
    const rings: Vertex[][] = [[], [], [], []];
    let seat = -Infinity;
    for (let i = 0; i < count; i++) {
      const a = ((i + rand(5 + i) * 0.57) * Math.PI * 2) / count;
      const u = Math.cos(a),
        v = Math.sin(a);
      const nick = Math.max(0, Math.cos(a - corner) * 6 - 5);
      const radius = (0.5 - nick * 0.19 - 0.11 * rand(40 + i) ** 3) / Math.max(Math.abs(u), Math.abs(v), 0.74);
      const dx = (u + rake * v) * width * radius,
        dz = v * length * radius;
      const chip = rand(80 + i) ** 2;
      function point(scale: number, depth: number): Vertex {
        const across = dx * scale * Math.cos(tilt) - sign * depth * Math.sin(tilt);
        const at = z + dz * scale * c - across * s;
        return [x + across * c + dz * scale * s, floor(at) - sign * dx * scale * Math.sin(tilt) - depth * Math.cos(tilt), at];
      }
      rings[0].push(point(1, 0));
      rings[1].push(point(1.01 + 0.045 * chip, thick * (0.12 + 0.19 * chip)));
      rings[2].push(point(0.98 - 0.15 * chip, thick * (0.42 + 0.27 * rand(120 + i))));
      const foot = point(1 - 0.04 * rand(160 + i), thick);
      rings[3].push(foot);
      seat = Math.max(seat, floor(foot[2]) - foot[1]);
    }
    // Fit the whole piece behind the combat lane. Leave extra clearance
    // under the suspended pair at the narrowest part of the bend.
    let retreat = 0;
    for (const ring of rings)
      for (const [u, , v] of ring) {
        const i = channel.findIndex((r) => r.left[1] >= v);
        if (i <= 0) return;
        const a = channel[i - 1],
          b = channel[i];
        const t = (v - a.left[1]) / (b.left[1] - a.left[1]);
        const mid = ((a.left[0] + a.right[0]) * (1 - t) + (b.left[0] + b.right[0]) * t) / 2;
        const clear = v > -40 && v < -35 ? 3.15 : 2.58;
        // The outer crawler and the torch at the foot of the incline stand off centre.
        if (sign > 0 && Math.abs(v + 27) < 1.4) retreat = Math.max(retreat, u - 3.15);
        if (sign < 0 && Math.abs(v + 51) < 1.35) retreat = Math.max(retreat, 5.68 - u);
        retreat = Math.max(retreat, clear + sign * (u - mid));
      }
    // Small fragments should scatter, never accumulate in a straight line at the limit.
    if (width < 0.22 && retreat > 0.06) return;
    const lift = seat - Math.min(0.025, thick * 0.16);
    // aIce.z above one marks fallen ice. The cap carries a concentrated
    // impact at one end, the fracture loses its air towards the base.
    function put([x, h, z]: Vertex, frost: number, hit: number, edge: number) {
      pos.push(x - sign * retreat, h + lift, z);
      ice.push(frost, thick * 1.6, 1 + hit, edge);
    }
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      const cap = (k: number) => put(rings[0][k], 0.48 + 0.39 * rand(200 + k), 0.24 + 0.54 * rand(240 + k), 0);
      put(centre, 0.08 + 0.54 * rand(2), 0.12, 0);
      cap(j);
      cap(i);
      if (large) {
        put([x, centre[1] - thick, z], 0.07, 0.09, 0.85);
        put(rings[3][i], 0.07, 0.09, 0.85);
        put(rings[3][j], 0.07, 0.09, 0.85);
      }
      const side = (k: number, layer: number) =>
        put(rings[layer][k], layer < 2 ? 1 : 0.13, layer < 2 ? 0.47 : 0.08, layer < 2 ? 0.75 : 1);
      for (const layer of large ? [0, 1, 2] : [0]) {
        const next = large ? layer + 1 : 3;
        side(i, next);
        side(i, layer);
        side(j, next);
        side(j, next);
        side(i, layer);
        side(j, layer);
      }
    }
  }

  for (let z = -71.7 + sign * 0.51; z < -15; z += 1.64 + hash(z, sign) * 1.59) {
    const r = (i: number) => hash(sign, z, i);
    const scale = (z > -23 ? 0.48 : 1) * (0.76 + 0.34 * r(1));
    const size = scale * (z < -63 || (z > -57 && z < -48) || z > -31 ? 1.25 : 1);
    fall(z, 0.69 * size, 1.54 * size, (2.1 + 1.42 * r(2)) * size, 0.16 + 0.09 * r(4), 0.25 + 0.45 * r(3), r(5) * 0.4 - 0.2);
    for (let j = 0; j < 6; j++) {
      const w = (0.42 + 0.69 * r(10 + j)) * size;
      fall(
        z + 2.65 * (r(20 + j) - 0.5),
        (0.58 + 1.14 * r(j + 30)) * size,
        w,
        w * (1.25 + 1.23 * r(40 + j)),
        0.09 + 0.13 * r(50 + j),
        0.09 + 0.56 * r(60 + j),
        r(70 + j) * 1.45 - 0.72,
      );
    }
    for (let j = 0; j < 42; j++) {
      const t = r(100 + j),
        w = (0.049 + 0.44 * r(160 + j) ** 3) * (1 - 0.58 * t);
      const runout = t > 0.68;
      fall(
        z + 3 * (r(220 + j) - 0.5),
        size * (1.04 + 1.97 * t),
        w,
        w * (1 + 1.24 * r(280 + j)),
        Math.min(runout ? 0.036 : 0.16, w * 0.59),
        runout ? 0.02 : r(340 + j) * 0.54,
        r(400 + j) * 3,
      );
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('aRest', g.getAttribute('position').clone());
  g.setAttribute('aIce', new Float32BufferAttribute(ice, 4));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

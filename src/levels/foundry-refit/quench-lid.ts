import { BufferGeometry, Float32BufferAttribute, Mesh } from 'three';
import type { LevelBuilder } from '../../game/level';
import { iceSheet, lineDistance, mergeIce, type Loop } from '../../render/ice-sheet';
import { lakeIce } from '../../render/materials/lake-ice';
import { refracts } from '../../render/scene-snapshot';
import { hash, Part } from '../kit/paint';
import { fringe, rime, skirt } from '../kit/ice';
import { channel, feet, WATERLINE as y, type Point } from './layout';

// The two faces of a plate stay parallel. The fresh fracture between them is rough
// and white at the upper arris, glassy at the foot, with the same cracks as the top.
function plate(loop: Loop, h: number, thick: number, shelf = false) {
  const sheet = iceSheet({ outline: loop, y: h, thickness: thick, depthAt: () => thick * 1.5,
    detail: Math.max(0.13, thick * 1.6), frost: [{ line: loop, reach: shelf ? 0.32 : 0.18, amount: shelf ? 1.18 : 0.94 }],
    stressAt: (x, z) => 0.08 + 0.32 * Math.max(0, 1 - lineDistance(loop, x, z) / 0.17) });
  const pos: number[] = [], ice: number[] = [];
  const clockwise = loop.reduce((a, [x, z], i) => {
    const [u, v] = loop[(i + 1) % loop.length];
    return a + x * v - z * u;
  }, 0) < 0;
  const rim = clockwise ? loop.slice().reverse() : loop;
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length];
    for (const k of [0, 1, 2, 2, 1, 3]) {
      const [x, z] = k < 2 ? a : b, top = k % 2;
      pos.push(x, h - (1 - top) * thick, z);
      ice.push(top ? 1 : 0.16, thick, top ? 0.53 : 0.12, top ? 0.92 : 0.26);
    }
  });
  const face = new BufferGeometry();
  face.setAttribute('position', new Float32BufferAttribute(pos, 3));
  face.setAttribute('aRest', new Float32BufferAttribute(pos, 3));
  face.setAttribute('aIce', new Float32BufferAttribute(ice, 4));
  face.setAttribute('uv', new Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  face.computeVertexNormals();
  return mergeIce([sheet.top, sheet.under, face]);
}

// Distances along z where the lid is still welded to each wall. The longest
// tear, facing the player below the first carrier, shed the largest pair.
const shelves = {
  right: [[-73.8,-70],[-68.6,-64.2],[-63.3,-60.9],[-54.1,-50],[-48.2,-45.96],[-42.66,-39.1],[-32.8,-29.2],[-27.9,-23],[-22.3,-19.4],[-19,-16.2]],
  left: [[-73,-67.5],[-64.26,-61.3],[-59,-55.7],[-52.8,-49.4],[-48.5,-46.1],[-42.4,-39.2],[-32.74,-30],[-25.8,-21.4],[-21,-17.1]],
};

export function fallenLid(b: LevelBuilder) {
  const pieces: BufferGeometry[] = [], overhead: BufferGeometry[] = [], frost = new Part();
  // Across the bend one raft stayed level. The next was driven up over
  // the rim. Its top is the unchanged 2.08 m crawler footing.
  function span(lo: number, hi: number, start: number, end: number, top: number, depth: number) {
    const tear = (z: number, sign: number): Loop => Array.from({ length: 29 }, (_, i) => {
      const x = lo + (hi - lo) * i / 28;
      return [x, z + sign * (0.17 + 0.57 * hash(z, i) ** 2 + 0.14 * Math.sin(2.4 * x))];
    });
    const front = tear(start, -1), back = tear(end, 1);
    // Both crawlers run to z = -33 before dropping off the broken edge.
    if (top > y) for (const point of back)
      if (point[0] > 2.2 && point[0] < 5.1) point[1] = -33 + 0.12 * hash(point[0]);
    const [x, z] = front[13];
    b.waterFlow({ kind: 'drip', from: [x, top - depth, z], to: [x, -1.984, z], period: 4.3 + hash(start), phase: 1.8, width: 0.027 });
    overhead.push(plate([...front, ...back.slice().reverse()], top, depth, true));
    for (const edge of [front, back]) for (let i = 1; i < edge.length; i++) {
      if (hash(edge[i][0], start) < 0.56) continue;
      fringe(frost, feet(edge[i - 1], top - depth), feet(edge[i], top - depth),
        { max: 0.19 + 0.53 * hash(i, end), seed: i + start, density: 19, cover: 0.81 });
    }
  }
  span(-4.9, 7, -44.9, -43.8, y, 0.31);
  span(-2.6, 9.7, -38, -33.9, 2.08, 0.61);

  // Intersect the last incline at the exact level where the lid froze.
  const index = channel.findIndex(r => r.y > y);
  const low = channel[index - 1], high = channel[index];
  const t = (y - low.y) / (high.y - low.y);
  const crossing = low.left[1] + t * (high.left[1] - low.left[1]);
  const midX = (low.left[0] + low.right[0]) * (1 - t) / 2 + (high.left[0] + high.right[0]) * t / 2;
  for (const side of ['left', 'right'] as const) {
    const sign = side === 'left' ? 1 : -1;
    const wall = (z: number) => {
      const i = channel.findIndex(r => r[side][1] >= z);
      const [x0, z0] = channel[i - 1][side], [x1, z1] = channel[i][side];
      return x0 + (x1 - x0) * (z - z0) / (z1 - z0);
    };
    const lip = (d: number, z: number): Point =>
      [midX - sign * (d + 0.22 * hash(d, sign)), crossing + z * (sign > 0 ? 1 : 0.74)];
    const rim: Loop = [[wall(crossing) - sign * 0.08, crossing + 0.22], lip(1.04, 0.18), lip(1.13, -0.34),
      lip(1.48, -0.61), lip(1.31, -0.9), lip(2.27, -1.44), lip(2.45, -2.18),
      [wall(crossing - 2.7) - sign * 0.08, crossing - 2.7]];
    overhead.push(plate(rim, y + 0.084, 0.26, true));
    for (let i = 1; i < 7; i++)
      rime(frost, feet(rim[i], y + 0.067), feet(rim[i + 1], y + 0.067), { r: 0.069, seed: i * sign });
    for (const [i, [start, end]] of shelves[side].entries()) {
      const seed = sign * (i + 9), n = Math.ceil((end - start) / 0.52);
      const thick = 0.21 + 0.2 * hash(seed, 18);
      const edge: Loop = [], back: Loop = [];
      for (let j = 0; j <= n; j++) {
        const z = start + (end - start) * (j + (j && j < n ? hash(seed, j) * 0.56 - 0.28 : 0)) / n;
        const reach = j === 0 || j === n ? 0.23 :
          (start > -23 ? 1.14 : 1.72 + 1.57 * hash(seed, 11)) *
          (0.46 + 0.41 * Math.sin(Math.PI * j / n) + 0.36 * hash(seed, j, 2));
        edge.push([wall(z) + sign * reach, z]);
        back.push([wall(z) - sign * 0.055, z]);
        if (j && hash(seed, j, 4) > 0.51)
          rime(frost, feet(edge[j - 1], y - 0.018), feet(edge[j], y - 0.018),
            { r: 0.044 + 0.032 * hash(j, seed), seed: seed - j, cover: 0.82, step: 0.13, needles: 2 });
        if (j && reach > 0.41 && hash(seed, j, 3) > 0.69)
          fringe(frost, feet(edge[j - 1], y - thick), feet(edge[j], y - thick), { max: 0.48, seed: seed + j, density: 19, cover: 0.87 });
      }
      if ((side === 'right' && start === -68.6) || (side === 'left' && start === -52.8)) {
        const [x, z] = edge[Math.floor(n / 2)];
        b.waterFlow({ kind: 'drip', from: [x, y - thick, z], to: [x, start < -63 ? -2.98 : -1.98, z],
          period: start < -63 ? 3.6 : 4.1, width: 0.028, phase: hash(seed) });
      }
      overhead.push(plate([...edge, ...back.reverse()], y, thick, true));
    }

    // A tall plate against the wall, a second propped on its foot, then the
    // splinters thrown out along the deck. Stay inside the outer two metres.
    const piles = side === 'right' ? [[-69.3, 1.45], [-65.5, 1.05], [-55.25, 1.7], [-47.1, 0.88], [-42, 1.32], [-36.82, 0.86], [-34.4, 1.18], [-31.4, 1.02], [-26.2, 0.79]]
      : [[-70, 0.89], [-66.5, 1.62], [-54.4, 1.39], [-50, 0.92], [-44, 1.47], [-39.8, 1.12], [-35.2, 1.56], [-32, 0.97], [-29.65, 0.82]];
    for (const [z, size] of piles) {
      const floor = z < -63 ? -3 : -2;
      const slope = (wall(z + 0.8) - wall(z - 0.8)) / 1.6;
      const yaw = Math.atan(slope);
      const drift = new Part();
      skirt(drift, -size, 1.32 * size, 0.008, 0, { height: 0.13 + 0.12 * hash(z), reach: 0.75 + size * 0.45, seed: z });
      frost.merge(drift, wall(z) + sign * 0.18, floor, z, yaw + sign * Math.PI / 2);
      const fragment = (k: number, w: number, length: number, tilt: number, offset: number, along: number, thick: number) => {
        const rand = (j: number) => hash(z, k, j);
        const outline: Loop = rand(6) < 0.5
          ? [[0, -0.2], [0.18 + rand(1) * 0.3, -0.5], [0.88, -0.37], [1, 0.16], [0.59 + rand(2) * 0.23, 0.5], [0.09, 0.23 + rand(3) * 0.21]]
          : [[0, 0.24], [0.48 + rand(1) * 0.31, -0.5], [1, -0.28], [0.9, 0.35], [0.32, 0.5]];
        const g = plate(outline.map(([u, v]) => [sign * u * w, v * length]), 0, thick);
        g.rotateZ(-sign * tilt).translate(sign * offset, 0, along).rotateY(yaw);
        g.computeBoundingBox();
        g.translate(wall(z), floor - g.boundingBox!.min.y - Math.min(0.03, thick * 0.22), z);
        // The lake shader projects steep faces vertically. Give it the settled plane
        // so the cracks still have two dimensions after the plate tips upright.
        g.setAttribute('aRest', g.getAttribute('position').clone());
        pieces.push(g);
      };
      fragment(0, size * 1.37, size * 1.94, 0.85 + hash(z) * 0.27, 0.11, 0, 0.13 + size * 0.07);
      fragment(1, size * 0.87, size * 1.25, 0.23 + 0.34 * hash(z, 1), size * 0.4, size * 0.6, 0.15);
      fragment(2, size * 0.77, size * 1.13, 0.08, size * 0.42, -size * 0.54, 0.11);
      for (let k = 3; k < 30; k++) {
        const span = 0.043 + 0.54 * hash(z, k, 4) ** 3;
        fragment(k, span, span * 1.3, hash(z, k, 5) * 0.49, 0.22 + hash(z, k, 6) * (side === 'right' && z > -39 && z < -36 ? 0.76 : 1.37), (hash(z, k, 7) - 0.5) * 3.6, span * 0.42);
      }
      for (let j = 0; j < 9; j++) {
        const d = 0.17 + hash(z, j) * 1.31, t = z + hash(z, j, 9) * 2.8 - 1.4;
        const at = (v: number): Point => [wall(v) + sign * d, v];
        rime(frost, feet(at(t), floor + 0.009), feet(at(t + 0.65), floor + 0.009), { r: 0.037, seed: j + z, cover: 0.97, needles: 4 });
      }
    }
  }
  frost.place(b, [0, 0, 0], 0, { shadow: false });
  const ice = lakeIce({ absorb: { x: 1.65, y: 1.3, z: 0.95 }, deep: 0x09141e, pale: 0x738491, milk: 0.21, glow: 0.66, below: 0x476785 });
  const prepare = ice.onBeforeCompile, key = ice.customProgramCacheKey();
  ice.onBeforeCompile = function (shader, renderer) {
    prepare.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('vec2 heave =', `
      // Let real feet and their shadows read even without a scene copy on low.
      if (iceUnder > .5 && vIceW.y > 1.4 && vIceW.z > -40. && vIceW.z < -33.)
        diffuseColor.a = .38 + .46 * max(iceWhite, frost);
      roughnessFactor = max(roughnessFactor, .235);
      vec2 heave =`);
  };
  ice.customProgramCacheKey = () => key + '-quench-lid';
  const shelf = refracts(new Mesh(mergeIce(overhead), ice));
  shelf.name = 'Quench ice canopy';
  b.live(shelf, [3, y, -46]);
  const lid = refracts(new Mesh(mergeIce(pieces), ice));
  lid.name = 'Broken quench ice';
  lid.receiveShadow = true;
  b.live(lid, [3, y, -46]);
}

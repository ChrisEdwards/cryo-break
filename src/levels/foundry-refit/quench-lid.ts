import { BufferGeometry, Float32BufferAttribute, Mesh } from 'three';
import type { LevelBuilder } from '../../game/level';
import { iceSheet, lineDistance, mergeIce, type Loop } from '../../render/ice-sheet';
import { lakeIce } from '../../render/materials/lake-ice';
import { refracts } from '../../render/scene-snapshot';
import { hash, Part } from '../kit/paint';
import { fringe, rime } from '../kit/ice';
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
  right: [[-73.8,-70],[-68.6,-64.2],[-63.3,-60.9],[-54.1,-50],[-48.2,-43],[-40,-37.6],[-34,-29.2],[-27.9,-23]],
  left: [[-73,-67.5],[-64.7,-61.3],[-59,-55.7],[-52.8,-49.4],[-46.5,-42.8],[-41.4,-36],[-33,-30],[-25.8,-21.4]],
};

export function fallenLid(b: LevelBuilder) {
  const pieces: BufferGeometry[] = [], frost = new Part();
  for (const side of ['left', 'right'] as const) {
    const sign = side === 'left' ? 1 : -1;
    const wall = (z: number) => {
      const i = channel.findIndex(r => r[side][1] >= z);
      const [x0, z0] = channel[i - 1][side], [x1, z1] = channel[i][side];
      return x0 + (x1 - x0) * (z - z0) / (z1 - z0);
    };
    for (const [i, [start, end]] of shelves[side].entries()) {
      const seed = sign * (i + 9), n = Math.ceil((end - start) / 0.52);
      const thick = 0.08 + 0.17 * hash(seed, 18);
      const edge: Loop = [], back: Loop = [];
      for (let j = 0; j <= n; j++) {
        const z = start + (end - start) * (j + (j && j < n ? hash(seed, j) * 0.56 - 0.28 : 0)) / n;
        const reach = j === 0 || j === n ? 0.055 : 0.1 + 0.5 * hash(seed, j, 2);
        edge.push([wall(z) + sign * reach, z]);
        back.push([wall(z) - sign * 0.055, z]);
        if (j && reach > 0.41 && hash(seed, j, 3) > 0.47)
          fringe(frost, feet(edge[j - 1], y - thick), feet(edge[j], y - thick), { max: 0.48, seed: seed + j, density: 19, cover: 0.87 });
      }
      pieces.push(plate([...edge, ...back.reverse()], y, thick, true));
    }

    // A tall plate against the wall, a second propped on its foot, then the
    // splinters thrown out along the deck. Stay inside the outer two metres.
    const piles = side === 'right' ? [[-69.3, 0.9], [-55.25, 1.5], [-42, 0.72], [-31.4, 1.02]]
      : [[-66.5, 1.3], [-54.4, 0.94], [-35.2, 0.82], [-27.7, 1.12]];
    for (const [z, size] of piles) {
      const floor = z < -63 ? -3 : -2;
      const slope = (wall(z + 0.8) - wall(z - 0.8)) / 1.6;
      const yaw = Math.atan(slope);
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
      for (let k = 3; k < 36; k++) {
        const span = 0.035 + 0.31 * hash(z, k, 4) ** 3;
        fragment(k, span, span * 1.3, hash(z, k, 5) * 0.49, 0.22 + hash(z, k, 6) * 1.37, (hash(z, k, 7) - 0.5) * 3.6, span * 0.37);
      }
      for (let j = 0; j < 9; j++) {
        const d = 0.17 + hash(z, j) * 1.31, t = z + hash(z, j, 9) * 2.8 - 1.4;
        const at = (v: number): Point => [wall(v) + sign * d, v];
        rime(frost, feet(at(t), floor + 0.009), feet(at(t + 0.65), floor + 0.009), { r: 0.037, seed: j + z, cover: 0.97, needles: 4 });
      }
    }
  }
  frost.place(b, [0, 0, 0], 0, { shadow: false });
  const ice = lakeIce({ absorb: { x: 1.65, y: 1.3, z: 0.95 }, deep: 0x09141e, pale: 0x738491, milk: 0.22, glow: 0.45 });
  const prepare = ice.onBeforeCompile, key = ice.customProgramCacheKey();
  ice.onBeforeCompile = function (shader, renderer) {
    prepare.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('vec2 heave =', `
      roughnessFactor = max(roughnessFactor, .235);
      vec2 heave =`);
  };
  ice.customProgramCacheKey = () => key + '-quench-lid';
  const lid = refracts(new Mesh(mergeIce(pieces), ice));
  lid.name = 'Broken quench ice';
  lid.receiveShadow = true;
  b.live(lid, [3, y, -46]);
}

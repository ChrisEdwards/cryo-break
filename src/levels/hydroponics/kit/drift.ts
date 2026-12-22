// Loose frost where cold air stops: banked in the angle of a wall and a floor, or lying in a patch. It thins to crumbs and
// then to nothing. Use this on floors; `skirt` (ice.ts) is a solid bank, for the foot of something that never moves.
import * as THREE from 'three';
import { SOFT_FROST, softFrostMaterial } from '../../../render/materials/soft-frost';
import { pick, type Part } from './paint';
import type { V3 } from './shape';

const wave = (x: number, seed: number) => { const k = Math.floor(x), q = x - k, s = q * q * (3 - 2 * q); return pick(0, 1, seed, k) * (1 - s) + pick(0, 1, seed, k + 1) * s; };
function sheet() {
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  return {
    tri(...q: { p: V3; n: V3; lies: number }[]) {
      const [a, b, c] = q as [typeof q[0], typeof q[0], typeof q[0]], up = (b.p[2] - a.p[2]) * (c.p[0] - a.p[0]) - (b.p[0] - a.p[0]) * (c.p[2] - a.p[2]) > 0;
      for (const v of up ? [a, b, c] : [a, c, b]) { pos.push(...v.p); nor.push(...v.n); col.push(Math.round(Math.min(1, Math.max(0, v.lies)) * 255), 0, 0, 255); }
    },
    place(p: Part) {
      const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
        .setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)).setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 4, true));
      p.then((b, m) => { b.derive(SOFT_FROST, 'steel', softFrostMaterial); b.geo(SOFT_FROST, g.applyMatrix4(m), { nativeUV: true, batch: 'kit-drift', castShadow: false }); });
    },
  };
}

/** Frost along a wall's foot. `foot` are points on the floor at the wall, about 0.25 m apart; `out` says which way the
 * floor lies from a point. `reach` is how far it gets where it is deepest, `height` how high it banks. */
export function drift(p: Part, foot: V3[], out: (i: number) => V3, o: { reach?: number; height?: number; seed?: number } = {}) {
  const s = sheet(), reach = o.reach ?? 0.55, height = o.height ?? 0.05, seed = o.seed ?? 1, prof = [[0, 1, 1], [0.12, 0.6, 1], [0.38, 0.14, 0.78], [0.7, 0.03, 0.4], [1, 0.012, 0]] as const;
  const rows = foot.map((at, i) => {
    const d = out(i), size = (0.42 + 0.58 * wave(i * 0.23, seed)) * (0.8 + 0.3 * wave(i * 0.9, seed + 7)), deep = 0.34 + 0.6 * wave(i * 0.31, seed + 13);
    return prof.map(([r, h, lies]) => ({ p: [at[0] + d[0] * r * reach * size, at[1] + 0.002 + h * height * size, at[2] + d[2] * r * reach * size] as V3, n: [d[0] * h * 0.5, 1, d[2] * h * 0.5] as V3, lies: lies * deep }));
  });
  for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k + 1 < prof.length; k++) { const [a, b, c, d] = [rows[i]![k]!, rows[i + 1]![k]!, rows[i + 1]![k + 1]!, rows[i]![k + 1]!]; s.tri(a, b, c); s.tri(a, c, d); }
  s.place(p);
}

/** A thin patch of it out on the floor: `lies` 0..1 is how much is left in the middle. */
export function patch(p: Part, x: number, y: number, z: number, rx: number, rz: number, seed: number, lies = 0.55) {
  const s = sheet(), n = 20, rings = [0, 0.45, 0.75, 1], at = (i: number, k: number) => { const a = i / n * Math.PI * 2, r = rings[k]! * (0.85 + 0.3 * wave(((i % n) + n) % n * 0.6, seed)); return { p: [x + Math.cos(a) * rx * r, y + 0.002, z + Math.sin(a) * rz * r] as V3, n: [0, 1, 0] as V3, lies: lies * (1 - rings[k]!) ** 0.7 }; };
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { if (k) s.tri(at(i, k), at(i + 1, k), at(i + 1, k + 1)); s.tri(at(i, k), at(i + 1, k + 1), at(i, k + 1)); }
  s.place(p);
}

// Cryo-Bay 2's light, and its own copy of the kit's material: cold light off the canopies on both sides that draws every
// rib, lamps lying in the cornice that rake the padding overhead, and the glow each terrace of bays 1 and 3 gives off.
import type * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { bounceVolume, type BounceField } from '../../render/materials/bounce-volume';
import { RING, ringMaterial } from '../../render/materials/ring';
import { eachTier } from '../../render/tiers';
import { COVES, EXIT_LAMP, HOODS, SPRING } from './podbay-shell';

export const BAY_RING = 'ring-podbay', BAY_GLASS = 'podbay-glass';
/** Quilting drawn this many times larger than the shader's own: this roof is seen from ten metres. */
const BIG = 1.9;
const FULL = { value: 1 };
const ease = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The floor of the terrace at this distance from the middle. */
const terrace = (x: number) => -3.85 + 2.1 * Math.max(0, Math.min(5, (Math.abs(x) - 8.6) / 3.5));

let field: BounceField | null = null;
export const bounce = () => field ??= bounceVolume({
  min: [-31, -5, -25], max: [31, 16, 2], cell: 1.5, color: 0xc6cfee, strength: FULL,
  sample(x, y, z) {
    if (Math.abs(x) > 8.2) { // a bay: each rank lights the air over it, and it dies away into the roof
      const up = y - terrace(x), l = 0.62 * Math.exp(-Math.max(0, up - 1.5) / 2.6) + 0.035;
      return { light: l, from: [-Math.sign(x) * 0.35, -0.6, 0] };
    }
    // Through the glass from both sides, strongest at the height of the pods; the ends of the bay get less.
    const side = (s: number) => { const d = 8.6 - s * x; return 1.15 / (1 + d * d / 26); }, a = side(-1), c = side(1), k = (1 - 0.62 * ease(4, 15, y)) * (0.45 + 0.55 * ease(2, -3, z) * ease(-26, -20, z)), l = (a + c) * k + 0.05;
    return { light: l, from: [(c - a) / (a + c) * 0.95, y > 3 ? -0.5 : -0.1, 0] };
  },
});
/** Lamps close to the padding, each from its own place, so that the stitches stand out and the ink between pools is black. */
const raking = () => bounceVolume({
  min: [-9, 0, -25], max: [9, 16, 2], cell: 0.75, color: 0xd9dbe4, strength: FULL, as: 'raking',
  sample(x, y, z) {
    let light = 0, fx = 0, fy = 0, fz = 0;
    const take = ([a, h, c]: readonly number[], k: number, fall: number) => { const dx = a! - x, dy = h! - y, dz = c! - z, d = dx * dx + dy * dy + dz * dz, l = Math.sqrt(d) || 1, e = k / (0.5 + d) ** fall; light += e; fx += dx / l * e; fy += dy / l * e; fz += dz / l * e; };
    if (y > SPRING - 0.8) COVES.forEach((q, i) => take(q, 1.5 * [1, 0.75, 1, 0.55, 0.9, 1, 0.5, 0.9][i % 8]!, 1.05));
    if (z > -3) for (const q of HOODS) take(q, 1.9, 1.2);
    if (z < -21) take(EXIT_LAMP, 0.5, 1.3);
    const l = light || 1;
    return { light, from: [fx / l, fy / l, fz / l] };
  },
});
const PALE = 'smoothstep(0.05, 0.22, dot(diffuseColor.rgb, vec3(0.3333)))';

/** Draw what `build` makes in the bay's own material. Only `casts` throws shadows. */
export function inBay(b: LevelBuilder, build: () => void, casts = false) {
  b.derive(BAY_RING, 'steel', () => { const m = raking().apply(bounce().apply(ringMaterial(), `mix(0.35, 1.0, ${PALE})`), `mix(4.2, 0.5, ${PALE})`); m.name = BAY_RING; return m; });
  const geo = b.geo;
  b.geo = (mat, g, o) => {
    if (mat !== RING) return geo.call(b, mat, g, o);
    const skin = String(g.userData.skin ?? '');
    if (skin.startsWith(`${RING}:inkPad`)) eachTier(g, (t) => { const uv = t.getAttribute('uv').array as Float32Array; for (let i = 0; i < uv.length; i++) uv[i] = uv[i]! / BIG; });
    g.userData.skin = skin.replace(RING, BAY_RING);
    const shell = o?.batch === 'shadow-shell', shade = casts && o?.castShadow !== false;
    geo.call(b, BAY_RING, g, { nativeUV: true, batch: shell ? 'shadow-shell' : shade ? 'bay-casts' : 'bay', castShadow: shade || shell });
  };
  try { build(); } finally { b.geo = geo; }
}

/** Clean old glass: you see what is behind it, and a little of the light in front. */
export function bayGlass(b: LevelBuilder) {
  b.derive(BAY_GLASS, 'glass', (d) => {
    const m = (d as THREE.MeshPhysicalMaterial).clone();
    m.name = BAY_GLASS; m.map = null; m.roughnessMap = null; m.normalMap = null; m.aoMap = null;
    m.color.set(0x05080f); m.roughness = 0.09; m.opacity = 0.14; m.envMapIntensity = 0.8;
    return m;
  });
  return BAY_GLASS;
}

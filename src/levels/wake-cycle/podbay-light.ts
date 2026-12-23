// Cryo-Bay 2's light, and its own copy of the kit's material: cold light off the canopies on both sides that draws every
// rib, lamps lying in the cornice that rake the padding overhead, and the glow each terrace of bays 1 and 3 gives off.
import type * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { BOUNCE_WORLD, bounceVolume, type BounceField } from '../../render/materials/bounce-volume';
import { fineRing, RING, RING_FINE, ringMaterial } from '../../render/materials/ring';
import { eachTier } from '../../render/tiers';
import { COVES, EXIT_LAMP, HOODS, SPRING } from './podbay-shell';

export const BAY_RING = 'ring-podbay', BAY_FINE = 'ring-podbay-fine', BAY_GLASS = 'podbay-glass';
/** Quilting drawn this many times larger than the shader's own: this roof is seen from ten metres. */
const BIG = 1.9;
const FULL = { value: 1 };
const ease = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The floor of the terrace at this distance from the middle. */
const terrace = (x: number) => -3.85 + 2.1 * Math.max(0, Math.min(5, (Math.abs(x) - 8.6) / 3.5));

/** Where the lit canopies face the nave. */
const CANOPIES = [[-2.5, -2.3], [2.5, -2.3], ...[-1, 1].flatMap((s) => [-6, -11, -16].map((z) => [s * 4.7, z]))] as [number, number][];
let field: BounceField | null = null;
export const bounce = () => field ??= bounceVolume({
  min: [-31, -5, -50], max: [31, 16, 2], cell: 1.5, color: 0xc6cfee, strength: FULL,
  sample(x, y, z) {
    if ((y < -0.6 || z < -25) && Math.abs(x) < 8.2) return { light: 0, from: [0, 1, 0] };
    if (Math.abs(x) > 8.2) { // a bay: each rank lights the air over it, and it dies away into the roof
      const up = y - terrace(x), l = 0.5 * Math.exp(-Math.max(0, up - 1.5) / 3.6) + 0.2 + 0.75 * ease(8.6, 11, y); // (dim, so that the canopies make the rows and not the casings; over the top rank the roof and its ribs take some light, or the hall has no end)
      return { light: l, from: [-Math.sign(x) * 0.35, -0.6, 0] };
    }
    // Through the glass from both sides, strongest at the height of the pods; the ends of the bay get less.
    const side = (s: number) => { const d = 8.6 - s * x; return 2.5 / (1 + d * d / 40); }, a = side(-1), c = side(1), k = (1 - 0.5 * ease(4, 15, y)) * (0.7 + 0.3 * ease(2, -3, z) * ease(-26, -20, z)), l0 = (a + c) * k + 0.08; let l = l0;
    // (toward an end wall it comes from the middle of the bay)
    for (const [px, pz] of CANOPIES) l += 0.9 / (1 + 2.4 * ((x - px) ** 2 + (y - 1.9) ** 2 + (z - pz) ** 2)); // and each canopy near it
    const deep = ease(-17, -23, z) - ease(-6, 0, z), from: V3 = [(c - a) / (a + c) * 0.95 * (1 - Math.abs(deep) * 0.7), y > 3 ? -0.4 : 0, deep * 0.75];
    // A pool from overhead on your three pods, and a smaller one on each of the others.
    let pool = 1.5 * Math.exp(-((x / 3.9) ** 4) - ((z + 1.5) / 1.5) ** 2); for (const pz of [-6, -11, -16]) pool += 0.55 * Math.exp(-(((Math.abs(x) - 5.7) / 1.4) ** 2) - ((z - pz) / 1.3) ** 2);
    pool *= 1 - ease(3.6, 6.5, y); const t = pool / (pool + l);
    return { light: l + pool, from: [from[0] * (1 - t), from[1] * (1 - t) + t, from[2] * (1 - t)] };
  },
});
/** Lamps close to the padding, each from its own place, so that the stitches stand out and the ink between pools is black. */
let rakes: BounceField | null = null;
const raking = () => rakes ??= bounceVolume({
  min: [-31, -5, -50], max: [31, 16, 2], cell: 0.9, color: 0xe9e1d2, strength: FULL, as: 'raking',
  sample(x, y, z) {
    // In the bays: what the canopies throw on the dark walls and the roof behind them.
    if (Math.abs(x) > 8.4) return { light: 0.11 + 0.16 * Math.exp(-Math.max(0, y - terrace(x) - 1) / 4), from: [-Math.sign(x) * 0.3, -0.5, 0] };
    if (z < -25 || y < -0.5) return { light: 0, from: [0, 1, 0] };
    let light = 0, fx = 0, fy = 0, fz = 0;
    const take = ([a, h, c]: readonly number[], k: number, fall: number) => { const dx = a! - x, dy = h! - y, dz = c! - z, d = dx * dx + dy * dy + dz * dz, l = Math.sqrt(d) || 1, e = k / (1.3 + d) ** fall; light += e; fx += dx / l * e; fy += dy / l * e; fz += dz / l * e; };
    if (y > SPRING - 0.8) COVES.forEach((q, i) => take(q, 6 * [1, 0.85, 1, 0.7, 0.95, 1, 0.7, 0.95][i % 8]!, 1.05));
    if (z > -3) for (const q of HOODS) take(q, 3.4, 1.2);
    if (z < -21) take(EXIT_LAMP, 0.6, 1.3);
    const l = light || 1;
    return { light, from: [fx / l, fy / l, fz / l] };
  },
});
/** Aubergine, not violet: under this much white light the kit's plum goes lilac. */
function aubergine<M extends THREE.Material>(m: M): M {
  const before = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => { before(s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `{ vec3 c = diffuseColor.rgb; float plum = smoothstep(1.25, 1.6, c.r / max(c.g, 1e-3)) * smoothstep(0.9, 1.3, c.b / max(c.r, 1e-3)); diffuseColor.rgb = mix(c, c * vec3(0.62, 0.6, 0.5), plum); }\n#include <lights_physical_fragment>`); };
  m.customProgramCacheKey = () => `${key()}|aubergine`;
  return m;
}
const PALE = 'smoothstep(0.05, 0.22, dot(diffuseColor.rgb, vec3(0.3333)))';

/** Draw what `build` makes in the bay's own material. Only `casts` throws shadows. */
export function inBay(b: LevelBuilder, build: () => void, casts = false) {
  const made = () => { const m = raking().apply(bounce().apply(aubergine(ringMaterial()), `mix(0.2, 1.4, ${PALE})`), `mix(4.0, 1.1, ${PALE})`); m.name = BAY_RING; return m; };
  b.derive(BAY_RING, 'steel', made); b.derive(BAY_FINE, 'steel', () => fineRing(made()));
  const geo = b.geo;
  b.geo = (mat, g, o) => {
    if (mat !== RING && mat !== RING_FINE) return geo.call(b, mat, g, o);
    const skin = String(g.userData.skin ?? '');
    if (skin.startsWith(`${RING}:inkPad`)) eachTier(g, (t) => { const uv = t.getAttribute('uv').array as Float32Array; for (let i = 0; i < uv.length; i++) uv[i] = uv[i]! / BIG; });
    g.userData.skin = skin.replace(RING, BAY_RING);
    const shell = o?.batch === 'shadow-shell', shade = casts && o?.castShadow !== false;
    geo.call(b, mat === RING ? BAY_RING : BAY_FINE, g, { nativeUV: true, batch: shell ? 'shadow-shell' : shade ? 'bay-casts' : 'bay', castShadow: shade || shell });
  };
  try { build(); } finally { b.geo = geo; }
}

/** The level's materials for something a script builds in this room: kit paint in the bay's own light. */
export const inBayLight = (mats: object): Record<string, THREE.Material> => { const all = mats as Record<string, THREE.Material>; return Object.assign(Object.create(all) as typeof all, { [RING]: all[BAY_RING]!, [RING_FINE]: all[BAY_FINE]! }); };

/** The nave's deck laid in tiles two feet across: a dark joint, each tile its own tone, and one in a dozen from a paler lot. */
export function tiled<M extends THREE.Material>(m: M): M {
  const before = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    before(s, r);
    if (!s.fragmentShader.includes('#include <lights_physical_fragment>')) throw new Error('The deck has no lit surface to tile');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `{
        vec3 at = ${BOUNCE_WORLD}; float nave = step(abs(at.x), 3.98) * step(at.y, 0.05) * step(1.52, abs(at.x)) * step(at.z, -3.52) * step(-22.6, at.z);
        vec2 q = (at.xz - vec2(1.52 * sign(at.x), -3.52)) / 0.615, cell = floor(q), e = abs(fract(q) - 0.5), w = fwidth(q) + 1e-4;
        float lot = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453), gap = max(smoothstep(0.488 - w.x, 0.492 + w.x * 0.5, e.x) * min(1.0, 0.016 / w.x), smoothstep(0.488 - w.y, 0.492 + w.y * 0.5, e.y) * min(1.0, 0.016 / w.y));
        diffuseColor.rgb *= mix(1.0, 0.72 * (0.7 + 0.34 * fract(lot * 7.3)) * (1.0 + 1.1 * step(0.915, lot)) * (1.0 - 0.8 * gap), nave);
        roughnessFactor = clamp(roughnessFactor + nave * (0.12 * fract(lot * 13.7) - 0.08 + 0.4 * gap), 0.05, 1.0);
      }
      #include <lights_physical_fragment>`);
  };
  m.customProgramCacheKey = () => `${key()}|tiled`;
  return m;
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

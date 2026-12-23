// Cold Storage's light, and its own copy of the kit's material: frost lies on what faces up and thickens toward the roof,
// the padding is quilted white at its seams, and one shared melt front (CRANE_FROST.melt) clears frost and leaves water.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { bounceVolume, type BounceField } from '../../render/materials/bounce-volume';
import { fineRing, RING_FINE, RING, ringLots, ringMaterial } from '../../render/materials/ring';
import { clearIceMaterial, ICE } from '../../render/materials/ring-extras';
import { HOAR, hoarMaterial } from '../../render/materials/hoar-feather';
import { paintIndex } from '../../render/materials/ring-paints';
import { SOFT_FROST, softFrostMaterial } from '../../render/materials/soft-frost';
import { eachTier } from '../../render/tiers';
import { CRANE_FROST } from './coldstorage-props';

export const COLD_RING = 'ring-cold';
const COLD_FINE = 'ring-cold-fine';
/** Room, and the canyon behind the guard. */
export const NORTH = -94, CANYON_END = -130.5;
/** Extra frost everywhere, frost on what faces up, damp. */
const WEATHER = { value: new THREE.Vector3(0.0, 0.3, 0) };
/** Quilting drawn this many times larger than the pods' bay has it: these walls are seen from twenty metres. */
const BIG = 1.5;

const ease = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** How much of the room's light gets this far down the canyon. */
export const canyonFade = (z: number) => z > NORTH ? 1 : 0.06 + 0.94 * Math.exp((z - NORTH) / 8);
/** Lamps along each aisle's roof: pools of light with dark between them. */
export const AISLE_LAMPS = [-98.5, -107, -116, -125];
const pool = (z: number) => AISLE_LAMPS.reduce((s, at, i) => s + Math.exp(-(((z - at) / 1.9) ** 2)) * 0.62 ** i, 0);

let field: BounceField | null = null;
/** What the floods throw back off the ice: strongest low down and in the middle, and thinning into the racks. */
const bounce = () => field ??= bounceVolume({
  min: [20, -4, -132], max: [48, 13, -66], cell: 2, color: 0xb9cbe8, strength: { value: 1 },
  sample(x, y, z) {
    if (z < NORTH) return { light: 0.04 * canyonFade(z) + 0.4 * pool(z) * (0.25 + 0.75 * ease(-3, 10, y)), from: [0, 0.35, 0.45] };
    const dx = x - 34, dz = z + 81, r = Math.hypot(dx * 0.9, dz), l = Math.max(1, Math.hypot(dx, 5 - y, dz));
    return { light: (0.4 + 0.55 * ease(6, 14, r)) * (1 - 0.55 * ease(4, 11, y)), from: [-dx / l * 0.9, -0.3, -dz / l * 0.9] };
  },
});

/** Ice, drifts and hoar that let go where the melt front has been. The front is as ragged as the rail's own. */
const thaws = <M extends THREE.Material>(m: M, name: string): M => {
  const before = m.onBeforeCompile;
  m.name = name;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.uniforms.uMeltCentre = CRANE_FROST.melt.centre; s.uniforms.uMeltRadius = CRANE_FROST.melt.radius;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vThawW;').replace('#include <project_vertex>', '#include <project_vertex>\nvThawW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vThawW; uniform vec3 uMeltCentre; uniform float uMeltRadius;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (uMeltRadius > 0.01 && distance(vThawW, uMeltCentre) + 0.5 * sin(vThawW.x * 2.3 + vThawW.z * 1.7) + 0.35 * sin(vThawW.z * 5.1 - vThawW.y * 3.7) + 0.2 * sin(vThawW.x * 11.0 + vThawW.y * 7.0) < uMeltRadius) discard;`);
  };
  m.customProgramCacheKey = () => name;
  return m;
};
const SWAPS: Record<string, string> = { [ICE]: 'cold-ice', [SOFT_FROST]: 'decal-cold-drift', [HOAR]: 'cold-hoar' };
const chilled = (m: THREE.MeshStandardMaterial, name: string) => {
  const before = m.onBeforeCompile;
  m.name = name;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    const swap = (from: string, to: string) => { if (!s.fragmentShader.includes(from)) throw new Error(`${name}: ring.ts no longer has "${from}"`); s.fragmentShader = s.fragmentShader.replace(from, to); };
    s.uniforms.uMeltCentre = CRANE_FROST.melt.centre; s.uniforms.uMeltRadius = CRANE_FROST.melt.radius;
    swap('#include <common>', '#include <common>\nuniform vec3 uMeltCentre; uniform float uMeltRadius;');
    // The same ragged front that runs along the rail (render/materials/frost.ts).
    swap('float cold = vRing.a', `float thawed = uMeltRadius < 0.01 ? 0.0 : 1.0 - smoothstep(-0.5, 0.9, distance(W, uMeltCentre) - uMeltRadius + (M2.r - 0.5) * 1.8 + (M1.g - 0.5) * 1.2);
    if (thawed > 0.5 && id == ${paintIndex.frost * 2}) discard;
    float cold = vRing.a`);
    swap('if (wet > 0.0) {', 'wet = max(wet, thawed * 0.85);\n    if (wet > 0.0) {');
    swap('if (want > 0.004) {', `want = (want + 0.16 * smoothstep(5.0, 11.0, W.y) * M1.g + 0.2 * smoothstep(0.8, 0.0, W.y) * step(-0.5, W.y) * M2.g) * (1.0 - thawed) * (1.0 - stitch);
    // Paint that has stood at sixty below for years: a skin of fine crystals that breaks up every pale face.
    float skin = (texture2D(uRingMacro, wall * 4.7 + W.x * 0.13).g * 0.45 + texture2D(uRingMacro, wall * 13.0).r * 0.55) * smoothstep(0.12, 0.35, dot(albedo, vec3(0.33))) * (1.0 - metal) * (1.0 - thawed);
    float bloom = smoothstep(0.36, 0.78, skin + (M2.g - 0.5) * 0.22 + corner * 0.25);
    albedo *= mix(0.93, 1.0, bloom); albedo = mix(albedo, vec3(0.80, 0.88, 0.95), bloom * 0.34); rough = mix(rough * 0.82, 0.9, bloom);
    if (want > 0.004) {`);
    swap('rough = mix(rough, iced.b,', `albedo = mix(albedo, vec3(0.80, 0.88, 0.94) * mix(1.0, shade, 0.6), ringIce * smoothstep(0.7, 0.95, cold) * 0.72); // solid white where it stands thickest: the drums\n      rough = mix(rough, iced.b,`);
    swap('albedo *= dark * (1.0 + thread * 2.2);', `albedo *= dark * (1.0 + thread * 2.2) * vec3(1.02, 1.16, 1.34); // dry cloth in hard blue-white light: the ink shows
      float rimed = (1.0 - smoothstep(0.0, 0.006 + 0.012 * M2.g, d)) * smoothstep(0.62, 0.95, M1.g * 0.6 + M2.r * 0.35 + 0.22 * smoothstep(2.0, 9.0, W.y)) * (1.0 - thawed);
      albedo = mix(albedo, vec3(0.30, 0.38, 0.47), rimed * 0.3 * seen);`);
  };
  m.customProgramCacheKey = () => name;
  return bounce().apply(m);
};
export const coldLots = () => chilled(ringLots(), `${COLD_RING}-lots`);

/** Draw what `build` makes in the room's own material. Only `casts` throws shadows. */
export function inCold(b: LevelBuilder, build: () => void, casts = false) {
  b.derive(COLD_RING, 'steel', () => chilled(ringMaterial(undefined, WEATHER), COLD_RING)); b.derive(COLD_FINE, 'steel', () => fineRing(chilled(ringMaterial(undefined, WEATHER), COLD_RING)));
  b.derive('cold-ice', 'ice', (m) => thaws(clearIceMaterial(m), 'cold-ice')); b.derive('decal-cold-drift', 'steel', () => thaws(softFrostMaterial(), 'decal-cold-drift'));
  b.derive('cold-hoar', 'steel', () => bounce().apply(thaws(hoarMaterial(), 'cold-hoar')));
  const geo = b.geo;
  b.geo = (mat, g, o) => {
    if (SWAPS[mat]) return geo.call(b, SWAPS[mat]!, g, { ...o, batch: SWAPS[mat] });
    if (mat !== RING && mat !== RING_FINE) return geo.call(b, mat, g, o);
    const skin = String(g.userData.skin ?? '');
    if (skin.startsWith(`${RING}:inkPad`)) eachTier(g, (t) => { const uv = t.getAttribute('uv').array as Float32Array; for (let i = 0; i < uv.length; i++) uv[i] = uv[i]! / BIG; });
    g.userData.skin = skin.replace(RING, COLD_RING);
    const shade = casts && o?.castShadow !== false, shell = o?.batch === 'shadow-shell';
    geo.call(b, mat === RING ? COLD_RING : COLD_FINE, g, { nativeUV: true, batch: shell ? 'shadow-shell' : shade ? 'cold-casts' : 'cold', castShadow: shade || shell });
  };
  try { build(); } finally { b.geo = geo; }
}

const FLOOD = 0xdcebff;
/** Where the four floods' lenses hang. */
export const FLOODS = ([[28, -74], [40, -74], [28, -88], [40, -88]] as const).map(([x, z]) => new THREE.Vector3(x, 8.4, z));
/** Four hard cold floods over the ice, hung on rods from the roof, with a cone of light in clear air. */
export function floods(b: LevelBuilder, roof: (x: number) => number) {
  for (const { x, z } of FLOODS) {
    b.highbay(x, roof(x), z, roof(x) - 8.6, { color: FLOOD, intensity: 820, angle: 0.5, beam: x < 34 ? 0.05 : 0.13, fill: 15 });
    // A white enamel shade, as the pictures have it.
    for (const part of b.pendants.at(-1)!.parts) if (part[0] === 'hullDark') part[0] = 'podWhite';
  }
}

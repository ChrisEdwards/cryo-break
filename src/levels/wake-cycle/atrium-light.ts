// The Grand Atrium's light: its own copies of the kit's materials, which dim as one with the hall. Everything that glows
// in the room (lenses, pools of light on the walls, bounced light) reads `hall.level`; atrium-lockdown.ts drives it.
import type * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { bounceVolume } from '../../render/materials/bounce-volume';
import { RING, ringMaterial } from '../../render/materials/ring';
import { LENS, lensMaterial, WASH, washMaterial } from '../../render/materials/ring-extras';
import { eachTier, Tiered } from '../../render/tiers';
import { lineMaterial, PULSE } from '../kit/pulse';
import { put, putLens, toRing, type Paint } from '../kit/paint';

export const HALL_RING = 'ring-atrium', HALL_LENS = 'hall-lens', HALL_WASH = 'decal-hall-wash', HALL_PULSE = 'hall-pulse';
/** 1 is the hall on standby. */
export const hall = { level: { value: 1 } };
/** How red the sleeper board is burning, 0..1: read from the board itself, never the other way round. */
export const boardGlow = { value: 0 };
export const BOARD_RED = 0xff2418;
/** Pools painted in this belong to the board: they are dark until it burns. */
export const BOARD_POOL = 0xff0000;

const CZ = -81;
const ease = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Light from her column and from the lamps, once it has been round the room: it draws the ribs and leaves the ink dark. */
const bounce = () => bounceVolume({
  min: [-25, -3, CZ - 24], max: [25, 27, CZ + 24], cell: 2, color: 0xc3cdee, strength: hall.level,
  sample(x, y, z) {
    const dz = z - CZ, r = Math.hypot(x, dz);
    // Most on the arcade and the drum, thinning up the dome; the floor and what lies under the walk keep their own pools.
    const light = 0.2 + ease(4, 9, y) * ease(8, 19, r) * (0.35 + 0.75 * ease(24, 15, y));
    const l = Math.max(1, Math.hypot(r, 9 - y)); // it comes from the middle of the column
    return { light, from: [-x / l * 0.8, (9 - y) / l * 0.8, -dz / l * 0.8] };
  },
});

/** Quilting drawn this many times larger than the pods' bay has it: these walls are seen from thirty metres. */
const BIG = 2.3;
/** What the hall's first fittings were made of, and the kit paint each has become. */
const REPAINTED: Record<string, Paint> = {
  gunmetal: 'steelDark', hullDark: 'plum', robotDark: 'charcoal', steel: 'aluminiumDark', medPanel: 'pearlCool', paintTeal: 'pearl', pipe: 'pearl', vent: 'charcoal', rubber: 'rubber',
};
/** Draw what `build` makes in the hall's own materials, in as few calls as can be. Only `casts` throws shadows. */
export function inHall(b: LevelBuilder, build: () => void, casts = false) {
  b.derive(HALL_RING, 'steel', () => { const m = bounce().apply(ringMaterial()); m.name = HALL_RING; return m; });
  b.derive(HALL_LENS, 'farmDiffuser', (d) => dims(lensMaterial(d), HALL_LENS, 'totalEmissiveRadiance = vColor.rgb', `float warm = smoothstep(1.15, 1.7, vColor.r / (vColor.b + 0.01)) * uBoard; // the amber fittings burn red with the board
    totalEmissiveRadiance = mix(uHall, 1.0, warm) * mix(vColor.rgb, vec3(0.4, 0.01, 0.005), warm)`));
  b.derive(HALL_WASH, 'steel', () => dims(washMaterial(), HALL_WASH, 'vColor.a * r * r', '(vColor.g + vColor.b < 0.004 ? uBoard : vColor.b < 0.5 * vColor.r ? uHall * (1.0 - 0.85 * uBoard) : uHall) * vColor.a * r * r'));
  b.derive(HALL_PULSE, 'steel', () => dims(lineMaterial(), HALL_PULSE, 'uBreath + 0.02);', 'uBreath + 0.02) * mix(vec3(max(uHall, 0.12)), vec3(1.5, 0.02, 0.012), uBoard);'));
  const geo = b.geo, sink = b as unknown as { push: (mat: string, g: THREE.BufferGeometry) => void }, own = Object.hasOwn(sink, 'push'), push = sink.push;
  b.geo = (mat, g, o) => {
    if (mat === PULSE) return geo.call(b, HALL_PULSE, g, o);
    if (mat === LENS) return geo.call(b, HALL_LENS, g, o);
    if (mat === WASH) return geo.call(b, HALL_WASH, g, o);
    if (REPAINTED[mat]) return put(b, REPAINTED[mat], g instanceof Tiered ? g : toRing(g), { shadow: o?.castShadow });
    const glow = /^emi_([0-9a-f]+)_([\d.]+)$/.exec(mat);
    if (glow) return putLens(b, toRing(g), parseInt(glow[1]!, 16), Number(glow[2]) * 0.7);
    if (mat !== RING) return geo.call(b, mat, g, o);
    const skin = String(g.userData.skin ?? '');
    if (skin.startsWith(`${RING}:inkPad`)) eachTier(g, (t) => { const uv = t.getAttribute('uv').array as Float32Array; for (let i = 0; i < uv.length; i++) uv[i] = uv[i]! / BIG; });
    g.userData.skin = skin.replace(RING, HALL_RING);
    const shade = casts && o?.castShadow !== false;
    geo.call(b, HALL_RING, g, { nativeUV: true, batch: shade ? 'hall-casts' : o?.batch === 'shadow-shell' ? o.batch : 'hall', castShadow: shade || o?.batch === 'shadow-shell' });
  };
  // Boxes with colliders don't go through `geo`.
  sink.push = (mat, g) => { if (REPAINTED[mat]) b.geo(mat, g); else push.call(b, mat, g); };
  try { build(); } finally { b.geo = geo; if (own) sink.push = push; else delete (sink as { push?: unknown }).push; }
}
/** A material whose glow follows the hall's level. */
function dims<M extends THREE.Material>(m: M, name: string, from: string, to: string): M {
  const before = m.onBeforeCompile;
  m.name = name;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.uniforms.uHall = hall.level; s.uniforms.uBoard = boardGlow;
    if (!s.fragmentShader.includes(from)) throw new Error(`${name}: nothing to dim`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHall, uBoard;').replace(from, to);
  };
  m.customProgramCacheKey = () => name;
  return m;
}

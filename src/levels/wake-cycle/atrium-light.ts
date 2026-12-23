// The Grand Atrium's light: its own copies of the kit's materials, which dim as one with the hall. Everything that glows
// in the room (lenses, pools of light on the walls, bounced light) reads `hall.level`; atrium-lockdown.ts drives it.
import type * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { BOUNCE_WORLD, bounceVolume, type BounceField } from '../../render/materials/bounce-volume';
import { fineRing, RING, RING_FINE, ringMaterial } from '../../render/materials/ring';
import { LENS, lensMaterial, WASH, washMaterial } from '../../render/materials/ring-extras';
import { eachTier, Tiered } from '../../render/tiers';
import { archLamps, CROWN } from './atrium-drum';
import { lineMaterial, PULSE } from '../kit/pulse';
import { put, putLens, toRing, type Paint } from '../kit/paint';

export const HALL_RING = 'ring-atrium', HALL_FINE = 'ring-atrium-fine', HALL_LENS = 'hall-lens', HALL_WASH = 'decal-hall-wash', HALL_PULSE = 'hall-pulse';
/** 1 is the hall on standby. */
export const hall = { level: { value: 1 } };
/** How red the sleeper board is burning, 0..1: read from the board itself, never the other way round. */
export const boardGlow = { value: 0 };
export const BOARD_RED = 0xff2418;
/** Pools painted in this belong to the board: they are dark until it burns. */
export const BOARD_POOL = 0xff0000;

const CZ = -81;
const ease = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const BOX = { min: [-25, -3, CZ - 24], max: [25, 27, CZ + 24], strength: hall.level } as const;
/** Light from her column once it has been round the room: it draws the ribs, and dies away up the dome. */
let field: BounceField | null = null, rakes: BounceField | null = null;
const bounce = () => field ??= bounceVolume({
  ...BOX, cell: 2, color: 0xc3cdee,
  sample(x, y, z) {
    const dz = z - CZ, r = Math.hypot(x, dz);
    // Most on the arcade and the drum, thinning up the dome; the floor and what lies under the walk keep their own pools.
    const light = 0.2 - 0.1 * ease(13, 20, y) + ease(4, 9, y) * ease(8, 19, r) * (0.22 + 0.88 * ease(22, 14, y));
    // The plant bays' own lamps, under their lintels.
    const px = Math.abs(x) - 18.6, pz = Math.abs(dz) - 18.6, plant = 1.5 * Math.exp(-(px * px + pz * pz) / 2.2) * ease(6, 4, y);
    if (plant > 0.15) return { light: light * 0.5 + plant, from: [-Math.sign(x) * 0.42, 0.7, -Math.sign(dz) * 0.42] };
    // And the work lamps over the coolant skids.
    const sx = Math.max(0, Math.abs(Math.abs(x) - 10) - 2.6), sz = dz - 19.2, skids = 1.1 * Math.exp(-(sx * sx + sz * sz) / 1.6) * ease(3.6, 2.6, y);
    if (skids > 0.15) return { light: light * 0.5 + skids, from: [0, 0.75, -0.66] };
    const l = Math.max(1, Math.hypot(r, 9 - y)); // it comes from the middle of the column
    return { light, from: [-x / l * 0.95, (9 - y) / l * 0.95, -dz / l * 0.95] };
  },
});
/** Light on the padding: each arch's own lamp falling down it, and what the window spills over the crown. It comes from its
 * lamp, nearly along the wall, so that the quilting stands out; and it ends, so that the ink between is black. */
const raking = () => {
  if (rakes) return rakes;
  const lamps = archLamps();
  return rakes = bounceVolume({
    ...BOX, cell: 1, color: 0xc4dcee, as: 'raking',
    sample(x, y, z) {
      let light = 0, fx = 0, fy = 0, fz = 0;
      const take = (dx: number, dy: number, dz: number, k: number) => { const l = Math.hypot(dx, dy, dz) || 1; light += k; fx += dx / l * k; fy += dy / l * k; fz += dz / l * k; };
      if (y > 4.5 && y < 12) for (const [a, h, c] of lamps) { const dx = a - x, dy = h - y, dz = c - z, d = dx * dx * 2 + dy * dy + dz * dz; if (d < 60) take(dx, dy, dz, 2.1 / (0.45 + d) ** 1.75); }
      // Down the back of each plant bay, from under its lintel.
      if (y < 5) { const ax = Math.abs(x), az = Math.abs(z - CZ), over = ax + az - 36; if (ax > 15 && az > 15 && over > 0.4) { const dy = 4.7 - y; take(-Math.sign(x) * 0.8, dy, -Math.sign(z - CZ) * 0.8, 1.0 / (0.6 + dy * dy * 0.5) ** 1.1); } }
      if (y > 12.5) { const r = Math.hypot(x, z - CZ) || 1, s = 6 / r, dx = x * s - x, dz = (z - CZ) * s - (z - CZ), dy = CROWN - 0.6 - y; take(dx, dy, dz, 0.24 / (1 + (dx * dx + dy * dy + dz * dz) / 14)); }
      const l = light || 1;
      return { light, from: [fx / l, fy / l, fz / l] };
    },
  });
};
/** How pale a pixel's paint is, 0..1. */
const PALE = 'smoothstep(0.05, 0.22, dot(diffuseColor.rgb, vec3(0.3333)))';
/** Satin on pale metal: her column and the window, as shapes the reflection can find. It moves along a rib as you do. */
function satin(m: THREE.MeshStandardMaterial) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.uniforms.uHall = hall.level;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHall;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {
        vec3 at = ${BOUNCE_WORLD}, N = inverseTransformDirection(normal, viewMatrix), R = reflect(normalize(at - cameraPosition), N);
        vec2 flat2 = vec2(0.0, ${CZ.toFixed(1)}) - at.xz; float far = length(flat2);
        vec3 column = normalize(vec3(flat2.x, clamp(at.y + R.y / max(0.05, length(R.xz)) * far, 2.0, 13.0) - at.y, flat2.y));
        vec3 window = normalize(vec3(0.0, ${CROWN.toFixed(1)}, ${CZ.toFixed(1)}) - at);
        // Where the surface turns within a pixel (a thin pipe) the highlight spreads and pales, and a bevel, narrower than a pixel and flat, has none: sharp, they break into dashes.
        vec3 nx = dFdx(N), ny = dFdy(N); float soft = 1.0 / (1.0 + 16.0 * min(4.0, 2.0 * (dot(nx, nx) + dot(ny, ny))));
        float shine = soft * (1.5 * pow(max(0.0, dot(R, column)), 16.0 * soft) + 0.6 * uHall * pow(max(0.0, dot(R, window)), 14.0 * soft));
        reflectedLight.directSpecular += vec3(0.62, 0.72, 1.0) * shine * ${PALE} * (1.0 - 0.9 * vRing.b) * min(1.0, dot(vRing.rgb, vec3(0.3333)) * 1.2);
      }`);
  };
  m.customProgramCacheKey = () => `${key()}|satin`;
  return m;
}

/** Quilting drawn this many times larger than the pods' bay has it: these walls are seen from thirty metres. */
const BIG = 2.3;
/** What the hall's first fittings were made of, and the kit paint each has become. */
const REPAINTED: Record<string, Paint> = {
  gunmetal: 'steelDark', hullDark: 'plum', robotDark: 'charcoal', steel: 'aluminiumDark', medPanel: 'pearlCool', paintTeal: 'pearl', pipe: 'pearl', vent: 'charcoal', rubber: 'rubber',
};
/** Draw what `build` makes in the hall's own materials, in as few calls as can be. Only `casts` throws shadows. */
export function inHall(b: LevelBuilder, build: () => void, casts = false) {
  const made = () => { const m = satin(raking().apply(bounce().apply(ringMaterial(), `mix(0.35, 1.0, ${PALE})`), `mix(19.0, 0.3, ${PALE})`)); m.name = HALL_RING; return m; };
  b.derive(HALL_RING, 'steel', made); b.derive(HALL_FINE, 'steel', () => fineRing(made()));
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
    if (mat !== RING && mat !== RING_FINE) return geo.call(b, mat, g, o);
    const skin = String(g.userData.skin ?? '');
    if (skin.startsWith(`${RING}:inkPad`)) eachTier(g, (t) => { const uv = t.getAttribute('uv').array as Float32Array; for (let i = 0; i < uv.length; i++) uv[i] = uv[i]! / BIG; });
    g.userData.skin = skin.replace(RING, HALL_RING);
    const shade = casts && o?.castShadow !== false;
    geo.call(b, mat === RING ? HALL_RING : HALL_FINE, g, { nativeUV: true, batch: shade ? 'hall-casts' : o?.batch === 'shadow-shell' ? o.batch : 'hall', castShadow: shade || o?.batch === 'shadow-shell', ownRoom: o?.batch !== 'shadow-shell' });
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

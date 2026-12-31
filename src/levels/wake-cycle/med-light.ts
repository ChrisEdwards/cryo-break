// Med-Deck's light. The ward is lit by its whole ceiling, so nothing in it has a shadow; the theatre has one pool, and
// everything round it is lit only by what comes back up off that floor. Screens and signs are built outside `inMed`.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { bounceVolume, type BounceField } from '../../render/materials/bounce-volume';
import { RING, ringMaterial } from '../../render/materials/ring';
import { glowSheet, SOFT_GLOW, softGlowMaterial } from '../../render/materials/soft-glow';
import { eachTier } from '../../render/tiers';
import { power } from '../kit/pulse';
import { BACK, CROWN, DECK_Y, DOOR_H, DOORS, EDGE, SCRUB, STAIR_LAMP, TABLE, WALL } from './med-plan';

export const MED_RING = 'ring-med';
/** Quilting drawn this much larger than the pods' bay has it. */
const BIG = 1.35;
/** How much more of it dark paint takes than pale: enough to see the quilting by, or ink is only black. */
const INK = '2.2';
/** What the ward's ceiling gives, and the pool. */
export const DAY = 0xf1f2ff, POOL = 0xf3f6ff, VIOLET = 0xa88eff;

const ease = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
let field: BounceField | null = null;
export const medBounce = () => field ??= bounceVolume({
  min: [BACK - 0.6, -0.6, -93.6], max: [-20.4, 8.4, -68.4], cell: 0.6, color: 0xe6e8f8, strength: power,
  sample(x, y, z) {
    if (x > WALL) {
      // A lit ceiling: even, from above, and thinner in the corners and down by the skirting.
      const in0 = Math.min(x + 32.7, -21 - x), end = Math.min(z + 93, -69 - z);
      return { light: 2.6 * (0.52 + 0.48 * ease(-0.4, 2.6, in0)) * (0.7 + 0.3 * ease(0, 3, end)) * (0.8 + 0.2 * ease(0, 2.2, y)), from: [in0 < 2 ? (x < -26.85 ? 0.3 : -0.3) : 0, 0.5, end < 2 ? (z < -81 ? 0.25 : -0.25) : 0] };
    }
    let light = 0.09, fx = 0, fy = 0.2, fz = 0;
    const take = (dx: number, dy: number, dz: number, k: number) => { const l = Math.hypot(dx, dy, dz) || 1; light += k; fx += dx / l * k; fy += dy / l * k; fz += dz / l * k; };
    // Up off the pale floor under the table, and down the dome from the window.
    const dx = TABLE[0] - x, dz = TABLE[1] - z, d = dx * dx + dz * dz + (y - 0.4) ** 2, shut = x < EDGE - 0.1 && y < 3.3 && y > 1.9 ? 0.15 : 1;
    take(dx, 0.4 - y, dz, shut * 1.7 / (1 + d / 10.5));
    if (y > 4.6) {
      const r2 = dx * dx + dz * dz; take(dx * 0.3, -6, dz * 0.3, 0.5 / (1 + r2 / 30)); take(dx, CROWN - 0.3 - y, dz, 0.3 / (1 + r2 / 14));
    }
    // A little down every wall from the cornice, so that the padding shows its stitches and not only its dark.
    const near = Math.min(x - BACK, z + 93, -69 - z), wall = WALL - 0.3 - x; if (y < 5.6) take(near === x - BACK ? 0.35 : 0, 1, near === z + 93 ? 0.35 : near === -69 - z ? -0.35 : 0, 0.2 * ease(1.4, 0.2, Math.min(near, wall)) * ease(-0.5, 5, y));
    // Down off the dome onto the dark floor, so that it reads as a floor.
    if (y < 1.2 && x > EDGE) take(0, 1, 0, 0.75 / (1 + (dx * dx + dz * dz) / 60));
    // Daylight through the two doorways, a couple of metres and no more.
    for (const [at, w] of DOORS) if (y < DOOR_H + 0.6) take(1, 0.3, (at - z) * 0.2, 0.5 * Math.exp(-(WALL - 0.3 - x) / 1.5) * ease(w / 2 + 1, w / 2 - 0.4, Math.abs(z - at)));
    // The sterilising strips over the scrub trough.
    if (z < -90) take(-35.2 - x, 2.9 - y, -92.8 - z, 0.10 / (0.5 + (x + 35.2) ** 2 * 0.4 + (z + 92.8) ** 2));
    // Down from the lamp over the stair's foot, on to the treads and the walls either side.
    if (x > EDGE || y > DECK_Y) { const ax = STAIR_LAMP[0] - x, az = STAIR_LAMP[1] - z; take(ax, 6 - y, az, 1.5 / (1 + (ax * ax + az * az) / 5 + (5 - y) ** 2 / 40)); }
    // The gallery's own small lamps.
    if (x < EDGE && y > DECK_Y) take(0, 1, 0, 0.8);
    // Under it, what its lamps throw back off the floor: overhead stays readable.
    if (x < EDGE + 0.3 && y < DECK_Y) take(0, -1, 0, 0.42 * ease(BACK + 0.5, BACK + 3, x) * ease(0.4, 2, y));
    const l = Math.hypot(fx, fy, fz) || 1, one = Math.min(0.92, l / light);
    return { light: light * 1.45, from: [fx / l * one, fy / l * one, fz / l * one] };
  },
});

/** Draw what `build` makes in the room's own material. Only `casts` throws shadows. */
export function inMed(b: LevelBuilder, build: () => void, casts = false) {
  b.derive(MED_RING, 'steel', () => { const m = medBounce().apply(ringMaterial(), `mix(${INK}, 1.0, smoothstep(0.03, 0.065, dot(diffuseColor.rgb, vec3(0.3333))))`); m.name = MED_RING; return m; });
  const geo = b.geo;
  b.geo = (mat, g, o) => {
    if (mat !== RING) return geo.call(b, mat, g, o);
    const skin = String(g.userData.skin ?? '');
    if (skin.startsWith(`${RING}:inkPad`)) eachTier(g, (t) => { const uv = t.getAttribute('uv').array as Float32Array; for (let i = 0; i < uv.length; i++) uv[i] = uv[i]! / BIG; });
    g.userData.skin = skin.replace(RING, MED_RING);
    const shade = casts && o?.castShadow !== false, shell = o?.batch === 'shadow-shell';
    geo.call(b, MED_RING, g, { nativeUV: true, batch: shell ? 'shadow-shell' : shade ? 'med-casts' : 'med', castShadow: shade || shell });
  };
  try { build(); } finally { b.geo = geo; }
}

export function putGlow(b: LevelBuilder, points: Parameters<typeof glowSheet>[0], bright: number[][], color: number, strength: number) {
  b.derive(SOFT_GLOW, 'steel', () => softGlowMaterial(SOFT_GLOW, power));
  b.geo(SOFT_GLOW, glowSheet(points, bright, color, strength), { nativeUV: true, castShadow: false, batch: 'glow' });
}

/** The lamps that light what moves. The walls have the bounce. */
export function medLamps(b: LevelBuilder) {
  // Each lamp's reach (1.4 times the range given) stops short of the heat-loss screen (-20.9, 2.85, -83.5): its glass
  // mirrors whatever lamp reaches it, and the player would see a white star on the graph.
  for (const [x, z, k, range] of [[-25, -72.8, 10, 7.4], [-30.2, -78.6, 13, 6.8], [-30.2, -84.4, 13, 6.5], [-25.2, -91, 11, 5.8]] as const) b.lamp([x, 3.7, z], DAY, k, range, { flicker: 'hum', seed: x * 3.1 + z });
  // Over the door, for its leaf and the screen's case. So high and so near the wall, the glass can only mirror it to
  // somebody standing under it.
  b.lamp([-21.55, 4.2, -81.4], DAY, 1.2, 3);
  // The pool: straight down from the window.
  b.lamp([TABLE[0], CROWN - 0.35, TABLE[1]], POOL, 620, 12, { spot: { dir: [0, -1, 0], angle: 0.325, len: 8, beam: 0.035 } });
  b.lamp([-35.2, 2.5, -91.6], VIOLET, 2.2, 4.5);
  b.lamp([BACK + 3.3, 5, -84.9], DAY, 9, 6); b.lamp([BACK + 3.3, 5, -76.6], DAY, 9, 6);
  b.lamp([STAIR_LAMP[0], 5.3, STAIR_LAMP[1]], DAY, 13, 5.6);
  b.lamp([BACK + 3.4, 1.8, SCRUB + 5.4], DAY, 1.4, 4.5);
}

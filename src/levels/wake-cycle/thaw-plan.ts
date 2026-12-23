// The Thaw Corridor's shape: a low lobby, a clinic passage, a bellows that swells to seven metres over the pit, and a dock.
// z runs from the pod bay's door (-25) to the atrium's (-60).
import type { V2, V3 } from '../kit/shape';
import type { Outline } from '../shared/blockout';

/** Half the corridor's width where it is a passage, and at the pit. Everything that stops a body stands on these lines. */
export const HALF = 2.5, WIDE = 4;
export const PIT = { z0: -36, z1: -44, floor: -3.5, deep: -11 } as const;
export const HULL: Outline = [[HALF, -25], [HALF, -33], [WIDE, -35.5], [WIDE, -44.5], [HALF, -47], [HALF, -60], [-HALF, -60], [-HALF, -47], [-WIDE, -44.5], [-WIDE, -35.5], [-HALF, -33], [-HALF, -25]];
/** The middles of the rings at the bellows' two mouths, and the frames that hold it open. */
export const NEAR = -33.12, FAR = -46.88, FRAMES = [-36.06, -40, -43.94] as const;
export const ARCH = -27.4, SHUTTER = -50.4, ALCOVE = -30, CACHE = -52;
/** Where the walls end in the walk, and in the dock. */
export const CORNICE = 3.2, LOBBY = 3.8;

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** The line that stops a body, at z. */
export const half = (z: number) => z > -35.5 ? HALF + (WIDE - HALF) * clamp((-33 - z) / 2.5) : HALF + (WIDE - HALF) * clamp((z + 47) / 2.5);

/** A roof that springs with full shoulders: height over the springing at x, for a half width and a rise. */
export const barrel = (x: number, w: number, rise: number, k = 2.3) => rise * Math.max(0, 1 - Math.abs(x / w) ** k) ** (1 / k);
/** The walk's roof, and the dock's, which drops a hand past the shutter. */
export const walkRoof = (x: number) => CORNICE + 0.24 + barrel(x, HALF, 1.02);
export const DOCK = { cornice: 3.42, spring: 3.68, rise: 1.44 } as const;
export const dockRoof = (x: number) => DOCK.spring + barrel(x, HALF, DOCK.rise);

/** How far through the bellows z is. */
const through = (z: number) => clamp((NEAR - z) / (NEAR - FAR));
/** Its crown: from the walk's height up to seven metres over the pit, and down to the dock's. */
export const crown = (z: number) => { const t = through(z); return 4.62 + 0.8 * t + 1.98 * Math.sin(Math.PI * t) ** 0.85; };
/** How far it leans out behind the line that stops a body. */
export const lean = (z: number) => 0.06 + 0.94 * Math.sin(Math.PI * through(z)) ** 0.75;
/** The bellows stands on a sill this high, and is widest here. */
export const SILL = 0.52;
const WAIST = (z: number) => 1.9 + 0.12 * (crown(z) - 4.62);
/** Its section at z: u from 0 on the west sill, over the crown at a half, to 1 on the east. `off` moves in from it. */
export function lung(u: number, z: number, off = 0): { p: V3; n: V2 } {
  const at = (q: number): V2 => {
    const s = q < 0.5 ? -1 : 1, k = 1 - Math.abs(q - 0.5) * 2, w = half(z) + lean(z), y0 = WAIST(z), foot = 0.24;
    if (k < foot) { const t = k / foot; return [s * (half(z) + 0.03 + (lean(z) - 0.03) * Math.sin(t * Math.PI / 2)), SILL + (y0 - SILL) * t]; }
    const a = (k - foot) / (1 - foot) * Math.PI / 2, e = 2 / 2.25;
    return [s * w * Math.cos(a) ** e, y0 + (crown(z) - y0) * Math.sin(a) ** e];
  };
  const [x, y] = at(u), a = at(Math.max(0, u - 0.004)), c = at(Math.min(1, u + 0.004)), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, n: V2 = [(c[1] - a[1]) / l, -(c[0] - a[0]) / l];
  return { p: [x + n[0] * off, y + n[1] * off, z], n };
}
/** What stops a shot overhead: the roofs as they are drawn. Over the pit bodies stop lower (`thaw.ts`). */
export const roofAt = (x: number, z: number) => z > -27.7 ? LOBBY + 0.03 : z > NEAR ? walkRoof(x) + 0.03 : dockRoof(x) + 0.03;
/** Where bodies have always stopped: a gable. */
export const gable = (x: number) => 4.5 + Math.max(0, 1 - Math.abs(x) / 4.5);

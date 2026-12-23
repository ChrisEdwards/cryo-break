// The Heart's bounced daylight: soft light on the wall, the terraces and the foot of the dome, as bright as the lamps
// left them dark. In the pictures that ring is the bright ground the main, the vines and the leaves stand against.
import { bounceVolume } from '../../render/materials/bounce-volume';
import { ARRIVAL, domeY, GROUND, GROW_PANELS, HEART_CENTER, HEART_TOP, inDrum, UNDERCROFT } from './heart-layout';

/** What each lamp under the panels throws: x, height over the ground, z, candelas, reach. heart.ts hangs them. */
export const DAY_LAMPS = [
  { at: [87.5, 9.8, -64], power: 700, reach: 26 }, { at: [109, 10.4, -65], power: 620, reach: 26 }, { at: [82.6, 9.6, -56.6], power: 960, reach: 22, rose: true }, { at: [89, 8.4, -42], power: 1000, reach: 23 },
  { at: [107, 8, -42.5], power: 720, reach: 23 }, { at: [116, 8.8, -43.5], power: 760, reach: 23 }, { at: [120.5, 8.4, -57], power: 900, reach: 23 },
] as const;
/** The room's daylight, 0..1: the script lets it sink. Panels, reflections and bounced light follow it. */
export const day = { value: 1 };

/** Light wanted on the wall, on the dome, and in the open; the least anywhere. In candelas over metres squared, like a lamp's. */
const WALL = 4.2, DOME = 0.9, INNER = 1.2, LEAST = 0.45, POOL = 44;
const ease = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export const heartBounce = bounceVolume({
  min: [63, GROUND - 1.5, -84], max: [137, HEART_TOP + 1, -28], cell: 2, color: 0xffc090, strength: day,
  sample(x, y, z) {
    const { r, degrees } = inDrum(x, z), roof = domeY(Math.min(1, r), degrees), up = Math.max(0, Math.min(1.2, (y - GROUND) / (roof - GROUND)));
    // Full on the ring outside the walk, and up over the foot of the dome; less on the crown.
    const ring = ease(0.42, 0.8, r), crown = ease(5, 2, roof - y) * (1 - ring), wanted = INNER * (1 - ease(0.5, 1, up) * 0.6) + (WALL - INNER) * ring + (DOME - INNER) * crown;
    let has = 0;
    for (const { at: [lx, ly, lz], power, reach } of DAY_LAMPS) { const d = Math.hypot(x - lx, y - GROUND - ly, z - lz); if (d < reach) has += power / Math.max(9, d * d) * (1 - (d / reach) ** 4) ** 2 * 0.62; }
    let light = Math.max(LEAST, wanted - has);
    // Each bank of panels lights the blankets round it: pools with dusk between them.
    if (y > roof - 6) for (const { at: [px, py, pz] } of GROW_PANELS) light += POOL / Math.max(3.2, (x - px) ** 2 + (y - py) ** 2 * 0.6 + (z - pz) ** 2) * 0.5;
    // Under the balcony it is dim: that is the undercroft's own light.
    if (y < ARRIVAL - 0.4 && z < -69.4 && x > UNDERCROFT.x0 - 1 && x < 122) light *= 0.12;
    const ox = HEART_CENTER[0] - x, oz = HEART_CENTER[1] - z, o = Math.max(1, Math.hypot(ox, oz)), rise = y > roof - 5 ? -0.1 - 1.4 * (1 - ring) : 0.62, l = Math.hypot(1, rise);
    return { light, from: [ox / o / l * 0.75, rise / l * 0.75, oz / o / l * 0.75] };
  },
});

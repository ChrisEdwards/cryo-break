import { hullMonitor } from '../../game/furniture';
import type { LevelBuilder, V3 } from '../../game/level';
import { rail } from './fixtures';
import { AMBER } from '../kit/fixtures';
import { collidersOnly } from '../kit/paint';
import { dressNursery } from './nursery-dress';
import { portal } from '../kit/portal';
import { TOWER_TRANSFER, TOWER_SHUTTER } from './tower-layout';
import { slabGeometry } from '../shared/blockout';
import { NURSERY_HATCH, NURSERY_SILL, NURSERY_X, NURSERY_Z } from './layout';
import {
  BAY, BAY_PLAN, CHILLER, GALLERY, GALLERY_CHILLER, GALLERY_PLAN, LANE, LANE_PLAN, NURSERY_BENCHES, NURSERY_COOLANT, NURSERY_FLOOR, NURSERY_PLAN, nurseryPoint, nurseryRoof, onPlan, RAMPS,
} from './nursery-layout';

export const NURSERY = 'propagation-nursery';
export const NURSERY_RELEASE = 'nursery-isolation-released';
export const NURSERY_CLEAR = 'nursery-cleared';
export const TOWER_SILL = NURSERY_SILL - 0.14;
export const TOWER_X = NURSERY_X + 19.25, TOWER_Z = NURSERY_Z + 2.98;
export const TOWER_OPENING = { w: 3.22, h: 2.77 };
export function buildNursery(b: LevelBuilder) { b.claim(NURSERY, () => build(b)); }

function build(b: LevelBuilder) {
  const p = nurseryPoint;
  const plan = onPlan(NURSERY_PLAN);
  b.data.zones.push({
    id: NURSERY, name: 'PROPAGATION NURSERY', min: p(-4.8, BAY - 0.6, -28.6), max: p(24.2, 8, 6.2), plan,
    checkpoint: p(1.4, GALLERY, 0), yaw: -Math.PI / 2, sees: [`nursery-intake@${NURSERY_HATCH}`, 'quarantine-lock', `${TOWER_TRANSFER}@${TOWER_SHUTTER}`],
    reverb: 'hall', fog: 0x24302e, fogDensity: 0.013, sky: 0xaebfb6, ground: 0x2e312c, exposure: 1.42, amb: 0.72, cold: 1,
  });
  collidersOnly(b, () => structure(b));
  dressNursery(b);
  b.data.canisters.push(...NURSERY_COOLANT);
  b.data.pickups.push({ kind: 'cells', pos: p(22.4, 0.31, -25.0), amount: 20 }, { kind: 'cells', pos: p(-3.5, 0.31, -17.6), amount: 12 });
  hullMonitor(b, ...p(17.3, 2.5, 5.98), Math.PI, 0.96, 'DECK 3', { conduit: 0.95 });
  b.data.sounds.push({ kind: 'ice', pos: p(8.6, 1.4, -5.4) }, { kind: 'ice', pos: p(6.0, 2.6, -24.0) });
  const { w, h } = TOWER_OPENING;
  portal(b, [TOWER_X - 0.12, TOWER_SILL, TOWER_Z], 'z', w, h, { color: AMBER, strength: 2.2, frost: 0.22, ice: 0.26, lamp: ['back'], leaf: { back: 3.45 + h + 0.12, reach: 0.12, paint: 'sageGrey' }, casing: { back: { side: 0.75, deep: 0.56, top: h + 0.66, paint: 'sageGrey' } },
    lining: [{ from: -0.46, to: -0.02, paint: 'sage', lower: 'sageDark' }, { from: 0.26, to: 0.46, paint: 'sage', lower: 'sageDark' }] });
  b.data.doors.push({ id: TOWER_SHUTTER, pos: [TOWER_X, TOWER_SILL + h / 2, TOWER_Z],
    size: [0.22, h, w], axis: 'z', lockedUntil: NURSERY_CLEAR, openOn: NURSERY_CLEAR, lampStays: true });
}

/** Everything you walk on, bump into and shoot against. nursery-dress.ts draws over it. */
function structure(b: LevelBuilder) {
  const p = nurseryPoint, plan = onPlan(NURSERY_PLAN);
  b.shell(plan, NURSERY_FLOOR, {
    wall: 'concrete', floor: 'concrete', ceil: 'hullDark', ceilAt: nurseryRoof, concave: true, noFloor: true, res: 0.5, conduit: false,
    open: [
      { at: [NURSERY_X, NURSERY_Z], w: 2.76, h: 2.66, y0: GALLERY },
      { at: [TOWER_X, TOWER_Z], ...TOWER_OPENING, y0: TOWER_SILL - NURSERY_FLOOR },
    ],
  });
  // The deck, with the bay cut out of it. The slab's own edge is the bay's retaining wall.
  const bay = onPlan(BAY_PLAN);
  b.solid('concrete', slabGeometry(plan, NURSERY_FLOOR, 2, [bay]));
  b.solid('deckPaint', slabGeometry(onPlan([[4.4, 5.7], [15.4, 5.7], [15.4, -14.2], [4.4, -14.2]]), NURSERY_FLOOR + BAY, 0.4));
  b.solid('grate', slabGeometry(onPlan(GALLERY_PLAN), NURSERY_FLOOR + GALLERY, GALLERY));
  b.solid('deckPaint', slabGeometry(onPlan(LANE_PLAN), NURSERY_FLOOR + LANE, LANE));
  for (const { low, high, width } of Object.values(RAMPS)) b.ramp(low, high, width, 'deckPaint', 0.23, false);
  b.physics.fillUnderRamp(RAMPS.entry.low, RAMPS.entry.high, RAMPS.entry.width);
  b.box(p(18.1, LANE - 0.2, 1.2), p(19.27, LANE + 0.012, 4.76), 'grate');

  const railing = (points: V3[]) => { for (let i = 1; i < points.length; i++) rail(b, points[i - 1]!, points[i]!); };
  // Both ramp rails stop short of the foot, so a tight turn doesn't catch on them.
  railing([p(10, BAY + (GALLERY - BAY) / 6.4, -1.78), p(4.6, GALLERY, -1.78), p(4.5, GALLERY, -12), p(4.5, 0.24, -14.4)]);
  railing([p(4.6, GALLERY, 1.83), p(10.9, GALLERY, 1.83), p(10.9, GALLERY, 2.5)]);
  railing([p(7.5, 0, -13), p(7.5, 0, -8.5), p(10.1, 0, -8.5), p(10.1, 0, -14)]);
  // The end post covers the end of the bay and leaves room for its plate clear of the wall trim.
  railing([p(15.3, 0, -14), p(15.3, 0, -13.4), p(15.3, LANE, -9.5), p(15.3, LANE, 5.7)]);

  for (const [x, y, z, w, d] of NURSERY_BENCHES) b.physics_box(p(x, y + 0.47, z), [w / 2, 0.47, d / 2]);
  for (const [[x0, z0, x1, z1], y] of [[CHILLER, 0], [GALLERY_CHILLER, GALLERY]] as const) b.physics_box(p((x0 + x1) / 2, y + 1.25, (z0 + z1) / 2), [(x1 - x0) / 2, 1.25, (z1 - z0) / 2]);
}

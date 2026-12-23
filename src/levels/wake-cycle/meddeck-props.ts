// What stops you in Med-Deck: each piece of equipment as plain boxes, its front facing -z. How they look: med-gear.ts.
import { Prop } from '../../game/furniture';
import type { LevelBuilder, V3 } from '../../game/level';

const solids = (boxes: [V3, V3][]) => (b: LevelBuilder, x: number, z: number, yaw: number) => {
  const p = new Prop(); for (const [c, half] of boxes) p.solid(c, half); p.place(b, x, 0, z, yaw);
};
/** A bed, and the drip beside it. */
export const bedSolids = solids([[[0, 0.56, -1.56], [0.56, 0.56, 1.24]], [[0.71, 1.08, -0.72], [0.22, 1.03, 0.095]]]);
export const troughSolids = solids([[[0, 0.50, -0.42], [1.18, 0.52, 0.39]]]);
export const cabinetSolids = solids([[[0, 0.93, -0.37], [0.75, 0.93, 0.39]]]);
export const gasSolids = solids([[[0, 0.56, -0.43], [0.58, 0.57, 0.34]]]);
export const benchSolids = solids([[[0, 0.24, 0], [0.715, 0.24, 0.2]]]);
/** The table, the plinth and the ring, which is open on one side. */
export const tableSolids = solids([
  [[0.1, 0.54, -0.51], [0.63, 0.55, 1.34]], [[-0.38, 0.65, 0.58], [0.93, 0.65, 0.30]],
  [[-1.14, 1.56, 0.58], [0.30, 0.88, 0.30]], [[-0.34, 2.71, 0.58], [0.85, 0.27, 0.30]],
]);

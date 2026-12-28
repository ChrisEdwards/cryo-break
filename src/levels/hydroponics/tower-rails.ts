import { gripCourse } from '../../game/harvester-grips';
import type { V3 } from '../../game/level';
import { T } from '../../tuning';
import { BASIN_FLOOR, BASIN_ICE, HALL_FLOOR, TOWERS, towerFoot } from './tower-layout';

const grips: V3[] = [], links: [number, number][] = [];
const low = HALL_FLOOR + 10, high = HALL_FLOOR + 16;
function node(p: V3) { return grips.push(p) - 1; }
function rail(a: number, b: number) {
  const [x, y, z] = grips[a], [bx, by, bz] = grips[b];
  const steps = Math.ceil(Math.hypot(bx - x, by - y, bz - z) / T.harvester.gripSpacing);
  const path = [a];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    path.push(node([x + (bx - x) * t, y + (by - y) * t, z + (bz - z) * t]));
  }
  path.push(b);
  for (let i = 1; i < path.length; i++) links.push([path[i - 1], path[i]]);
  return path;
}

// Frame corners keep the robot's body outside the octagonal tower when it changes directions.
const corners = [[-2.42, -2.42], [2.42, -2.42], [2.42, 2.42], [-2.42, 2.42]] as const;
function frame(y: number, i: number) {
  const [x, z] = TOWERS[i];
  const ids = corners.map(([dx, dz]) => node([x + dx, y, z + dz]));
  ids.forEach((id, i) => rail(id, ids[(i + 1) % ids.length]));
  return ids;
}
const ground = TOWERS.map((_, i) => frame(low, i));
const roof = new Map([1, 2, 3, 4, 7, 8].map((i) => [i, frame(high, i)]));
const climbs = TOWERS.map(([x, z], i) => {
  const corner = i === 0 ? 3 : 0; // the west deck crosses above the north side of the first frame
  const [dx, dz] = corners[corner];
  const end = ground[i][corner];
  const foot = towerFoot(i), reach = T.harvester.hang + T.harvester.center;
  const start = node([x + dx, foot + reach, z + dz]);
  const iced = foot === BASIN_FLOOR ? node([x + dx, BASIN_ICE + reach, z + dz]) : start;
  if (iced !== start) rail(start, iced);
  rail(iced, end);
  const top = roof.get(i);
  if (top) rail(end, top[0]);
  return { start, iced };
});
export const towerClimbs = climbs.map(({ start }) => start);
export const towerIceClimbs = climbs.map(({ iced }) => iced);

for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [6, 7], [7, 8], [8, 9], [10, 11]]) {
  rail(ground[a][1], ground[b][0]);
  const A = roof.get(a), B = roof.get(b);
  if (A && B) rail(A[1], B[0]);
}
for (const [a, b] of [[1, 6], [2, 7], [3, 8], [4, 9], [7, 10], [8, 11]]) {
  rail(ground[a][2], ground[b][1]);
  const A = roof.get(a), B = roof.get(b);
  if (A && B) rail(A[2], B[1]);
}

const [left, right] = [node([66.6, low, -100]), node([138, low, -105])];
rail(ground[6][3], left);
rail(ground[9][2], right);
rail(ground[2][0], node([95, low, -135]));
rail(ground[3][0], node([107, low, -135]));
rail(ground[10][3], node([97.5, low, -89.4]));
rail(ground[11][2], node([103.6, low, -89.4]));

/** Its entrance: it hangs at the far end of the front row, then swings along it toward the way in, low enough to see whole. */
export const towerPatrol = [ground[8][0], ground[6][1], roof.get(7)![0], roof.get(4)![0], roof.get(3)![0], roof.get(2)![0], roof.get(7)![1], roof.get(8)![0]];
/** The return's two Harvesters hang on the far side of a tower, then work their way into the open. */
export const returnPatrols = [
  [roof.get(4)![0], roof.get(8)![1], roof.get(3)![0]],
  [roof.get(1)![1], roof.get(7)![0], roof.get(2)![0]],
];
export const towerGrips = gripCourse(grips, links);

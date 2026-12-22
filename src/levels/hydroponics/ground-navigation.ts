import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import type { V3 } from '../../game/level';
import { Q_FOOTING, Q_WORLD } from '../../game/physics';

const DOWN = new Vector3(0, -1, 0);

/** The tallest lip a route may cross. Anything higher is the side of a ramp, or a floor on its far side. */
const FOOTING = 0.16;

/** Can a ground robot walk straight from a to b? Every leg of a route has to pass both ways (`tests/robot-routes.test.ts`). */
export function clearFooting(physics: Game['physics'], a: Vector3, b: Vector3, halfWidth = 0.44) {
  const h = Math.hypot(a.x - b.x, a.z - b.z);
  if (Math.abs(a.y - b.y) > h * 0.45 + 0.33) return false;
  const A = a.clone().addScaledVector(DOWN, -0.55), B = b.clone().addScaledVector(DOWN, -0.55);
  const side = new Vector3(B.z - A.z, 0, A.x - B.x).normalize().multiplyScalar(halfWidth);
  for (const offset of [-1, 0, 1]) {
    if (!physics.los(A.clone().addScaledVector(side, offset), B.clone().addScaledVector(side, offset), Q_FOOTING)) return false;
  }
  const back = new Vector3(A.x - B.x, 0, A.z - B.z).normalize().multiplyScalar(0.05);
  const steps = Math.ceil(h / 0.8);
  for (let i = 1; i <= steps; i++) {
    const sample = A.clone().lerp(B, i / steps);
    const foot = physics.ray(sample, DOWN, 1.45, Q_WORLD);
    if (!foot || Math.abs(foot.dist - 0.55) > FOOTING) return false;
    // Exactly on the crease where a ramp meets its floor, a ray can report the ramp's end face, and whether it does
    // changes from one load to the next. Ask again just beside it.
    if (foot.normal.y < 0.6 && !((physics.ray(sample.add(back), DOWN, 1.45, Q_WORLD)?.normal.y ?? 0) >= 0.6)) return false;
  }
  return true;
}

/** How far off a leg a robot can be and still count as walking it, and how far ahead along it the robot aims. */
const LANE = 0.9, AHEAD = 1.6;
/** How many of the nearest nodes in plain view count as ways on to the routes. */
const VIEWS = 12;

interface Leg { a: number; b: number }
/** A way on to the routes from `p`: straight to a node, or on to a leg at `at` and along it. */
interface Link { node: number; cost: number; at?: Vector3 }

const flat = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.z - b.z);

/** Walks an actor along the authored routes to its target. Every leg must pass `clearFooting`.
 *  A robot follows the line of the leg it is on, not just the node at its end. Between two nodes it can often see only
 *  the one behind it (a rail, a ramp's lip), and a robot that steers by what it sees turns back there for ever. */
export function groundNavigation(physics: Game['physics'], paths: V3[][]) {
  const nodes: Vector3[] = [], legs: Leg[] = [], ids = new Map<string, number>();
  const node = (p: V3) => {
    const key = p.join(',');
    const known = ids.get(key);
    if (known !== undefined) return known;
    ids.set(key, nodes.length);
    return nodes.push(new Vector3(...p)) - 1;
  };
  for (const path of paths) {
    const indices = path.map(node);
    for (let i = 1; i < indices.length; i++) legs.push({ a: indices[i - 1], b: indices[i] });
  }

  const straight = (a: Vector3, b: Vector3, halfWidth?: number) => clearFooting(physics, a, b, halfWidth);

  /** The nearest point of a leg, measured on the floor plan. */
  function nearest(p: Vector3, a: Vector3, b: Vector3) {
    const x = b.x - a.x, z = b.z - a.z;
    const t = Math.min(1, Math.max(0, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)));
    return a.clone().lerp(b, t);
  }

  const lanes = (p: Vector3, points: Vector3[], edges: Leg[]) =>
    edges.map((leg) => ({ leg, at: nearest(p, points[leg.a], points[leg.b]) }));

  /** Nearest first. Another floor counts as further off than it is. */
  function closest(p: Vector3, beside: ReturnType<typeof lanes>) {
    const far = ({ at }: typeof beside[number]) => flat(p, at) + 4 * Math.abs(p.y - at.y);
    return beside.filter(({ at }) => p.distanceTo(at) < 25).sort((a, b) => far(a) - far(b));
  }

  function links(p: Vector3, points: Vector3[], edges: Leg[]): Link[] {
    const found: Link[] = [], beside = lanes(p, points, edges);
    const join = ({ leg, at }: typeof beside[number]) => {
      const cost = p.distanceTo(at);
      for (const node of [leg.a, leg.b]) found.push({ node, cost: cost + at.distanceTo(points[node]), at });
    };
    for (const lane of beside) {
      if (flat(p, lane.at) < LANE && Math.abs(p.y - lane.at.y) < 0.6 && (flat(p, lane.at) < 0.1 || straight(p, lane.at, 0.02))) join(lane);
    }
    const nearby = nodes.map((n, node) => ({ node, cost: n.distanceTo(p) })).filter(({ cost }) => cost < 25).sort((a, b) => a.cost - b.cost);
    let views = 0;
    for (const link of nearby) {
      if (!straight(p, nodes[link.node])) continue;
      found.push(link);
      if (++views === VIEWS) break;
    }
    if (!found.length) {
      // Pressed against a wall or a rail, nothing has its usual clearance. One clear line to a route is enough to come off it.
      const way = closest(p, beside).find(({ at }) => straight(p, at, 0.02));
      if (way) join(way);
    }
    return found;
  }

  /** Where to head next on the way from `from` to `target`, or null if no route leads there. With `near`, a target off
   *  the routes (a player up on a crate) draws the robot to the nearest point on them. */
  return (from: Vector3, target: Vector3, near = false): Vector3 | null => {
    // A jump is no reason to lose the trail: chase the floor below it.
    const floor = physics.ray(target.clone().setY(target.y + 0.5), DOWN, 5, Q_WORLD);
    const to = floor ? floor.point : target;
    if (straight(from, to)) return target;
    // The target joins the routes for this query, by legs of its own.
    const points = nodes.slice(), edges = legs.slice();
    const goal = points.push(to) - 1;
    const ways = links(to, nodes, legs);
    if (!ways.length && near) {
      const [nearestLeg] = closest(to, lanes(to, nodes, legs));
      if (nearestLeg) for (const node of [nearestLeg.leg.a, nearestLeg.leg.b]) ways.push({ node, cost: 0, at: nearestLeg.at });
    }
    if (!ways.length) return null;
    for (const { node, at } of ways) {
      const via = at ? points.push(at) - 1 : node;
      if (at) edges.push({ a: node, b: via });
      edges.push({ a: via, b: goal });
    }
    const remaining = points.map(() => Infinity), open = new Set([goal]);
    const around: { node: number; d: number }[][] = points.map(() => []);
    for (const { a, b } of edges) {
      const d = points[a].distanceTo(points[b]);
      around[a].push({ node: b, d });
      around[b].push({ node: a, d });
    }
    remaining[goal] = 0;
    while (open.size) {
      let i = -1;
      for (const n of open) if (i < 0 || remaining[n] < remaining[i]) i = n;
      open.delete(i);
      for (const { node, d } of around[i]) if (remaining[i] + d < remaining[node]) {
        remaining[node] = remaining[i] + d;
        open.add(node);
      }
    }
    let best: Link | undefined, least = Infinity;
    for (const link of links(from, points, edges)) {
      // At a node, the way to it and the way past it cost the same. Take the one that keeps the robot moving.
      const cost = link.cost + remaining[link.node] - Math.min(1, from.distanceTo(points[link.node])) * 0.05;
      if (cost < least) [best, least] = [link, cost];
    }
    // Knocked on to a ledge or into a gap that no line leaves: push for the routes and let the body slide clear.
    if (!best) return closest(from, lanes(from, nodes, legs))[0]?.at ?? null;
    const end = points[best.node];
    if (!best.at || straight(from, end)) return end;
    const left = best.at.distanceTo(end);
    const ahead = best.at.clone().lerp(end, Math.min(1, AHEAD / (left || 1)));
    return flat(from, best.at) < 0.25 || straight(from, ahead, 0.3) ? ahead : best.at;
  };
}

import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import type { V3 } from '../../game/level';
import { Q_WORLD } from '../../game/physics';

const DOWN = new Vector3(0, -1, 0);

/** Can a ground robot walk straight from a to b? Both legs of a route's every segment should pass, or it stalls between them. */
export function clearFooting(physics: Game['physics'], a: Vector3, b: Vector3, footingTolerance?: number, halfWidth = 0.44) {
  const h = Math.hypot(a.x - b.x, a.z - b.z);
  if (Math.abs(a.y - b.y) > h * 0.45 + 0.33) return false;
  const A = a.clone().addScaledVector(DOWN, -0.55), B = b.clone().addScaledVector(DOWN, -0.55);
  const side = new Vector3(B.z - A.z, 0, A.x - B.x).normalize().multiplyScalar(halfWidth);
  for (const offset of [-1, 0, 1]) {
    if (!physics.los(A.clone().addScaledVector(side, offset), B.clone().addScaledVector(side, offset))) return false;
  }
  const steps = Math.ceil(h / (footingTolerance === undefined ? 2.4 : 0.8));
  for (let i = 1; i <= steps; i++) {
    const sample = A.clone().lerp(B, i / steps);
    const foot = physics.ray(sample, DOWN, 1.45, Q_WORLD);
    if (!foot) return false;
    // A close floor directly below the route can be on the other side of a ramp or an ice ledge.
    if (footingTolerance !== undefined && (Math.abs(foot.dist - 0.55) > footingTolerance || foot.normal.y < 0.6)) return false;
  }
  return true;
}

/** Finds supported lines between the actor, the authored routes and its target. `reach` is how many of the nearest
 *  nodes it weighs up: too few, and an actor between two close nodes can lose sight of a far one and turn back for ever.
 *  `unpin` lets an actor pressed against a wall head for a node it can reach without its usual clearance. */
export function groundNavigation(physics: Game['physics'], paths: V3[][], footingTolerance?: number, reach = 6, unpin = false) {
  const nodes: Vector3[] = [], edges: Map<number, number>[] = [], ids = new Map<string, number>();
  const node = (p: V3) => {
    const key = p.join(',');
    let i = ids.get(key);
    if (i === undefined) {
      i = nodes.length;
      ids.set(key, i);
      nodes.push(new Vector3(...p));
      edges.push(new Map());
    }
    return i;
  };
  for (const path of paths) {
    const indices = path.map(node);
    for (let i = 1; i < indices.length; i++) {
      const a = indices[i - 1], b = indices[i], d = nodes[a].distanceTo(nodes[b]);
      edges[a].set(b, d);
      edges[b].set(a, d);
    }
  }

  const straight = (a: Vector3, b: Vector3) => clearFooting(physics, a, b, footingTolerance);

  function candidates(p: Vector3) {
    const nearby = nodes.map((n, i) => ({ i, d: n.distanceTo(p) })).filter(({ d }) => d < 25)
      .sort((a, b) => a.d - b.d);
    const reachable: typeof nearby = [];
    for (const candidate of nearby) {
      if (straight(p, nodes[candidate.i])) reachable.push(candidate);
      if (reachable.length === reach) break;
    }
    if (unpin && !reachable.length) {
      // Pressed against a wall or a rail, a robot has no clear corridor. One clear line is enough to come off it.
      const way = nearby.find(({ i }) => clearFooting(physics, p, nodes[i], footingTolerance, 0.02));
      if (way) reachable.push(way);
    }
    return reachable;
  }

  return (from: Vector3, to: Vector3): Vector3 | null => {
    if (straight(from, to)) return to;
    const start = candidates(from), goal = candidates(to);
    if (!start.length || !goal.length) return null;
    const score = nodes.map(() => Infinity), first = nodes.map(() => -1);
    const open = new Set<number>();
    for (const { i, d } of start) {
      score[i] = d;
      first[i] = i;
      open.add(i);
    }
    while (open.size) {
      let i = -1;
      for (const n of open) if (i < 0 || score[n] < score[i]) i = n;
      open.delete(i);
      for (const [next, d] of edges[i]) {
        if (score[i] + d >= score[next]) continue;
        score[next] = score[i] + d;
        first[next] = first[i] === i && from.distanceTo(nodes[i]) < 0.85 ? next : first[i];
        open.add(next);
      }
    }
    const ranked = goal.filter(({ i }) => first[i] >= 0).sort((a, b) => score[a.i] + a.d - score[b.i] - b.d);
    if (!ranked.length) return null;
    const next = first[ranked[0].i];
    return from.distanceTo(nodes[next]) < 0.65 ? to : nodes[next];
  };
}

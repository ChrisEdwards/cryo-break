import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import type { V3 } from '../../game/level';
import { Q_WORLD } from '../../game/physics';
import {
  BASIN_FLOOR, BASIN_ICE, CHANNEL_FLOOR, CHANNEL_RAMP, DECK, EAST_RAMP, EAST_STAIR,
  HALL_FLOOR, SECRET, TENDING_DECK, WEST_RAMP, WEST_STAIR,
} from './tower-layout';

const DOWN = new Vector3(0, -1, 0);
const v = (x: number, z: number, y = HALL_FLOOR): V3 => [x, y, z];
const deck = DECK.map(([x, z]) => v(x, z, TENDING_DECK));
const bridge: V3 = v(100, -135, TENDING_DECK);
const westGrate = v(88.75, -118.15), eastGrate = v(119, -122.4);
const south = v(105, -92), north = v(99, -126.1), west = v(82, -116.2), east = v(120, -116.1);
const channel = (x: number): V3 => v(x, -121, CHANNEL_FLOOR);
const f1 = v(65.5, -121), f2 = v(141.1, -121);

export function towerNavigation(g: Game, iced: boolean) {
  const pitY = iced ? BASIN_ICE : BASIN_FLOOR;
  const foot = ([a, b]: [V3, V3]): V3 => {
    const t = (pitY - a[1]) / (b[1] - a[1]);
    return [a[0] + (b[0] - a[0]) * t, pitY, a[2] + (b[2] - a[2]) * t];
  };
  const pitWest = v(91.5, -105, pitY), pitEast = v(108.5, -106, pitY);
  const westToe = iced ? [v(91.6, -104.1, pitY)] : [v(88.75, -96.65, pitY), v(91.65, -96.9, pitY)];
  const eastToe = iced ? [v(108.8, -110.05, pitY)] : [v(111.25, -117.5, pitY), v(108.8, -116.6, pitY)];
  const pitNorth = v(100, -114.5, pitY), pitSouth = v(100, -98, pitY);
  const topWest = WEST_STAIR[1], topEast = EAST_STAIR[1];
  const paths: V3[][] = [
    [v(68.2, -99.4), v(81, -104), west, westGrate, v(88.75, -124.6), v(90.6, -130.9), v(119.9, -131.1), eastGrate, east],
    [west, v(81, -104), v(83, -94), south, v(116, -92), v(119, -103.5), east],
    [v(90.6, -130.9), north],
    [west, WEST_STAIR[0], topWest, deck[2]],
    [east, EAST_STAIR[0], topEast, deck[7]],
    [deck[0], deck[1], deck[2], deck[3], deck[4], bridge, deck[5], deck[6], deck[7], deck[8]],
    [bridge, v(100, -118, TENDING_DECK), v(100, -106, TENDING_DECK), v(100, -86, TENDING_DECK)],
    [west, v(64, -115), f1, v(67, -121), channel(75), channel(85), channel(100), channel(116), channel(129), channel(132),
      v(140, -121), f2, v(140, -114), v(133, -108), east],
    [channel(129), SECRET],
    [westGrate, WEST_RAMP[1], foot(WEST_RAMP), ...westToe, pitWest],
    [south, v(111.25, -92), EAST_RAMP[1], foot(EAST_RAMP), ...eastToe, pitEast],
    [pitWest, v(99, -104.5, pitY), pitEast],
    [pitWest, v(97, -115, pitY), pitNorth, v(103, -115, pitY), pitEast],
    [pitWest, v(91, -97.5, pitY), pitSouth, v(109, -98, pitY), pitEast],
    [v(99, -104.5, pitY), foot(CHANNEL_RAMP), CHANNEL_RAMP[1], channel(100)],
  ];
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

  function straight(a: Vector3, b: Vector3) {
    const h = Math.hypot(a.x - b.x, a.z - b.z);
    if (Math.abs(a.y - b.y) > h * 0.45 + 0.33) return false;
    const A = a.clone().addScaledVector(DOWN, -0.55), B = b.clone().addScaledVector(DOWN, -0.55);
    const side = new Vector3(B.z - A.z, 0, A.x - B.x).normalize().multiplyScalar(0.44);
    for (const offset of [-1, 0, 1]) {
      if (!g.physics.los(A.clone().addScaledVector(side, offset), B.clone().addScaledVector(side, offset))) return false;
    }
    const steps = Math.ceil(h / 2.4);
    for (let i = 1; i <= steps; i++) {
      const sample = A.clone().lerp(B, i / steps);
      if (!g.physics.ray(sample, DOWN, 1.45, Q_WORLD)) return false;
    }
    return true;
  }

  function candidates(p: Vector3) {
    const nearby = nodes.map((n, i) => ({ i, d: n.distanceTo(p) })).filter(({ d }) => d < 25)
      .sort((a, b) => a.d - b.d);
    const reachable: typeof nearby = [];
    for (const candidate of nearby) {
      if (straight(p, nodes[candidate.i])) reachable.push(candidate);
      if (reachable.length === 6) break;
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

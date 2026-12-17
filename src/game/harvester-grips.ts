import type { V3 } from './level';

export interface GripCourse {
  grips: V3[];
  links: [number, number][];
  neighbors: number[][];
}

export function gripCourse(grips: V3[], links: [number, number][]): GripCourse {
  const neighbors = grips.map(() => [] as number[]);
  for (const [a, b] of links) {
    neighbors[a].push(b);
    neighbors[b].push(a);
  }
  return { grips, links, neighbors };
}

/** Edges between cleats are around the same length. Find the shortest usable chain without breaking contact. */
export function gripPath(course: GripCourse, start: number, goal: number, clear: (a: number, b: number) => boolean) {
  const seen = new Map<number, number>([[start, start]]);
  const queue = [start];
  for (const a of queue) {
    if (a === goal) {
      const path = [goal];
      while (path[path.length - 1] !== start) path.push(seen.get(path[path.length - 1])!);
      return path.reverse();
    }
    for (const b of course.neighbors[a]) {
      if (!seen.has(b) && clear(a, b)) {
        seen.set(b, a);
        queue.push(b);
      }
    }
  }
  return [];
}

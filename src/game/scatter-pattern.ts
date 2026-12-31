// Where the Scatter-Blaster's pellets go: one down the middle and the rest over a wide ellipse, an inner ring and an outer
// one, turned a little differently every shot. Spread evenly, so there is never a hole in the middle or a bare side.
import { T } from '../tuning';

const INNER = 3;
/** Offsets from the crosshair, across and up, as tangents of the angle. `random` gives 0..1. */
export function scatterPattern(random: () => number = Math.random): [number, number][] {
  const { pellets, across, up, jitter } = T.scatter, outer = pellets - 1 - INNER, turn = random() * Math.PI * 2;
  const loose = () => (random() * 2 - 1) * jitter;
  const ring = (n: number, r: number, from: number) => Array.from({ length: n }, (_, i): [number, number] => {
    const a = from + (i / n) * Math.PI * 2;
    return [Math.cos(a) * r * across + loose(), Math.sin(a) * r * up + loose()];
  });
  return [[loose() / 2, loose() / 2], ...ring(INNER, 0.48, turn), ...ring(outer, 0.92, turn + 0.5)];
}

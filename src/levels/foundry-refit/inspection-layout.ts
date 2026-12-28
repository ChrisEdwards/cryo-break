import { Quaternion, Vector3 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
export const inspectionScale = 1.116;
// Extend the four caster posts by 15 cm. The local origin follows the
// raised frame (and its clipboard), so the cable and hatch stay on the deck.
export const rise = 0.15 / inspectionScale;
export const station: V3 = [-64, -3 + rise * inspectionScale, -117],
  heading = -0.48;
export const terminal: V3 = [-60.1, -3, -115.95],
  screenYaw = -1.06;
export const wingRack: V3 = [-65.82, -3, -121.91];
export function clearance(b: LevelBuilder) {
  function block(base: V3, a: number, centre: V3, half: V3) {
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a);
    const scale = base === station ? inspectionScale : 1;
    b.physics.addStaticBox(
      new Vector3(...centre)
        .multiplyScalar(scale)
        .applyQuaternion(q)
        .add(new Vector3(...base)),
      new Vector3(...half).multiplyScalar(scale),
      q,
    );
  }
  block(station, heading, [0, 0.354 - rise / 2, 0], [1.187, 0.354 + rise / 2, 0.853]);
  block(station, heading, [0, 1.47, 0], [0.934, 0.814, 0.669]);
  block(station, heading, [0, 1.053, 0], [1.091, 0.232, 0.217]);
  block(station, heading, [-1.267, 1.68, 0], [0.36, 0.252, 0.252]);
  block(station, heading, [1.235, 1.68, 0], [0.33, 0.258, 0.258]);
  block(station, heading, [0.8, 0.439 - rise, 1.038], [0.505, 0.439, 0.205]);
  for (const [where, a] of [
    [terminal, screenYaw],
    [[-68.22, -3, -122.5], 0.13],
  ] as const)
    block([...where], a, [0, 0.59, 0], [0.757, 0.59, 0.382]);
  block(terminal, screenYaw, [-0.668, 1.697, 0], [0.624, 0.526, 0.165]);
  block(wingRack, -0.18, [0, 1.064, 0], [1.344, 1.064, 0.449]);
}

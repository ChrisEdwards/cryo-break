// Meltwater that never reached the gutters: two shallow sheets of clear ice on the pit floor. They hold the reflections of
// the racks and the crown.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { iceSheet, roundLoop, wobble, type FrostEdge, type Loop } from '../../render/ice-sheet';
import { lakeIce } from '../../render/materials/lake-ice';
import { refracts } from '../../render/scene-snapshot';
import { COIL_PIT, RACKS, SUMP } from './coil-layout';
import { icicle } from '../kit/ice';
import { hash, Part } from '../kit/paint';

const ragged = (loop: Loop, seed: number): Loop => roundLoop(loop, 9).map(([x, z]) => [x + wobble(x * 0.8, z * 0.8, seed) * 0.42, z + wobble(z * 0.8, x * 0.8, seed + 3) * 0.42]);
const SOUTH = ragged([[56.8, -11.6], [61.6, -12.9], [70.6, -12.8], [72.2, -8.4], [72, -2], [68.6, 1.4], [61, 1.4], [55.4, -1.4], [53.6, -7]], 2);
const NORTH = ragged([[52.6, -26.6], [59.4, -29.4], [67.4, -28.8], [70.6, -25.2], [68.4, -21], [60, -20], [53.4, -21.4]], 5);
const [mx, mz] = [66.4, -8.7];
const ROUND_SUMP: Loop = ragged(SUMP.map(([x, z]) => { const l = Math.hypot(x - mx, z - mz); return [mx + (x - mx) * (1 + 0.75 / l), mz + (z - mz) * (1 + 0.75 / l)]; }), 7);

/** What has already come down: snapped icicles where the racks drip, each lying where it slid to. Under a boot's height. */
export function buildFallenIce(b: LevelBuilder) {
  const p = new Part();
  RACKS.forEach(({ plan, hanger: [hx, hz] }, r) => {
    if (!r) return; // the first rack hangs over the way in, and somebody keeps that swept
    for (let i = 0; i < 46; i++) {
      const k = Math.floor(hash(r, i, 1) * plan.length), a = plan[k]!, c = plan[(k + 1) % plan.length]!, t = hash(r, i, 2), out = 0.86 + 0.75 * hash(r, i, 3) ** 2;
      const x = hx + (a[0] + (c[0] - a[0]) * t - hx) * out, z = hz + (a[1] + (c[1] - a[1]) * t - hz) * out, length = 0.08 + 0.5 * hash(r, i, 4) ** 3, thick = 0.012 + length * 0.06;
      p.ice(icicle(length, thick, hash(r, i, 5), length > 0.25 ? 6 : 4, 4).translate(0, length / 2, 0).rotateX(Math.PI / 2).rotateY(hash(r, i, 6) * 6.28).translate(x, COIL_PIT + 0.02 + thick * 0.7, z), 0.9);
    }
  });
  p.place(b, [0, 0, 0]);
}

export function buildFloorIce(b: LevelBuilder) {
  const material = lakeIce({ absorb: { x: 1.5, y: 0.62, z: 0.5 }, deep: 0x16272c, pale: 0x8fb3b8, milk: 0.42, glow: 0.4 });
  for (const [outline, holes] of [[SOUTH, [ROUND_SUMP]], [NORTH, []]] as [Loop, Loop[]][]) {
    const frost: FrostEdge[] = [{ line: outline, reach: 1.5, amount: 0.85 }, ...holes.map((line) => ({ line, reach: 0.8, amount: 0.62 }))];
    const { top, under } = iceSheet({ outline, holes, y: COIL_PIT + 0.022, thickness: 0.02, frost, detail: 0.6,
      depthAt: (x, z) => 0.34 + 0.12 * wobble(x * 0.4, z * 0.4, 1), stressAt: (x, z) => Math.max(0, 0.3 * wobble(x * 0.35, z * 0.35, 9)) });
    under.dispose();
    const mesh = refracts(new THREE.Mesh(top, material));
    mesh.name = 'Pit ice'; mesh.receiveShadow = true;
    b.live(mesh, [60, COIL_PIT + 1, -8]);
  }
}

import { expect, it } from 'vitest';
import { Vector2 } from 'three';
import { channel, pipeCollar } from '../src/levels/foundry-refit/layout';
import { railX } from '../src/levels/foundry-refit/quench-vault';
import { returnX } from '../src/levels/foundry-refit/quench-plant';

it('clears the largest carrier on each segment of the bend beside the coolant return', () => {
  const riser = new Vector2(pipeCollar[0] + returnX, pipeCollar[2]);
  const rail = channel.map(r => new Vector2(railX(r), r.left[1]));
  for (let i = 1; i < rail.length; i++) {
    const a = rail[i - 1], d = rail[i].clone().sub(a);
    const t = Math.min(1, Math.max(0, riser.clone().sub(a).dot(d) / d.lengthSq()));
    // Circumscribe the tipped load by its rim and half-height, plus the flange.
    expect(riser.distanceTo(d.multiplyScalar(t).add(a))).toBeGreaterThan(Math.hypot(1.33, 0.644) + 0.655);
  }
});

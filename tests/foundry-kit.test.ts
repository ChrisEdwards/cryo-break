import { expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { foundryLeaves } from '../src/levels/kit/foundry-door';
import { hullFrame } from '../src/levels/kit/foundry';

it('keeps each Foundry shutter within the slide pocket and retracts it clear of the opening', () => {
  for (const [kind,w,h] of [['blue',5,5],['amber',5,7],['freight',8,12],['service',4,4]] as const) {
    for (const travel of [0,0.5,1]) {
      const leaves = foundryLeaves(w,h,kind,travel);
      expect(leaves).toHaveLength(kind === 'service' ? 1 : 2);
      for (const {part,x,y} of leaves) {
        const g = part.bake();
        g.computeBoundingBox();
        const bounds = g.boundingBox!.translate(new Vector3(x,y,0));
        expect(bounds.min.z).toBeGreaterThan(-0.121);
        expect(bounds.max.z).toBeLessThan(0.121);
        const opening = new Box3(new Vector3(-w/2,0,-1),new Vector3(w/2,h,1));
        const size = opening.intersect(bounds).getSize(new Vector3());
        expect(size.x*size.y).toBeCloseTo(w*h*(1-travel)/leaves.length);
      }
    }
  }
  expect(foundryLeaves(4,4,'open')).toHaveLength(0);
});

it('takes the pierced web into the vault without adding to its specified height', () => {
  const g = hullFrame(5,1.5,3).bake();
  g.computeBoundingBox();
  expect(g.boundingBox!.max.y).toBeCloseTo(5);
  expect(g.boundingBox!.max.z).toBeCloseTo(3);
});

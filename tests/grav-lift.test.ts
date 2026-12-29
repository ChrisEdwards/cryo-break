import { Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { LevelBuilder } from '../src/game/level';
import { Physics } from '../src/game/physics';
import { LEVELS } from '../src/levels';
import { foundryRefit } from '../src/levels/foundry-refit';
import { lone } from './lone-player';

describe('Grav-Lift destinations', () => {
  for (const level of [...LEVELS, foundryRefit])
    it(
      level.id,
      async () => {
        const physics = new Physics();
        await physics.init();
        const noop = () => {};
        vi.stubGlobal('document', {
          createElement: () => ({ getContext: () => ({ fillRect: noop, strokeRect: noop, fillText: noop, measureText: () => ({ width: 0 }) }) }),
        });
        try {
          const b = new LevelBuilder(physics);
          level.build(b);
          physics.step();
          const { body, player } = lone(physics);
          if (level === foundryRefit) expect(b.data.lifts).toHaveLength(3);
          let legacy = 0;
          for (const { from, to } of b.data.lifts) {
            body.place(new Vector3(...from));
            body.frame(0, []);
            const target = new Vector3(...to);
            player.launch(target);
            let frame = 0;
            do {
              body.frame(0, []);
              frame++;
            } while (!body.grounded && frame < 180);
            const error = player.pos.distanceTo(target);
            // Known failure in the campaign Foundry. The west pad hits its low roof at z = -26.
            if (level.id === 'foundry' && from[0] === -78.8 && to[1] === 16.3) {
              legacy++;
              expect(error, 'remove this exception if the old roof changes').toBeGreaterThan(1);
              continue;
            }
            expect.soft(error, level.id + ' ' + from + ' landed at ' + player.pos.toArray()).toBeLessThanOrEqual(1);
            for (let i = 0; i < 30; i++) body.frame(0, []);
            expect.soft(body.grounded && Math.abs(body.pos.y - target.y) < 0.5, 'ran off ' + to).toBe(true);
          }
          if (level.id === 'foundry') expect(legacy).toBe(1);
        } finally {
          vi.unstubAllGlobals();
          physics.world.free();
        }
      },
      60000,
    );
});

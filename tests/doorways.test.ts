import { Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { LevelBuilder, type V3 } from '../src/game/level';
import { Physics, Q_FOOTING } from '../src/game/physics';
import { EVERY_LEVEL } from '../src/dev/every-level';
import { T } from '../src/tuning';

interface Way { id: string; pos: V3; size: V3; axis: 'x' | 'z' }
/** The Foundry is due for a rework: a wall there covers the edge of this door. */
const KNOWN = ['dCE:'];
const down = new Vector3(0, -1, 0), REACH = 1.5, STEP = 0.05;

// Rooms are built one by one, each with its own floor. Chris fell out of the station between two of them, on the
// atrium's side doors, and a bench stood across one: neither shows in a picture, so ask the physics about every doorway.
for (const def of EVERY_LEVEL) describe(`Level ${def.number} (${def.id}): doorways`, () => {
  let physics: Physics, doors: Way[], broken: Way[];
  beforeAll(async () => {
    physics = new Physics(); await physics.init();
    const method = () => {};
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method, measureText: () => ({ width: 0 }) }) }) });
    const b = new LevelBuilder(physics); def.build(b); physics.step();
    vi.unstubAllGlobals();
    doors = [...b.data.doors, ...b.data.openings];
    broken = b.data.fracts.filter((f) => f.secret).map(({ id, min, max }) => {
      const size = max.map((v, i) => v - min[i]!) as V3;
      return { id, size, pos: max.map((v, i) => (v + min[i]!) / 2) as V3, axis: size[0] > size[2] ? 'x' : 'z' };
    });
  });
  /** What is underfoot, against the sill, wherever a body's middle can go: through the doorway and 1.5 m out of either side. */
  const probe = ({ pos, size, axis }: Way, from: number, visit: (rise: number, at: string) => void) => {
    const x = axis === 'x', half = (x ? size[0] : size[2]) / 2 - T.player.radius - 0.05, sill = pos[1] - size[1] / 2;
    for (let n = -REACH; n <= REACH; n += STEP) for (let k = -3; k <= 3; k++) {
      const u = (k / 3) * half, hit = physics.ray(new Vector3(pos[0] + (x ? u : n), sill + from, pos[2] + (x ? n : u)), down, 6, Q_FOOTING);
      visit(hit ? hit.point.y - sill : -Infinity, `${n.toFixed(2)} through, ${u.toFixed(2)} along`);
    }
  };
  const worst = (ways: Way[], from: number, wrong: (rise: number) => boolean) => ways.flatMap((way) => {
    const at: string[] = []; probe(way, from, (rise, where) => { if (wrong(rise)) at.push(`${rise.toFixed(2)} m at ${where}`); });
    return at.length ? [`${way.id}: ${at.length} spots, first ${at[0]}`] : [];
  });

  it('there is a floor all the way through every one', () => expect(worst(doors, 0.6, (rise) => rise < -0.35)).toEqual([]));
  it('nothing stands in the way of one', () => expect(worst(doors, 1.8, (rise) => rise > 0.3).filter((w) => def.id !== 'foundry' || !KNOWN.some((k) => w.startsWith(k)))).toEqual([]));
  it('the ways you break open have something under them too', () => expect(worst(broken, 0.6, (rise) => rise < -3)).toEqual([]));
});

import { Vector3 } from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { T } from '../../tuning';
import { ARCHIVE_FLOOR, NEST_PICKUPS } from './archive-layout';
import { JACKET_OPEN } from './coil-layout';
import { alongPath, DRAIN_LINE, JACKET_LANE } from './jacket-layout';
import { ringValves } from './ring-valves';

/** Seed Archive charges, for players who already carry the Volt-Lance. Level 2 never hands one out. */
const CHARGES = [[43.2, ARCHIVE_FLOOR + 0.3, -67.9], NEST_PICKUPS[1]];

export function jacketBeats(g: Game) {
  g.emit(JACKET_OPEN);
  const { surgeSpacing, surgeSpeed, surgeRun, surgeRest, surgeBehind } = T.jacketLane;
  // Ordered the way the water runs: out of the Coil Vault, toward the Tower Hall.
  const line = alongPath(DRAIN_LINE, surgeSpacing).map((p) => new Vector3(...p));
  let running = false, next = 0, last = -1, nextAt = 0;

  /** A slug of water overtakes the player and runs on ahead, always toward the hall. */
  function surge() {
    if (g.time.now < nextAt) return;
    if (next > last) {
      let nearest = 0;
      for (const [i, p] of line.entries()) if (p.distanceToSquared(g.player.pos) < line[nearest].distanceToSquared(g.player.pos)) nearest = i;
      next = Math.max(0, nearest - surgeBehind);
      last = Math.min(line.length - 1, next + surgeRun);
    }
    audio.play('drip', { pos: line[next], pitch: 0.62 + 0.05 * (next % 3), volume: 1.2 });
    nextAt = g.time.now + (next === last ? surgeRest : surgeSpacing / surgeSpeed);
    next++;
  }

  return {
    start() {
      const lance = g.weapons.owned.has('lance');
      for (const [x, y, z] of CHARGES) g.addPickup(lance ? 'lance' : 'cells', new Vector3(x, y, z), lance ? 0 : 20, false);
    },
    update() {
      if (!running) {
        if (!ringValves(g.flags).bothTurned) return;
        running = true;
        for (const { x, y, z } of line.filter((_, i) => i % 2 === 0)) g.level.sounds.push({ kind: 'trickle', pos: [x, y, z] });
      }
      if (g.zone?.id === JACKET_LANE && !g.player.dead) surge();
    },
    objective() {
      const { drainOpen, bothTurned } = ringValves(g.flags);
      if (bothTurned) return 'Follow the drain line back to the Tower Hall.';
      return drainOpen ? 'Take the Tower Hall to the supply valve in the Pump Hall.' : 'Follow the lane to the drain valve in the Coil Vault.';
    },
  };
}

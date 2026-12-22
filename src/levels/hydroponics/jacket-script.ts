import { MathUtils, Vector3 } from 'three';
import { audio } from '../../audio';
import type { EmitterDef } from '../../audio/emitters';
import type { Game } from '../../game/game';
import { T } from '../../tuning';
import { ARCHIVE_FLOOR, NEST_PICKUPS } from './archive-layout';
import { JACKET_OPEN } from './coil-layout';
import { alongPath, DRAIN_LINE, JACKET_LANE } from './jacket-layout';
import { showDrain } from './jacket-pipe';
import { drainLine, ringValves } from './ring-valves';

/** Seed Archive charges, for players who already carry the Volt-Lance. Level 2 never hands one out. */
const CHARGES = [[43.2, ARCHIVE_FLOOR + 0.3, -67.9], NEST_PICKUPS[1]];

/** The drain line beside the lane, heard through its steel. What it carries depends on the two valves. */
function pipeVoice(g: Game) {
  const K = T.drainLine;
  // Both run the way the water does: out of the Coil Vault, toward the Tower Hall.
  const flow = alongPath(DRAIN_LINE, K.spacing).map((pos) => ({ kind: 'pipe_run', pos, water: { rush: 0, air: 0 } }) satisfies EmitterDef);
  const line = alongPath(DRAIN_LINE, K.slugSpacing).map((p) => new Vector3(...p));
  const nearest = () => {
    let best = 0;
    for (const [i, p] of line.entries()) if (p.distanceToSquared(g.player.pos) < line[best].distanceToSquared(g.player.pos)) best = i;
    return best;
  };
  let sounding = false, rush = 0, loose = 0;
  let next = 0, last = -1, nextAt = 0, head = -Infinity;
  let drips = 0, dripAt = 0;

  /** A slug of water overtakes the player and gurgles on ahead, always toward the hall. */
  function slug() {
    if (g.time.now < nextAt) return;
    if (next > last) {
      next = Math.max(0, nearest() - K.slugBehind);
      last = Math.min(line.length - 1, next + K.slugRun);
      head = next * K.slugSpacing;
    }
    audio.play('pipe_gurgle', { pos: line[next], pitch: 0.94 + 0.07 * (next % 3), volume: next % 2 ? 0.85 : 1 });
    nextAt = g.time.now + (next === last ? K.slugRest : K.slugSpacing / K.slugSpeed);
    next++;
  }

  /** What was left in the pipe, for the first walk past it once the main is empty. */
  function drip() {
    if (drips >= K.drips || g.time.now < dripAt) return;
    if (drips > 0 || dripAt > 0) {
      audio.play('pipe_drip', { pos: line[Math.min(line.length - 1, nearest() + drips % 2)], pitch: 1 - 0.06 * (drips % 3), volume: 1 - 0.08 * drips });
      drips++;
    }
    dripAt = g.time.now + MathUtils.lerp(K.dripGap[0], K.dripGap[1], drips / K.drips);
  }

  return (dt: number) => {
    const state = drainLine(g.flags), running = state === 'fed' || state === 'draining';
    rush = MathUtils.damp(rush, state === 'fed' ? K.fedRush : state === 'draining' ? K.gravityRush : 0, K.ease, dt);
    loose = MathUtils.damp(loose, state === 'fed' || state === 'dry' ? 0 : 1, K.ease, dt);
    if (!running && rush < 0.004) rush = 0;
    if (sounding !== rush > 0) {
      sounding = !sounding;
      if (sounding) g.level.sounds.push(...flow);
      else for (const sound of flow) g.level.sounds.splice(g.level.sounds.indexOf(sound), 1);
    }
    head += K.slugSpeed * dt;
    // The glass length stands halfway along: the slug you hear is the slug you see.
    showDrain(dt, state, state === 'draining' ? Math.exp(-(((K.glassAt - head) / 4) ** 2)) : 0);
    if (sounding) {
      for (const [i, { water }] of flow.entries()) {
        const along = i * K.spacing, t = g.time.now - along / K.slugSpeed;
        // Two swells that never line up, travelling with the water, and the slug itself on top.
        const sag = 0.5 + 0.28 * Math.sin(t * 1.9) + 0.22 * Math.sin(t * 3.1 + 1.3);
        const slugNear = Math.exp(-(((along - head) / K.spacing) ** 2));
        water.rush = rush * (1 + loose * (K.slugSwell * slugNear - K.gravitySway * sag));
        water.air = K.gravityAir * loose;
      }
    }
    if (g.zone?.id !== JACKET_LANE || g.player.dead) return;
    if (state === 'draining') slug();
    else if (state === 'empty' && !sounding) drip();
  };
}

export function jacketBeats(g: Game) {
  g.emit(JACKET_OPEN);
  const updatePipe = pipeVoice(g);
  return {
    start() {
      const lance = g.weapons.owned.has('lance');
      for (const [x, y, z] of CHARGES) g.addPickup(lance ? 'lance' : 'cells', new Vector3(x, y, z), lance ? 0 : 20, false);
    },
    update(dt: number) { updatePipe(dt); },
    objective() {
      const { drainOpen, bothTurned } = ringValves(g.flags);
      if (bothTurned) return 'Follow the drain line back to the Tower Hall.';
      return drainOpen ? 'Take the Tower Hall to the supply valve in the Pump Hall.' : 'Follow the lane to the drain valve in the Coil Vault.';
    },
  };
}

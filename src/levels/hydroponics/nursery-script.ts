import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import { fixturePlate } from './fixtures';
import { heatReadoutBeat } from './heat-readout';
import { BYPASS, NURSERY_X, NURSERY_Z } from './layout';
import { NURSERY, NURSERY_CLEAR, NURSERY_COOLANT, NURSERY_CRAWLERS, NURSERY_RELEASE, nurseryPoint } from './nursery';

const INK = '#e6f1dd', TEAL = '#86ded1', AMBER = '#efb879';
const WEST = -Math.PI / 2;

export function nurseryBeats(g: Game) {
  const readout = heatReadoutBeat(g);
  const sockets = NURSERY_COOLANT.map((p) => new Vector3(...p));
  const coolant = g.canisters.filter((c) => sockets.some((p) => p.equals(c.mesh.position)));
  const robots = NURSERY_CRAWLERS.map((p) => {
    const e = g.spawnEnemy('crawler', new Vector3(...p), false, undefined, false);
    e.yaw = Math.PI / 2;
    e.stowed = true; // visible in its maintenance berth. It can already be hit and frozen.
    return e;
  });
  const plate = (pos: [number, number, number], yaw: number, w: number, h: number, lines: [string, number, string][]) =>
    fixturePlate(g, pos, yaw, w, h, lines, '#508477');

  plate(nurseryPoint(2.87, 3.34, 0), WEST, 2.93, 0.50, [
    ['PROPAGATION  /  D3', 77, INK], ['GERMINATION · TRANSFER DECK', 41, TEAL],
  ]);
  plate(nurseryPoint(11.76, 2.62, -3.40), 0, 1.47, 0.32, [
    ['GERMINATION  A–12', 65, INK], ['GROW LIGHTS ISOLATED', 45, AMBER],
  ]);
  plate(nurseryPoint(18.59, 3.62, 2.98), WEST, 2.94, 0.56, [
    ['TOWER BAYS', 93, INK], ['AEROPONICS  /  FREIGHT', 46, TEAL],
  ]);

  let cycle = -1, prompted = false, taught = false, reachedTransfer = false;
  const validLesson = () => !g.player.dead && g.zone?.id === NURSERY
    && robots.some((e) => !e.dead && e.frozen <= 0) && coolant.some((c) => !c.dead && c.vent < 0);
  return {
    update(dt: number) {
      const p = g.player.pos, depth = p.x - NURSERY_X;
      if (cycle < 0 && g.flags.has(BYPASS) && depth > -3.75 && Math.abs(p.z - NURSERY_Z) < 1.8) {
        cycle = 0;
        if (!g.flags.has('heat_readout')) {
          readout.settle();
          g.say('spark', 'I just put a readout on your HUD. See it?', {
            priority: 'story', maxWait: 12,
            valid: () => !g.player.dead && g.player.pos.x > NURSERY_X - 5 && g.player.pos.x < NURSERY_X + 7,
          });
        }
      }
      if (cycle >= 0 && !g.flags.has(NURSERY_RELEASE)) {
        cycle += dt;
        if (cycle >= 0.85) g.emit(NURSERY_RELEASE);
      }
      if (g.zone?.id !== NURSERY || g.player.dead) return;
      if (!prompted && depth > 0.65 && validLesson()) {
        prompted = true;
        g.say('spark', 'Break the blue coolant canister. Freeze the crawler.', { maxWait: 14, valid: validLesson });
      }

      // Let players line up the first canister from the trolley ramp or reach it with a short wrench approach.
      // The second robot guards the distribution ramp and commits when you advance or clear the first berth.
      for (const [i, e] of robots.entries()) {
        if (e.dead || !e.stowed) continue;
        const approached = depth > (i === 0 || robots[0]!.dead ? 8.2 : 11.65);
        if (approached || e.frozen > 0 || e.hp < e.maxHp) {
          e.stowed = false;
          e.alert();
        }
      }
      if (!taught && robots.some((e) => e.dead)) {
        taught = true;
        g.say('spark', "Freeze them. Don't burn them.", { maxWait: 7, valid: () => !g.player.dead && g.zone?.id === NURSERY });
      }
      if (robots.every((e) => e.dead)) {
        g.emit(NURSERY_CLEAR);
        if (!reachedTransfer && depth >= 17.9 && Math.abs(p.z - (NURSERY_Z + 2.98)) < 1.5) {
          reachedTransfer = true;
          g.hud.toast('TOWER BAY TRANSFER REACHED', 2.2);
          // held back from the pickup, so the joke isn't on top of the elevator's grief (docs/level-2/script.md)
          if (g.weapons.owned.has('scatter')) g.say('spark', 'Fair warning — it runs hot. Big bang, big heat.', { maxWait: 12 });
        }
      }
    },
    onRespawn() {
      // Whoever died in here needs the lesson most.
      if (validLesson()) prompted = false;
      // The world keeps the fight's results. Surviving crawlers return to their berths so they cannot camp the landing.
      for (const e of robots) {
        if (e.dead) continue;
        e.warp(e.home);
        e.yaw = Math.PI / 2;
        e.alerted = false;
        e.stowed = e.frozen <= 0;
      }
    },
    objective() {
      if (reachedTransfer) return 'Tower bay transfer reached.';
      if (g.flags.has(NURSERY_CLEAR)) return 'Follow the raised freight lane to the tower bay shutter.';
      if (robots.some((e) => !e.dead && e.frozen > 0)) return 'Shatter the frozen crawler with a hard hit.';
      if (validLesson()) return 'Rupture a coolant canister near a crawler, then shatter it.';
      return 'Clear the propagation nursery.';
    },
  };
}

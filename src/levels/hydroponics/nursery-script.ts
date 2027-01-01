import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import { insidePoly } from '../../game/level';
import { T } from '../../tuning';
import { fixturePlate } from './fixtures';
import { BYPASS, NURSERY_X, NURSERY_Z } from './layout';
import type { Crawler } from '../../game/crawler';
import type { Pollinators } from '../../game/pollinators';
import { groundNavigation } from './ground-navigation';
import { NURSERY, NURSERY_CLEAR, NURSERY_RELEASE } from './nursery';
import { LANE, NURSERY_COOLANT, NURSERY_CRAWLERS, NURSERY_FLOOR, NURSERY_PLAN, NURSERY_ROOST, NURSERY_ROUTES, nurseryPoint, onPlan } from './nursery-layout';

const INK = '#e6f1dd', TEAL = '#86ded1', AMBER = '#efb879';
const WEST = -Math.PI / 2;

export function nurseryBeats(g: Game) {
  const sockets = NURSERY_COOLANT.map((p) => new Vector3(...p));
  const coolant = g.canisters.filter((c) => sockets.some((p) => p.equals(c.mesh.position)));
  const navigate = groundNavigation(g.physics, NURSERY_ROUTES);
  const robots = NURSERY_CRAWLERS.map((p) => {
    const e = g.spawnEnemy('crawler', new Vector3(...p), false, undefined, false) as Crawler;
    let query = -1, way: Vector3 | null = null;
    e.chasePoint = (from) => {
      if (g.time.now >= query) {
        way = navigate(from, g.player.pos, true);
        query = g.time.now + T.nursery.navRefresh;
      }
      return way;
    };
    e.yaw = Math.PI / 2;
    e.stowed = true; // visible in its maintenance berth. It can already be hit and frozen.
    return e;
  });
  // Asleep on the seedlings the whole time you are in here. They wake when the last crawler goes down.
  const roost = NURSERY_ROOST.map((p) => new Vector3(...p));
  const swarm = g.spawnEnemy('pollinator', roost[4], false, undefined, false) as Pollinators;
  swarm.roost(roost);
  const room = onPlan(NURSERY_PLAN), middle = roost.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(roost.length).setY(roost[0]!.y + 1.2);
  const told = new Set<Crawler>();
  let wakeAt = Infinity, out = 0;
  /** Can the player make them out: near enough, inside the view, with nothing in the way? */
  const swarmInView = () => {
    if (swarm.dead || g.guide.busy) return false;
    const eye = g.player.eye(), edge = T.nursery.swarmEdge;
    return swarm.sightPoints().some((at) => {
      if (at.distanceTo(eye) > T.nursery.swarmSight) return false;
      const on = at.clone().project(g.camera);
      return on.z < 1 && Math.abs(on.x) < edge && Math.abs(on.y) < edge && g.physics.los(eye, at.setY(at.y + 0.12));
    });
  };
  const answered = { cold: false, hot: false };
  const hostile = () => [...robots, swarm].filter((e) => !e.dead);

  const plate = (pos: [number, number, number], yaw: number, w: number, h: number, lines: [string, number, string][]) =>
    fixturePlate(g, pos, yaw, w, h, lines, '#508477');

  plate(nurseryPoint(2.87, 3.34, 0), WEST, 2.93, 0.50, [
    ['PROPAGATION  /  D3', 77, INK], ['GERMINATION · TRANSFER DECK', 41, TEAL],
  ]);
  plate(nurseryPoint(11.0, 2.62, -19.6), 0, 1.47, 0.32, [
    ['GERMINATION  A–12', 65, INK], ['GROW LIGHTS ISOLATED', 45, AMBER],
  ]);
  plate(nurseryPoint(18.59, 3.62, 2.98), WEST, 2.94, 0.56, [
    ['TOWER BAYS', 93, INK], ['AEROPONICS  /  FREIGHT', 46, TEAL],
  ]);

  plate(nurseryPoint(17.25, 3.4, -11.2), Math.PI, 2.5, 0.5, [
    ['TOWER BAYS', 93, INK], ['FREIGHT LANE', 46, TEAL],
  ]);

  let cycle = -1, prompted = false, named = false, naming = false, reachedTransfer = false;
  const validLesson = () => !g.player.dead && g.player.pos.x > NURSERY_X - 5 && !g.flags.has(NURSERY_CLEAR)
    && robots.some((e) => !e.dead && e.frozen <= 0) && coolant.some((c) => !c.dead && c.vent < 0);
  return {
    update(dt: number) {
      const p = g.player.pos, depth = p.x - NURSERY_X;
      if (cycle < 0 && g.flags.has(BYPASS) && depth > -3.75 && Math.abs(p.z - NURSERY_Z) < 1.8) {
        cycle = 0;
      }
      if (cycle >= 0 && !g.flags.has(NURSERY_RELEASE)) {
        cycle += dt;
        if (cycle >= 0.85) g.emit(NURSERY_RELEASE);
      }
      // As the shutter lifts, so it is said before the crawler at the foot of the ramp is in reach.
      if (!prompted && g.flags.has(NURSERY_RELEASE) && validLesson()) {
        prompted = true;
        g.say('spark', 'Shoot the blue canister. Freezing them keeps the heat down.', { maxWait: 14, valid: validLesson, finish: true });
      }
      if (g.zone?.id !== NURSERY || g.player.dead) return;

      // The first keeps to its berth while you line up its canister from the ramp. The pair waits for you to reach its bay.
      for (const [i, e] of robots.entries()) {
        if (e.dead || !e.stowed) continue;
        const reach = i === 0 ? T.nursery.wakeFirst : T.nursery.wakePair, passed = p.z < NURSERY_Z - 15;
        if (e.pos.distanceTo(p) < reach || (i === 0 && passed) || e.frozen > 0 || e.hp < e.maxHp) {
          e.stowed = false;
          e.alert();
        }
      }
      // The goal, in terms of what you just did to the meter: once for each way of doing it.
      const here = () => !g.player.dead && g.zone?.id === NURSERY;
      for (const e of robots) {
        const way = e.frozen > 0 ? 'cold' : 'hot';
        if (!e.dead || told.has(e)) continue;
        told.add(e);
        if (answered[way]) continue;
        answered[way] = true;
        if (way === 'cold') g.say('spark', 'Frozen, then shattered. Do them all like that.', { maxWait: 12, valid: here, finish: true });
        // no use once there is nothing left to freeze
        else g.say('spark', 'That one ran us hot. Freeze them first, then shatter them.', { maxWait: 12, valid: () => here() && hostile().length > 0, finish: true });
      }
      if (wakeAt === Infinity && robots.every((e) => e.dead)) {
        wakeAt = g.time.now + T.nursery.swarmDelay;
      }
      if (swarm.roosting && g.time.now >= wakeAt) swarm.wake();
      // Named once they are up and coming, and you can see what he means (Chris): asleep, nobody notices them.
      if (!naming && !swarm.roosting && swarmInView()) {
        naming = true;
        g.say('spark', 'Pollinators. They swarm. Keep moving.', { priority: 'story', group: 'pollinators', finish: true, valid: () => here() && !swarm.dead, onStart: () => { named = true; } });
      }
      if (naming && !named && !g.dialogue.pending('pollinators')) naming = false;
      // Out of this room, they can't be got at, and the way on waits for them: back to where they slept.
      const at = swarm.chest;
      out = !swarm.dead && !swarm.roosting && !insidePoly(room, at.x, at.z) ? out + dt : 0;
      if (out > T.nursery.swarmOut) { out = 0; swarm.recall(middle); }
      if (hostile().length === 0) {
        g.emit(NURSERY_CLEAR);
        if (!reachedTransfer && depth >= 15.4 && p.y > NURSERY_FLOOR + LANE - 0.2 && Math.abs(p.z - (NURSERY_Z + 2.98)) < 1.8) {
          reachedTransfer = true;
          g.hud.toast('TOWER BAY TRANSFER REACHED', 2.2);
        }
      }
    },
    onRespawn() {
      // Whoever died in here needs the lesson most.
      if (validLesson()) prompted = false;
      if (!swarm.dead && !swarm.roosting) {
        swarm.roost(roost);
        swarm.alerted = false;
        wakeAt = robots.every((e) => e.dead) ? g.time.now + T.nursery.swarmDelay + 1.5 : Infinity;
      }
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
      if (g.flags.has(NURSERY_CLEAR)) return 'Follow the overhead tray line to the freight lane and the tower bay shutter.';
      if (robots.some((e) => !e.dead && e.frozen > 0)) return 'Shatter the frozen crawler with a hard hit.';
      if (validLesson()) return 'Rupture a coolant canister near a crawler, then shatter it.';
      if (robots.every((e) => e.dead)) return 'Destroy the pollinators.';
      return 'Clear the propagation nursery.';
    },
  };
}

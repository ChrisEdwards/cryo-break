import { MathUtils, Vector3 } from 'three';
import { audio } from '../../audio';
import type { EmitterDef } from '../../audio/emitters';
import type { Crawler } from '../../game/crawler';
import type { Game } from '../../game/game';
import { T } from '../../tuning';
import {
  COIL_FIGHT_CLEAR, COIL_HIGH_CHECKPOINT, COIL_LOW_CHECKPOINT, COIL_PIT, COIL_ROUTES, COIL_TOP, COIL_VAULT,
  DRAIN_WHEEL, HIGH_FLIGHT, PIT_EXITS, PIT_HANGER, PIT_ROUTES, RACKS, SOUTH_FLIGHT, WEST_FLIGHT,
} from './coil-layout';
import { showGlass, spray } from './coil-drain';
import { COIL_OPEN } from './gallery-layout';
import { groundNavigation } from './ground-navigation';
import { DRAIN_OPEN, ringValves } from './ring-valves';
import { TOWER_RETURN_CLEAR } from './tower-layout';

const ENTRY_LINE = 'coil-vault-entry';

export function coilBeats(g: Game) {
  g.emit(COIL_OPEN);
  const navigate = groundNavigation(g.physics, COIL_ROUTES);
  const navigatePit = groundNavigation(g.physics, PIT_ROUTES);
  const exits = PIT_EXITS.map(({ approach, ramp }) => ({
    approach: new Vector3(...approach), top: new Vector3(...ramp.high), halfWidth: ramp.width / 2,
  }));
  const low = new Vector3(...COIL_LOW_CHECKPOINT), high = new Vector3(...COIL_HIGH_CHECKPOINT);
  const recovery = [SOUTH_FLIGHT.low, WEST_FLIGHT.high, WEST_FLIGHT.low].map((point) => new Vector3(...point));
  const drain = new Vector3(DRAIN_WHEEL[0], DRAIN_WHEEL[1], DRAIN_WHEEL[2] + 0.46);
  const water = { rush: 0, hiss: 0 };
  const drainSound: EmitterDef = { kind: 'pipe_water', pos: drain.toArray(), water };
  g.level.sounds.push(drainSound);
  let inside = false, approachAt: number | undefined, releasedAt: number | undefined;
  let pitWakeAt: number | undefined, drainOpenedAt: number | undefined, flooded = 0;
  const crawlers = RACKS.map(({ hanger: [x, z], bottom }) => {
    const unit = g.spawnEnemy('crawler', new Vector3(x, bottom - 0.9, z), false, undefined, false) as Crawler;
    unit.suspended = true;
    unit.hold = true;
    let nextQuery = -1;
    let waypoint: Vector3 | null = null;
    let climbing: typeof exits[number] | undefined;
    unit.chasePoint = (from) => {
      if (g.time.now >= nextQuery) {
        const p = g.player.pos;
        const target = inside ? p : p.y > COIL_TOP - 0.8 ? high : low;
        if (climbing && (from.y >= climbing.top.y - 0.12 || Math.abs(from.z - climbing.top.z) >= climbing.halfWidth)) climbing = undefined;
        if (climbing) waypoint = climbing.top;
        else if (from.y < COIL_PIT + 0.64 && target.y > COIL_PIT + 1) {
          // Commit to the centre of the ramp from its open end. Shortcuts along the rising side can strand a crawler.
          const [east, south] = exits;
          const exit = from.distanceToSquared(east.approach) <= from.distanceToSquared(south.approach) ? east : south;
          if (from.distanceTo(exit.approach) < 0.52) {
            climbing = exit;
            waypoint = exit.top;
          } else waypoint = navigatePit(from, exit.approach);
        } else waypoint = navigate(from, target, true);
        nextQuery = g.time.now + T.coilVault.navRefresh;
      }
      return waypoint;
    };
    return unit;
  });
  const fighting = () => inside && releasedAt !== undefined && !g.flags.has(COIL_FIGHT_CLEAR);

  return {
    update(dt = 0) {
      const { drainCrack, drainSurge, drainSettle, drainFed, drainRunoff } = T.coilVault;
      if (drainOpenedAt === undefined) {
        const opened = g.flags.has(DRAIN_OPEN) ? 0 : MathUtils.smoothstep(g.handGear.turned(DRAIN_OPEN), drainCrack, 1);
        water.rush = opened;
        water.hiss = 0.92 * opened * (1 - opened);
      } else {
        const settled = MathUtils.smoothstep(g.time.now - drainOpenedAt, drainSurge, drainSettle);
        // The supply valve is at the far end of the gallery, so nobody is here to hear the feed stop.
        water.rush = MathUtils.lerp(1, ringValves(g.flags).supplyShut ? drainRunoff : drainFed, settled);
        water.hiss = 0;
      }
      // The water climbs the glass as the wheel opens, and goes the rest of the way in a rush.
      flooded += ((drainOpenedAt === undefined ? 0.42 * water.rush : 1) - flooded) * (1 - Math.exp(-dt * 3.4));
      showGlass(flooded, water.rush);
      const since = drainOpenedAt === undefined ? Infinity : g.time.now - drainOpenedAt;
      if (since < drainSettle) spray(g, 1 - since / drainSettle, dt);
      if (g.player.dead) return;
      const p = g.player.pos;
      const here = g.zone?.id === COIL_VAULT;
      if (here && !inside) {
        const upper = p.y > COIL_TOP - 0.8 && p.z < HIGH_FLIGHT.high[2] + 1.2;
        g.checkpoint.pos.copy(upper ? high : low);
        g.checkpoint.yaw = upper ? Math.PI : Math.PI / 2;
        if (!ringValves(g.flags).drainOpen && releasedAt === undefined) {
          g.say('spark', "There's the drain valve. Bottom of the pit.", {
            // A player straight from the Tower Hall can still be hearing the goal as they arrive.
            key: ENTRY_LINE, group: ENTRY_LINE, limit: 1, maxWait: T.coilVault.entryWait,
            valid: () => !g.player.dead && inside && !fighting() && !ringValves(g.flags).drainOpen,
          });
        }
      }
      inside = here;
      if (!inside) approachAt = undefined;

      if (!g.flags.has(COIL_FIGHT_CLEAR) && crawlers.every((unit) => unit.dead)) g.emit(COIL_FIGHT_CLEAR);
      if (!inside || g.flags.has(COIL_FIGHT_CLEAR)) return;
      const fromHigh = g.checkpoint.pos.distanceToSquared(high) < 0.01;
      if (fromHigh ? p.z > -29 : p.z > -12 || p.x < 75) approachAt ??= g.time.now;
      if (releasedAt === undefined && approachAt !== undefined) {
        const shotAtRobots = crawlers.some((unit) => unit.dead || unit.alerted || unit.frost > 0 || unit.frozen > 0);
        if (!shotAtRobots && g.dialogue.pending(ENTRY_LINE) && g.time.now - approachAt < T.coilVault.entryGrace) return;
        releasedAt = g.time.now;
      }
      if (releasedAt === undefined) return;
      // The one near your door drops on your way in. The water wakes the rest.
      const first = fromHigh ? 2 : 0;
      for (const [i, unit] of crawlers.entries()) {
        const last = i === first ? 0 : i === PIT_HANGER ? 2 : 1;
        const due = Math.min(i === first ? releasedAt : Infinity, (drainOpenedAt ?? Infinity) + T.coilVault.wakeDelay + last * T.coilVault.dropSpacing);
        const shot = i !== PIT_HANGER && !unit.dead && (unit.alerted || unit.frozen > 0);
        if (!unit.dead && unit.suspended && (shot || g.time.now >= due)) {
          unit.hold = false;
          unit.release();
          unit.alert();
        }
      }
      // Left alone, it stays over the pit while the player approaches along the bridge, long enough for a charged swing.
      const hanger = crawlers[PIT_HANGER];
      if (!hanger.dead && hanger.suspended) {
        if (hanger.chest.distanceTo(g.player.eye()) < T.coilVault.hangWakeRange) pitWakeAt ??= g.time.now;
        else pitWakeAt = undefined;
        if (pitWakeAt !== undefined && g.time.now >= pitWakeAt + T.coilVault.hangWakeTime) {
          hanger.hold = false;
          hanger.release();
          hanger.alert();
        }
      } else if (!hanger.dead && !hanger.alerted && hanger.frozen <= 0) {
        hanger.hold = false;
        hanger.alert();
      }
    },
    onEmit(id: string) {
      if (id === TOWER_RETURN_CLEAR) {
        const index = g.level.sounds.indexOf(drainSound);
        if (index >= 0) g.level.sounds.splice(index, 1);
      }
      if (id !== DRAIN_OPEN) return;
      if (g.zone?.id !== COIL_VAULT) return false;
      drainOpenedAt = g.time.now;
      audio.play('drain_surge', { pos: drain });
      g.fx.addTrauma(0.45);
    },
    onRespawn() {
      approachAt = undefined;
      pitWakeAt = undefined;
      for (const [i, unit] of crawlers.entries()) {
        if (!unit.dead && !unit.suspended && unit.pos.distanceTo(g.player.pos) < T.coilVault.recoveryRadius) unit.warp(recovery[i]);
      }
    },
    quiet() { return !fighting() && (drainOpenedAt === undefined || g.time.now >= drainOpenedAt + T.coilVault.drainSettle); },
    objective() {
      const { drainOpen, bothTurned } = ringValves(g.flags);
      if (!g.flags.has(COIL_FIGHT_CLEAR)) return drainOpen ? 'Clear the crawlers in the Coil Vault.' : 'Get to the drain valve at the bottom of the pit.';
      if (!drainOpen) return 'Hold E at the drain valve at the bottom of the pit.';
      return bothTurned ? 'Climb to the Jacket Lane and follow the drain line to the Tower Hall.' : 'Take the Brine Gallery to the supply valve in the Pump Hall.';
    },
  };
}

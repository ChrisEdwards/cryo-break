import { MathUtils, Vector3 } from 'three';
import { audio } from '../../audio';
import type { Crawler } from '../../game/crawler';
import { Eel } from '../../game/eel';
import type { Game } from '../../game/game';
import type { V3 } from '../../game/level';
import { T } from '../../tuning';
import { groundNavigation } from './ground-navigation';
import { IceFall, onIce } from './ice-fall';
import {
  EAST_PUMP_RAMP, EAST_SHELF_RAMP, GALLERY_OPEN, LOWER_CHECKPOINT, NORTH_STAIR, PIPE_MOUTHS, PUMP_FLOOR, PUMP_HALL,
  RIM_CRAWLERS, SHELF_FLOOR, UPPER_CHECKPOINT, VALVE, WEST_SHELF_RAMP,
} from './pump-layout';
import { PipePort } from './pipe-port';
import type { gardenBriefing } from './ring-dialogue';
import { PUMP_FIGHT_CLEAR, ringValves, SUPPLY_SHUT } from './ring-valves';

const rim = (x: number, z: number): V3 => [x, PUMP_FLOOR, z];
const shelf = (x: number, z: number): V3 => [x, SHELF_FLOOR, z];
const west = rim(156, -67), north = rim(169.5, -77), east = rim(184, -64), south = rim(176, -50);
const lowWest = shelf(156, -50.4), lowEast = shelf(166, -45.5);
const recovery = [rim(158, -77), rim(182, -60), rim(174, -79), rim(160.8, -56), rim(183, -71), rim(160.5, -86)];
/** Where the first Eel rears up, between its pipe and the ice, until you are looking. */
const LOOM = rim(163.6, -51);

export const PUMP_ROUTES: V3[][] = [
  [LOWER_CHECKPOINT, shelf(154.5, -46), lowWest, WEST_SHELF_RAMP[0], WEST_SHELF_RAMP[1], west],
  [lowWest, shelf(162, -55.5), shelf(169, -54), lowEast, EAST_SHELF_RAMP[0], EAST_SHELF_RAMP[1], rim(180, -45.5), south],
  [lowWest, lowEast],
  [west, rim(153.4, -84), rim(152.1, -90.7), rim(154.6, -93.5)],
  [west, rim(160.5, -62.1), rim(161, -50), south, rim(181, -52), east, rim(184.6, -75), EAST_PUMP_RAMP[0]],
  [west, north, rim(173, -73.5), east],
  [north, rim(167, -64), rim(171, -62), south],
  // Round the edges, behind the casings and the pipes. The player can get there, so a robot has to find a way in and out.
  [west, rim(152.9, -62.7), rim(151.2, -55), rim(151.5, -49.8), rim(161, -50)],
  [rim(161, -50), rim(164.6, -47.6), rim(166, -42.4), rim(170, -40.8), rim(179.2, -41.2), rim(180, -45.5)],
  [rim(179.2, -41.2), rim(181.2, -41.4)],
  [rim(184, -57), rim(188.6, -55.6), rim(189.8, -51), rim(188.3, -46.9), rim(185.3, -44.8)],
  [rim(188.6, -55.6), rim(193.2, -57.4), rim(194.3, -60), rim(194.7, -62.5), rim(193.2, -67), rim(186.4, -66.9), east, rim(184, -57)],
  [rim(184.6, -75), rim(189, -75.6), rim(193.1, -77), rim(192.93, -81), rim(192.7, -83), rim(190.3, -84.5), rim(187.6, -87), rim(187, -91), rim(181.5, -96.3)],
  [north, rim(163.2, -82), rim(163.2, -90.8), rim(161.5, -95.2), rim(170, -97), rim(176, -96.5), rim(181.5, -96.3)],
  [north, rim(172.8, -80), rim(179.6, -80.8), rim(179.4, -86.5), rim(179.6, -91.5), rim(176, -96.5)],
  // Under the high ends of the shelf ramps.
  [shelf(162, -55.5), shelf(160.2, -59.6), shelf(156, -59.7)],
  [shelf(169, -54), shelf(176.4, -50.5), shelf(176.7, -45.5)],
  [rim(155, -88.4), rim(163.2, -88.4)],
  [north, NORTH_STAIR[0], NORTH_STAIR[1], UPPER_CHECKPOINT, [180, UPPER_CHECKPOINT[1], -97], EAST_PUMP_RAMP[1], EAST_PUMP_RAMP[0]],
];

export function pumpHallBeats(g: Game, dialogue: ReturnType<typeof gardenBriefing>) {
  const navigate = groundNavigation(g.physics, PUMP_ROUTES);
  const roster: { unit: Crawler | Eel; recover: () => void }[] = [];
  const ports = PIPE_MOUTHS.map((mouth) => new PipePort(g, mouth, UPPER_CHECKPOINT));
  const ice = new IceFall(g);
  const supply = new Vector3(...VALVE).add(new Vector3(-0.35, -0.9, 0.58));
  const water = { rush: T.pumpHall.supplyFlow, hiss: 0 };
  g.level.sounds.push({ kind: 'pipe_water', pos: supply.toArray(), water });
  let entered = false, inRoom = false, rimReleased = false, pipesReleased = 0, nextPipe = Infinity, waited = Infinity;
  /** The first Eel, until it has gone down with the ice or lost its chance to. */
  let opener: Eel | null = null, loomed = 0;

  /** give a robot the hall's ways round, and somewhere to be put back */
  function enlist<U extends Crawler | Eel>(unit: U, home: Vector3) {
    let queryAt = 0;
    let waypoint: Vector3 | null = null;
    unit.chasePoint = (from) => {
      if (g.time.now >= queryAt) {
        const target = inRoom ? g.player.pos : g.player.pos.x < 149 && g.player.pos.y < PUMP_FLOOR - 1 ? new Vector3(...LOWER_CHECKPOINT) : new Vector3(...UPPER_CHECKPOINT);
        waypoint = navigate(from, target, true);
        queryAt = g.time.now + 0.15;
      }
      return waypoint;
    };
    roster.push({ unit, recover() {
      unit.egress = null;
      queryAt = 0;
      unit.warp(home);
    } });
    return unit;
  }
  RIM_CRAWLERS.forEach((point, i) => {
    enlist(g.spawnEnemy('crawler', new Vector3(...point), false, undefined, false) as Crawler, new Vector3(...recovery[i])).hold = true;
  });

  /** The blank rattles, goes, and there is an Eel behind it. */
  function releasePipe(index: number) {
    const port = ports[index], lip = new Vector3(...PIPE_MOUTHS[index].lip);
    const eel = g.spawnEnemy('eel', lip, false, undefined, false) as Eel;
    enlist(eel, new Vector3(...recovery[3 + index]));
    port.lurk(eel, [lip.clone().addScaledVector(port.out, 3.4)]);
    port.warn(() => {
      eel.emerge();
      if (index || ice.state !== 'whole') return;
      opener = eel; loomed = 0;
      eel.cue = { act: 'loom', at: new Vector3(...LOOM) };
    });
    pipesReleased++;
    nextPipe = g.time.now + (index || ice.state === 'gone' ? T.pumpHall.pipeSpacing : T.pumpHall.longestWait);
  }

  /** The ice goes once, under whoever is first out on it: you, at any time, or an Eel, while you are looking. The first Eel
   *  sees to that. It rears at the edge until it has your eye, and then it comes. */
  function crossing(dt: number) {
    const { player } = g;
    if (ice.state === 'whole') {
      const eels = g.enemies.filter((e): e is Eel => e instanceof Eel && !e.dead && !e.inPipe);
      const out = eels.find((e) => onIce(e.pos, T.iceFall.eelOn) && Math.abs(e.pos.y - PUMP_FLOOR) < 0.5);
      const seen = ice.watched(dt, (out ?? opener)?.chest);
      if (!player.dead && player.grounded && Math.abs(player.pos.y - PUMP_FLOOR) < 0.4 && onIce(player.pos, T.iceFall.ledge)) ice.start(player.pos);
      else if (out && (seen || out === opener)) { // you were looking when it set off: it is too late to look away
        ice.start(out.pos);
        if (out === opener) out.cue = { act: 'skid', at: out.pos };
      } else if (opener?.cue?.act === 'loom' && !opener.inPipe) {
        loomed += dt;
        if (loomed > T.iceFall.loomLeast && seen) {
          // At you, but never so far off the middle that the section could go without it.
          const at = player.pos.clone().sub(ice.middle).setY(0).clampLength(0, 1.6).add(ice.middle);
          opener.cue = { act: 'charge', at };
          audio.play('eel_strike', { pos: opener.chest, pitch: 0.85 });
        }
      }
    }
    if (opener && (opener.dead || opener.stunned || ice.state === 'gone')) { opener.cue = null; opener = null; }
    ice.update(dt);
    if (ice.state === 'gone' && waited === Infinity) { waited = g.time.now; if (pipesReleased) nextPipe = Math.min(nextPipe, waited + T.pumpHall.afterIce); }
  }

  return {
    update(dt: number) {
      for (const port of ports) port.update(dt);
      crossing(dt);
      if (pipesReleased < ports.length && g.time.now >= nextPipe) releasePipe(pipesReleased);
      const shut = g.flags.has(SUPPLY_SHUT) ? 1 : g.handGear.turned(SUPPLY_SHUT);
      const { supplyFlow, supplyHissStart, supplyHissPeak } = T.pumpHall;
      water.rush = supplyFlow * (1 - MathUtils.smoothstep(shut, 0, 1));
      water.hiss = MathUtils.smoothstep(shut, supplyHissStart, supplyHissPeak)
        * (1 - MathUtils.smoothstep(shut, supplyHissPeak, 1));
      const p = g.player.pos;
      const next = g.zone?.id === PUMP_HALL;
      if (next && !inRoom) {
        if (p.y < PUMP_FLOOR - 1) {
          g.checkpoint.pos.set(...LOWER_CHECKPOINT);
          g.checkpoint.yaw = -Math.PI / 2;
        }
        if (!entered) {
          entered = true;
          if (!ringValves(g.flags).supplyShut) dialogue.pumpEntry(() => inRoom && !ringValves(g.flags).supplyShut);
        }
      }
      inRoom = next;
      // From below, give the silhouette on the ice time to register before it runs off to the ramp.
      if (inRoom && !rimReleased && (p.y >= PUMP_FLOOR - 1.7 || (p.x > 158 && p.z < -48))) {
        rimReleased = true;
        for (const { unit } of roster) { unit.hold = false; unit.alert(); }
      }
      if (!g.player.dead && pipesReleased === PIPE_MOUTHS.length && !g.flags.has(PUMP_FIGHT_CLEAR) && roster.every(({ unit }) => unit.dead)) {
        g.emit(PUMP_FIGHT_CLEAR);
      }
    },
    onEmit(id: string) {
      if (id !== SUPPLY_SHUT) return;
      if (g.zone?.id !== PUMP_HALL) return false;
      audio.play('pipe_shut', { pos: supply });
      g.after(T.pumpHall.pipeWarning, () => {
        const lip = new Vector3(...PIPE_MOUTHS[0].lip);
        audio.play('hull_groan', { pos: lip, volume: 0.92, pitch: 0.9 });
        dialogue.pumpRattle();
      });
      nextPipe = g.time.now + T.pumpHall.firstPipe;
    },
    fractAllowed: (id: string) => ice.allows(id),
    quiet() {
      return !inRoom || g.flags.has(PUMP_FIGHT_CLEAR)
        || (!ringValves(g.flags).supplyShut && (!rimReleased || roster.every(({ unit }) => unit.dead)));
    },
    onRespawn() {
      const p = g.player.pos;
      for (const { unit, recover } of roster) {
        // The Eel that is waiting for you to look goes on waiting.
        if (unit !== opener && !unit.dead && !unit.stowed && unit.pos.distanceTo(p) < T.pumpHall.recoveryRadius) recover();
      }
    },
    objective() {
      const { supplyShut, bothTurned } = ringValves(g.flags);
      if (!supplyShut) return 'Hold E at the supply valve on the pump island.';
      if (!g.flags.has(PUMP_FIGHT_CLEAR)) return 'Destroy the Eels in the Pump Hall.';
      if (bothTurned) return 'Return to the Tower Hall.';
      return g.flags.has(GALLERY_OPEN) ? 'Take the lower passage to the Brine Gallery.' : 'Supply shut. The Brine Gallery bulkhead is sealed.';
    },
  };
}

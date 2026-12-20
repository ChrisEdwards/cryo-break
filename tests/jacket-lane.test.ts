import { Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { audio } from '../src/audio';
import type { Game } from '../src/game/game';
import { LevelBuilder } from '../src/game/level';
import { Physics, Q_WORLD } from '../src/game/physics';
import { hydroponics } from '../src/levels/hydroponics';
import { ARCHIVE, ARCHIVE_CLIMB, ARCHIVE_SECRET } from '../src/levels/hydroponics/archive-layout';
import { COIL_VAULT, JACKET_OPEN, JACKET_SILL } from '../src/levels/hydroponics/coil-layout';
import {
  alongPath, DECK_EAST_CHECKPOINT, DECK_WEST_CHECKPOINT, DRAIN_LINE, JACKET_HALL_DOOR, JACKET_LANE, LANE_COIL_CHECKPOINT,
  LANE_FLOOR, LANE_HALL_CHECKPOINT, LANE_ROUTE,
} from '../src/levels/hydroponics/jacket-layout';
import { jacketBeats } from '../src/levels/hydroponics/jacket-script';
import { HEADER, HEADER_DOOR } from '../src/levels/hydroponics/pump-layout';
import { arrivalCheckpoints } from '../src/levels/hydroponics/ring-checkpoints';
import { DRAIN_OPEN, SUPPLY_SHUT } from '../src/levels/hydroponics/ring-valves';
import { HALL_CARD, HALL_FLOOR, TOWER_EXITS_OPEN, TOWER_HALL } from '../src/levels/hydroponics/tower-layout';
import { T } from '../src/tuning';

function session(owned: string[] = ['wrench', 'pulse']) {
  const flags = new Set<string>(), pos = new Vector3(...LANE_COIL_CHECKPOINT);
  const g = {
    flags, time: { now: 0 }, zone: { id: JACKET_LANE }, player: { pos, dead: false },
    checkpoint: { pos: new Vector3(), yaw: 0 }, level: { sounds: [] as { kind: string; pos: number[] }[] },
    weapons: { owned: new Set(owned) }, addPickup: vi.fn(), emit: (id: string) => { flags.add(id); },
  };
  return { g, game: g as unknown as Game };
}

describe('Jacket Lane', () => {
  it('opens the vault end and stays silent until both valves are turned, in either order', () => {
    for (const [first, second] of [[SUPPLY_SHUT, DRAIN_OPEN], [DRAIN_OPEN, SUPPLY_SHUT]]) {
      const { g, game } = session();
      const play = vi.spyOn(audio, 'play').mockImplementation(() => undefined);
      const lane = jacketBeats(game);
      const run = (seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) { g.time.now += 1 / 60; lane.update(); } };
      expect(g.flags.has(JACKET_OPEN)).toBe(true);
      run(3);
      g.emit(first);
      run(3);
      expect(g.level.sounds).toEqual([]);
      expect(play).not.toHaveBeenCalled();

      g.emit(second);
      run(T.jacketLane.surgeRun * T.jacketLane.surgeSpacing / T.jacketLane.surgeSpeed + 0.2);
      const loops = g.level.sounds.length;
      expect(loops).toBeGreaterThan(6);
      const cues = play.mock.calls.map(([, opts]) => opts!.pos as Vector3);
      expect(cues.length).toBe(T.jacketLane.surgeRun + 1);
      // It starts beside the player and runs on toward the hall, faster than they can.
      expect(cues[0].distanceTo(g.player.pos)).toBeLessThan(9);
      for (let i = 1; i < cues.length; i++) expect(cues[i].z).toBeLessThan(cues[i - 1].z);

      g.zone.id = COIL_VAULT;
      const heard = play.mock.calls.length;
      run(8);
      expect(play.mock.calls.length).toBe(heard);
      expect(g.level.sounds).toHaveLength(loops);
      play.mockRestore();
    }
  });

  it('keeps the running water within earshot along the whole lane', () => {
    const loops = alongPath(DRAIN_LINE, T.jacketLane.surgeSpacing).filter((_, i) => i % 2 === 0).map((p) => new Vector3(...p));
    for (const point of LANE_ROUTE.slice(4, -1)) {
      const ear = new Vector3(...point).setY(LANE_FLOOR + 1.62);
      expect(Math.min(...loops.map((p) => p.distanceTo(ear))), `at ${point}`).toBeLessThan(6.5);
    }
  });

  it('stocks lance charges only for a player who brought the Volt-Lance', () => {
    const cold = session(), armed = session(['wrench', 'pulse', 'lance']);
    for (const { game } of [cold, armed]) jacketBeats(game).start();
    expect(cold.g.addPickup.mock.calls.map(([kind]) => kind)).toEqual(['cells', 'cells']);
    expect(armed.g.addPickup.mock.calls.map(([kind]) => kind)).toEqual(['lance', 'lance']);
  });
});

describe('Ring arrivals', () => {
  it('sets the checkpoint on the side the player came in by, and leaves it alone while the hall is shut', () => {
    const { g, game } = session();
    let allowed = true;
    const update = arrivalCheckpoints(game, () => allowed);
    const enter = (zone: string, [x, y, z]: readonly number[]) => {
      g.zone.id = zone;
      g.player.pos.set(x, y, z);
      update();
      return g.checkpoint.pos.toArray();
    };
    expect(enter(JACKET_LANE, LANE_ROUTE[LANE_ROUTE.length - 1])).toEqual(LANE_COIL_CHECKPOINT);
    expect(enter(TOWER_HALL, [67, LANE_FLOOR, -91])).toEqual(DECK_WEST_CHECKPOINT);
    g.player.pos.set(...DECK_EAST_CHECKPOINT);
    update();
    expect(g.checkpoint.pos.toArray()).toEqual(DECK_WEST_CHECKPOINT);
    expect(enter(JACKET_LANE, [67, LANE_FLOOR, -90])).toEqual(LANE_HALL_CHECKPOINT);
    expect(enter(HEADER, [170, LANE_FLOOR, -100.4])[0]).toBeGreaterThan(165);
    expect(enter(TOWER_HALL, [143.5, LANE_FLOOR, -110])).toEqual(DECK_EAST_CHECKPOINT);
    g.zone.id = COIL_VAULT;
    update();
    allowed = false;
    expect(enter(TOWER_HALL, [67, LANE_FLOOR, -91])).toEqual(DECK_EAST_CHECKPOINT);
    g.zone.id = COIL_VAULT;
    update();
    allowed = true;
    expect(enter(TOWER_HALL, [60, HALL_FLOOR, -99.4])[1]).toBeLessThan(LANE_FLOOR - 4);
  });
});

describe('Jacket Lane and Seed Archive build', () => {
  let physics: Physics, b: LevelBuilder;
  beforeAll(async () => {
    physics = new Physics();
    await physics.init();
    const method = () => {};
    vi.stubGlobal('document', {
      createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method }) }),
    });
    b = new LevelBuilder(physics);
    hydroponics.build(b);
    physics.step();
    vi.unstubAllGlobals();
  }, 60_000);

  it('links the ring through both doors and counts every secret', () => {
    const { doors, zones, triggers } = b.data;
    for (const exit of [JACKET_HALL_DOOR, HEADER_DOOR]) {
      expect(doors.find(({ id }) => id === exit)).toMatchObject({ card: HALL_CARD, lockedUntil: TOWER_EXITS_OPEN });
    }
    const sees = (id: string) => zones.find((z) => z.id === id)!.sees;
    expect(sees(JACKET_LANE)).toEqual(expect.arrayContaining([`${TOWER_HALL}@${JACKET_HALL_DOOR}`, `${COIL_VAULT}@${JACKET_SILL}`, ARCHIVE]));
    expect(sees(TOWER_HALL)).toContain(`${JACKET_LANE}@${JACKET_HALL_DOOR}`);
    expect(sees(COIL_VAULT)).toContain(`${JACKET_LANE}@${JACKET_SILL}`);
    expect(triggers.filter(({ id }) => id.startsWith('secret_'))).toHaveLength(hydroponics.secrets);
    expect(triggers.some(({ id }) => id === ARCHIVE_SECRET)).toBe(true);
  });

  it('carries a supported floor the whole way and never shows one end from the other', () => {
    for (const [x, y, z] of LANE_ROUTE.slice(0, -1)) {
      expect(physics.ray(new Vector3(x, y + 0.5, z), new Vector3(0, -1, 0), 1, Q_WORLD)?.point.y, `floor at ${x}, ${z}`).toBeCloseTo(LANE_FLOOR, 1);
    }
    const eye = ([x, y, z]: readonly number[]) => new Vector3(x, y + 1.62, z);
    expect(physics.los(eye(LANE_HALL_CHECKPOINT), eye(LANE_COIL_CHECKPOINT))).toBe(false);
    expect(physics.los(eye(LANE_ROUTE[1]), eye(LANE_ROUTE[8]))).toBe(false);
  });

  it('hides the nook from the floor and keeps each step of the climb within a mantle', () => {
    const { foot, drawers, south, west, edge, landing, nest } = ARCHIVE_CLIMB;
    for (const [from, to] of [[foot, drawers], [drawers, south], [south, west]]) {
      expect(to[1] - from[1]).toBeLessThan(T.climb.mantleMax);
      expect(to[1] - from[1]).toBeGreaterThan(T.player.jumpHeight);
    }
    expect(Math.hypot(landing[0] - edge[0], landing[2] - edge[2])).toBeGreaterThan(3);
    const prize = new Vector3(...nest);
    for (const [x, z] of [[53, -60], [45, -66], [38, -65], [43, -54]]) {
      expect(physics.los(new Vector3(x, LANE_FLOOR + 1.62, z), prize), `from ${x}, ${z}`).toBe(false);
    }
  });
});

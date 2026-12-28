import { Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { audio } from '../src/audio';
import type { EmitterDef } from '../src/audio/emitters';
import type { Game } from '../src/game/game';
import { LevelBuilder } from '../src/game/level';
import { Physics, Q_WORLD } from '../src/game/physics';
import { hydroponics } from '../src/levels/hydroponics';
import { ARCHIVE, ARCHIVE_CLIMB, ARCHIVE_SECRET } from '../src/levels/hydroponics/archive-layout';
import { COIL_VAULT, JACKET_OPEN, JACKET_SILL } from '../src/levels/hydroponics/coil-layout';
import {
  alongPath, DECK_EAST_CHECKPOINT, DECK_WEST_CHECKPOINT, DRAIN_LINE, JACKET_HALL_DOOR, JACKET_LANE, LANE_COIL_CHECKPOINT,
  LANE_FLOOR, LANE_HALL_CHECKPOINT, LANE_ROUTE,
  ARCHIVE_MOUTH,
} from '../src/levels/hydroponics/jacket-layout';
import { jacketBeats } from '../src/levels/hydroponics/jacket-script';
import { HEADER, HEADER_DOOR } from '../src/levels/hydroponics/pump-layout';
import { arrivalCheckpoints } from '../src/levels/hydroponics/ring-checkpoints';
import { DRAIN_OPEN, SUPPLY_SHUT } from '../src/levels/hydroponics/ring-valves';
import { HALL_CARD, HALL_FLOOR, TOWER_EXITS_OPEN, TOWER_HALL, TOWER_RETURN_CLEAR } from '../src/levels/hydroponics/tower-layout';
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
  const K = T.drainLine;
  function listen() {
    const { g, game } = session();
    const play = vi.spyOn(audio, 'play').mockImplementation(() => undefined);
    const lane = jacketBeats(game);
    const run = (seconds: number) => { for (let t = 0; t < seconds; t += 1 / 60) { g.time.now += 1 / 60; lane.update(1 / 60); } };
    const cues = () => play.mock.calls.map(([name, opts]) => ({ name, pos: opts!.pos as Vector3 }));
    const sounds = g.level.sounds as unknown as EmitterDef[];
    const rush = () => sounds.reduce((sum, { water }) => sum + water!.rush, 0) / sounds.length;
    return { g, play, run, cues, sounds, rush };
  }

  it('opens the vault end and keeps the pipe silent while the drain is shut', () => {
    const { g, play, run, sounds } = listen();
    expect(g.flags.has(JACKET_OPEN)).toBe(true);
    run(3);
    g.emit(SUPPLY_SHUT);
    run(3);
    expect(sounds).toEqual([]);
    expect(play).not.toHaveBeenCalled();
    play.mockRestore();
  });

  it('runs full and steady while the pumps still feed the main, then thins out and gurgles toward the hall', () => {
    const { g, play, run, cues, sounds, rush } = listen();
    g.emit(DRAIN_OPEN);
    run(0.2);
    expect(rush()).toBeLessThan(K.fedRush * 0.5); // it builds, rather than switching on
    run(6);
    const loops = sounds.length, fed = rush();
    expect(sounds.every(({ kind }) => kind === 'pipe_run')).toBe(true);
    for (let i = 0; i < 40; i++) {
      run(0.1);
      for (const { water } of sounds) expect(water!.rush).toBeCloseTo(K.fedRush, 2);
    }
    expect(play).not.toHaveBeenCalled();

    g.emit(SUPPLY_SHUT);
    run(K.slugRun * K.slugSpacing / K.slugSpeed + 0.2);
    expect(cues()).toHaveLength(K.slugRun + 1);
    expect(cues().every(({ name }) => name === 'pipe_gurgle')).toBe(true);
    // It starts beside the player and runs on toward the hall, faster than they can.
    expect(cues()[0].pos.distanceTo(g.player.pos)).toBeLessThan(11);
    for (let i = 1; i < cues().length; i++) expect(cues()[i].pos.z).toBeLessThan(cues()[i - 1].pos.z);
    expect(K.slugSpeed).toBeGreaterThan(T.player.speed * 1.4);
    run(4);
    let low = Infinity, high = 0;
    for (let i = 0; i < 80; i++) { run(0.1); low = Math.min(low, sounds[3].water!.rush); high = Math.max(high, sounds[3].water!.rush); }
    expect(high).toBeLessThan(fed);
    expect(high - low).toBeGreaterThan(0.1);
    expect(sounds[3].water!.air).toBeGreaterThan(0.5);
    expect(sounds).toHaveLength(loops);
    play.mockRestore();
  });

  it('goes straight to the gravity flow when the supply was shut first, and keeps its cues to the lane and the living', () => {
    const { g, play, run, cues, sounds, rush } = listen();
    g.emit(SUPPLY_SHUT);
    run(2);
    g.emit(DRAIN_OPEN);
    let peak = 0;
    for (let i = 0; i < 80; i++) { run(0.1); peak = Math.max(peak, rush()); }
    expect(peak).toBeLessThan(K.fedRush * 0.8);
    const loops = sounds.length;
    for (const off of [() => { g.zone.id = COIL_VAULT; }, () => { g.zone.id = JACKET_LANE; g.player.dead = true; }]) {
      off();
      const heard = cues().length;
      run(8);
      expect(cues()).toHaveLength(heard);
      expect(sounds).toHaveLength(loops); // a death or a restart must not double it
    }
    play.mockRestore();
  });

  it('saves its last few drips for the first walk past the empty pipe, then falls silent', () => {
    const { g, play, run, cues, sounds } = listen();
    g.emit(SUPPLY_SHUT);
    g.emit(DRAIN_OPEN);
    run(6);
    g.zone.id = TOWER_HALL;
    g.emit(TOWER_RETURN_CLEAR);
    run(0.1);
    expect(sounds.length).toBeGreaterThan(0); // it ebbs away
    run(30);
    expect(sounds).toEqual([]);
    play.mockClear();
    g.zone.id = JACKET_LANE;
    run(60);
    expect(cues().map(({ name }) => name)).toEqual(Array(K.drips).fill('pipe_drip'));
    run(30);
    expect(cues()).toHaveLength(K.drips);
    play.mockRestore();
  });

  it('keeps the running water within earshot along the whole lane', () => {
    const loops = alongPath(DRAIN_LINE, K.spacing).map((p) => new Vector3(...p));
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
      createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method, measureText: () => ({ width: 0 }) }) }),
    });
    b = new LevelBuilder(physics);
    hydroponics.build(b);
    physics.step();
    vi.unstubAllGlobals();
  });

  it('links the ring through both doors and counts every secret', () => {
    const { doors, zones, triggers } = b.data;
    for (const exit of [JACKET_HALL_DOOR, HEADER_DOOR]) {
      expect(doors.find(({ id }) => id === exit)).toMatchObject({ card: HALL_CARD, lockedUntil: TOWER_EXITS_OPEN });
    }
    const sees = (id: string) => zones.find((z) => z.id === id)!.sees;
    expect(sees(JACKET_LANE)).toEqual(expect.arrayContaining([`${TOWER_HALL}@${JACKET_HALL_DOOR}`, `${COIL_VAULT}@${JACKET_SILL}`, `${ARCHIVE}@${ARCHIVE_MOUTH}`]));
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

import { Group, Vector3 } from 'three';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { audio } from '../src/audio';
import type { Game } from '../src/game/game';
import { Guide, type GuideLine } from '../src/game/guided';
import { LevelBuilder } from '../src/game/level';
import { Physics, Q_WORLD } from '../src/game/physics';
import { hydroponics } from '../src/levels/hydroponics';
import { clearFooting } from '../src/levels/hydroponics/ground-navigation';
import { DECK_EAST_CHECKPOINT, DECK_WEST_CHECKPOINT, JACKET_LANE, LANE_ROUTE } from '../src/levels/hydroponics/jacket-layout';
import { HEADER, HEADER_Z } from '../src/levels/hydroponics/pump-layout';
import { AIRLOCK_SOUTH } from '../src/levels/hydroponics/heart-layout';
import {
  BASIN, BASIN_ICE, CHANNEL_FLOOR, CHANNEL_X, CHANNEL_Z, GARDEN_DOOR, GARDEN_OPEN, GARDEN_PORTAL,
  RETURN_CHECKPOINT, RETURN_POSTS, SECRET, TENDING_DECK,
  TOWER_HALL, TOWER_RETURN_CLEAR,
} from '../src/levels/hydroponics/tower-layout';
import { hallSlab } from '../src/levels/hydroponics/tower-hall';
import { towerPaths } from '../src/levels/hydroponics/tower-navigation';
import { returnPatrols, towerGrips } from '../src/levels/hydroponics/tower-rails';
import { HARVESTER_INTRO, freezeBasin, HALL_EXITS, towerReturn } from '../src/levels/hydroponics/tower-return';
import { T } from '../src/tuning';

const K = T.towerReturn;

interface Robot {
  type: string; pos: Vector3; hold: boolean; alerted: boolean; dead: boolean; frost: number; frozen: number; cooldown: number;
  flying: boolean; sees: boolean; warp(p: Vector3): void; alert(): void; canSee(): boolean; setup(): void;
}

function session() {
  const flags = new Set<string>(), sealed = new Set<string>(), robots: Robot[] = [];
  let timers: { at: number; run: () => void }[] = [];
  const said: string[] = [];
  const player = { pos: new Vector3(172, 14.8, -65), yaw: 0, dead: false, grounded: true, eye: () => player.pos.clone().setY(player.pos.y + 1.62),
    teleport: vi.fn((p: Vector3) => { player.pos.copy(p); g.zone.id = TOWER_HALL; }) };
  // SPARK's lines take four seconds here, and `hold` is the skip key
  let talking = 0;
  const input = { hold: false }, objective = vi.fn();
  const guide = new Guide({ eye: () => player.eye(), view: () => ({ yaw: 0, pitch: 0 }), alive: () => !player.dead, pending: () => (talking > g.time.now ? 1 : 0), cut: () => { talking = 0; },
    say: (_group: string, lines: readonly GuideLine[]) => { for (const l of lines) { said.push(l.text); l.onStart?.(); talking = g.time.now + 4; } } });
  const g = {
    guide, hud: { objective }, spark: new Group(), get enemies() { return robots; },
    guided: (target: Vector3, lines: GuideLine[], opts: object) => guide.start({ ...opts, target, lines }),
    flags, sealed, player, time: { now: 0 }, zone: { id: 'pump-hall' }, checkpoint: { pos: new Vector3(), yaw: 0 },
    physics: { los: () => false, ray: () => null },
    seal: (ids: string[]) => ids.forEach((id) => sealed.add(id)), unseal: (ids: string[]) => ids.forEach((id) => sealed.delete(id)),
    emit: (id: string) => { flags.add(id); },
    after: (seconds: number, run: () => void) => { timers.push({ at: g.time.now + seconds, run }); },
    dialogue: { cut: vi.fn() },
    say: (_who: string, text: string, opts: { onStart?: () => void }) => { said.push(text); opts.onStart?.(); },
    spawnEnemy: (type: string, at: Vector3) => {
      const robot: Robot = { type, pos: at.clone(), hold: false, alerted: false, dead: false, frost: 0, frozen: 0, cooldown: 0,
        flying: type === 'pollinator', sees: true, warp(p) { this.pos.copy(p); }, alert() { this.alerted = true; }, canSee() { return this.sees; }, setup() {} };
      robots.push(robot);
      return robot;
    },
  };
  const onDry = vi.fn();
  const fight = towerReturn(g as unknown as Game, () => {}, onDry);
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.1) {
      g.time.now += 0.1;
      fight.update();
      guide.update(0.1, { dYaw: 0, dPitch: 0, skip: input.hold });
      fight.placeSpark(0.1);
      const due = timers.filter(({ at }) => at <= g.time.now);
      timers = timers.filter(({ at }) => at > g.time.now);
      for (const { run } of due) run();
    }
  };
  const enter = ([x, y, z]: readonly number[], zone = TOWER_HALL) => { player.pos.set(x, y, z); g.zone.id = zone; run(0.1); };
  return { g, fight, robots, said, onDry, run, enter, input, objective };
}

describe('Tower Hall return', () => {
  beforeEach(() => { vi.spyOn(audio, 'setMusicCue').mockImplementation(() => {}); });

  it('waits on the doorstep, then shuts every way out at once from either door', () => {
    for (const [doorstep, deep] of [[DECK_EAST_CHECKPOINT, [136, TENDING_DECK, -122]], [DECK_WEST_CHECKPOINT, [64, TENDING_DECK, -100]]]) {
      const { g, fight, robots, said, enter, run } = session();
      fight.stage();
      expect(robots).toHaveLength(12);
      expect(robots.filter(({ type }) => type === 'harvester')).toHaveLength(2);
      run(30);
      enter(doorstep);
      run(5);
      expect(g.sealed.size).toBe(0);
      expect(robots.every(({ hold, alerted }) => hold && !alerted)).toBe(true);

      enter(deep);
      expect([...g.sealed].sort()).toEqual([...HALL_EXITS].sort());
      expect(g.checkpoint.pos.toArray()).toEqual(RETURN_CHECKPOINT);
      expect(said).toEqual(['There is no rest for you up there, Engineer.']);
      expect(robots.filter(({ alerted }) => alerted)).toHaveLength(4);
    }
  });

  it('starts on a shot from the doorstep, and never from outside', () => {
    const { g, fight, robots, enter } = session();
    fight.stage();
    robots[3].frost = 20;
    enter([146, TENDING_DECK, HEADER_Z], HEADER);
    expect(g.sealed.size).toBe(0);
    enter([142.6, TENDING_DECK, HEADER_Z]);
    expect(g.sealed.size).toBe(0);
    enter([141.4, TENDING_DECK, HEADER_Z]);
    expect(g.sealed.size).toBe(3);
  });

  it('brings a player who outran a bulkhead back inside', () => {
    const { g, fight, enter } = session();
    fight.stage();
    enter([120, TENDING_DECK, -135]);
    enter([146, TENDING_DECK, HEADER_Z], HEADER);
    expect(g.player.pos.x).toBeLessThan(142);
    enter([67, TENDING_DECK, -88], JACKET_LANE);
    expect(g.player.pos.z).toBeLessThan(-92);
    expect(g.sealed.size).toBe(3);
  });

  it('sends the second half in when the first thins out, when it is shot, or when time runs on', () => {
    const active = (robots: Robot[]) => robots.filter(({ alerted }) => alerted), released = (robots: Robot[]) => active(robots).length;
    for (const trigger of ['thinned', 'shot', 'time']) {
      const { fight, robots, enter, run } = session();
      fight.stage();
      enter([120, TENDING_DECK, -135]);
      run(3);
      expect(released(robots)).toBe(4);
      if (trigger === 'thinned') for (const robot of active(robots).slice(0, 4 - K.joins[0].at)) robot.dead = true;
      if (trigger === 'shot') robots.find(({ hold }) => hold)!.alert();
      run(trigger === 'time' ? K.joins[0].after : 0.2);
      expect(released(robots), trigger).toBe(8);
      // The last four stay hidden however long it takes.
      run(60);
      expect(released(robots), trigger).toBe(8);
      for (const robot of active(robots).filter(({ dead }) => !dead).slice(K.joins[1].at)) robot.dead = true;
      run(0.2);
      expect(released(robots), trigger).toBe(12);
    }
  });

  it('wakes the last four for a player who walks in on them', () => {
    const { fight, robots, enter, run } = session();
    fight.stage();
    enter([120, TENDING_DECK, -135]);
    run(K.joins[0].after + 0.2);
    enter(SECRET);
    expect(robots.every(({ alerted }) => alerted)).toBe(true);
  });

  it('opens the hall and the garden only after the last robot, and keeps the result', () => {
    const { g, fight, robots, said, onDry, enter, run } = session();
    fight.stage();
    enter([120, TENDING_DECK, -135]);
    run(1);
    for (const robot of robots.slice(1)) robot.dead = true;
    run(4);
    expect(g.flags.has(TOWER_RETURN_CLEAR)).toBe(false);
    expect(g.sealed.size).toBe(3);
    robots[0].dead = true;
    run(0.2);
    expect(g.flags.has(TOWER_RETURN_CLEAR)).toBe(true);
    expect(g.flags.has(GARDEN_OPEN)).toBe(false);
    run(K.settle + 0.2);
    expect(onDry).toHaveBeenCalledTimes(1);
    expect(g.sealed.size).toBe(0);
    run(8);
    expect(g.flags.has(GARDEN_OPEN)).toBe(true);
    fight.onRespawn();
    run(K.hatchLimit);
    expect(said).toHaveLength(2);
    expect(g.sealed.size).toBe(0);
  });

  /** the return won with the player at `at` */
  function won(at: readonly number[] = [120, TENDING_DECK, -135]) {
    const s = session();
    s.fight.stage();
    s.enter([120, TENDING_DECK, -135]);
    s.run(1);
    s.g.player.pos.set(at[0]!, at[1]!, at[2]!);
    for (const robot of s.robots) robot.dead = true;
    const marker = () => s.objective.mock.lastCall?.[0] as Vector3 | null | undefined;
    return { ...s, marker };
  }
  const DOOR_LINE = "Pipe's empty. Door's open. Inside, quick, before the heat gets out.";

  it('cuts to the garden door as SPARK opens it, wherever you stand, and marks it until you go through', () => {
    for (const at of [[100, BASIN_ICE, -110], [76, TENDING_DECK - 5, -113], [120, TENDING_DECK, -135]]) {
      const { g, said, run, marker, enter, fight } = won(at);
      run(K.settle - 0.3);
      expect(g.guide.busy).toBe(false);
      run(0.6 + T.guided.cutAfter + 1.4);
      expect(said.at(-1)).toBe(DOOR_LINE);
      const { shot } = g.guide.frame;
      expect(shot!.eye.z).toBeLessThan(-85);
      expect(shot!.at.z).toBeCloseTo(-84, 0);
      expect(g.flags.has(GARDEN_OPEN)).toBe(true);
      expect(g.spark.position.distanceTo(new Vector3(GARDEN_PORTAL.x, TENDING_DECK + 2, -86))).toBeLessThan(2); // he is in the shot, at the door
      expect(marker()).toBeUndefined();
      run(6);
      expect(g.guide.busy).toBe(false);
      expect(marker()!.x).toBe(GARDEN_PORTAL.x);
      expect(fight.placeSpark(0.1)).toBe(true); // waiting for you there
      enter([100, TENDING_DECK, -88]);
      expect(fight.placeSpark(0.1)).toBe(false);
      enter([100, TENDING_DECK, -81], 'garden-airlock');
      expect(marker()).toBeNull();
      enter([100, TENDING_DECK, -90]);
      run(1);
      expect(marker()).toBeNull();
      expect(said.filter((l) => l === DOOR_LINE)).toHaveLength(1);
    }
  });

  it('skips to an open, marked door', () => {
    const { g, run, input, marker, said } = won();
    run(K.settle + 0.3);
    expect(g.dialogue.cut).toHaveBeenCalledWith(HARVESTER_INTRO); // or its warning would hold the door's line up past the skip
    input.hold = true; run(T.guided.skipHold + 0.3); input.hold = false;
    run(0.2);
    expect(g.guide.busy).toBe(false);
    expect(g.flags.has(GARDEN_OPEN)).toBe(true);
    expect(marker()).toBeInstanceOf(Vector3);
    run(12);
    expect(said.filter((l) => l === DOOR_LINE)).toHaveLength(1);
  });

  it('waits for a player who went down with the last robot, or while anything still hunts them', () => {
    const { g, run, robots, marker, fight } = won();
    g.player.dead = true;
    run(K.settle + 1);
    expect(g.guide.busy).toBe(false);
    g.player.dead = false;
    fight.onRespawn();
    const stray = g.spawnEnemy('crawler', g.player.pos);
    stray.alerted = true;
    run(1);
    expect(g.guide.busy).toBe(false);
    stray.dead = true;
    run(0.2);
    expect(g.guide.busy).toBe(true);
    run(2);
    fight.onRespawn(); // Restart Checkpoint in the middle of it
    run(0.2);
    expect(marker()).toBeUndefined();
    run(8);
    expect(marker()).toBeInstanceOf(Vector3);
    expect(robots.every(({ dead }) => dead)).toBe(true);
    fight.onRespawn();
    run(1);
    expect(marker()).toBeInstanceOf(Vector3);
    expect(g.guide.busy).toBe(false);
  });

  it('clears the checkpoint on a restart and leaves the dead down', () => {
    const { fight, robots, g, enter } = session();
    fight.stage();
    enter([120, TENDING_DECK, -135]);
    robots[0].dead = true;
    g.player.pos.set(...RETURN_CHECKPOINT);
    for (const robot of robots) robot.pos.set(...RETURN_CHECKPOINT);
    fight.onRespawn();
    expect(fight.left()).toHaveLength(11);
    // The rest of the waiting robots are nowhere near the checkpoint.
    for (const robot of robots.slice(1).filter(({ hold }) => !hold)) expect(robot.pos.distanceTo(g.player.pos)).toBeGreaterThan(4);
  });

  it('puts a robot back in play when it has stopped out of reach', () => {
    const { fight, robots, enter, run } = session();
    fight.stage();
    enter([120, TENDING_DECK, -135]);
    const crawler = robots.find(({ type }) => type === 'crawler')!, stuck = crawler.pos.clone();
    crawler.sees = false;
    run(K.idleLimit + 1.5);
    expect(crawler.pos.distanceTo(stuck)).toBeGreaterThan(3);
  });
});

describe('Tower Hall return build', () => {
  let physics: Physics, b: LevelBuilder;
  beforeAll(async () => {
    physics = new Physics();
    await physics.init();
    const method = () => {};
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method, measureText: () => ({ width: 0 }) }) }) });
    b = new LevelBuilder(physics);
    hydroponics.build(b);
    freezeBasin(physics, hallSlab(BASIN, BASIN_ICE, 0.6));
    physics.step();
    vi.unstubAllGlobals();
  });

  it('hides every waiting robot from outside both deck doors', () => {
    const outside = [
      ...[168, 160, 154, 150, 147, 144.5].flatMap((x) => [-111.2, -110, -108.8].map((z) => new Vector3(x, TENDING_DECK + 1.62, z))),
      ...LANE_ROUTE.slice(0, 4).map(([x, y, z]) => new Vector3(x, y + 1.62, z)),
      ...[65.9, 68.1].map((x) => new Vector3(x, TENDING_DECK + 1.62, -90.4)),
    ];
    const chests = [
      ...RETURN_POSTS.flatMap(({ swarms, crawlers }) => [...swarms.map((p) => new Vector3(...p)), ...crawlers.map(([x, y, z]) => new Vector3(x, y + 0.4, z))]),
      ...returnPatrols.map(([start]) => new Vector3(...towerGrips.grips[start]).add(new Vector3(0, -T.harvester.hang, 0))),
    ];
    for (const eye of outside) for (const chest of chests) {
      expect(physics.los(eye, chest), `${eye.toArray()} sees ${chest.toArray()}`).toBe(false);
    }
  });

  it('gives ground robots a clear line along every leg of the iced hall', () => {
    for (const path of towerPaths(true)) for (let i = 1; i < path.length; i++) {
      const [a, c] = [new Vector3(...path[i - 1]), new Vector3(...path[i])];
      expect(clearFooting(physics, a, c), `${a.toArray()} to ${c.toArray()}`).toBe(true);
      expect(clearFooting(physics, c, a), `${c.toArray()} to ${a.toArray()}`).toBe(true);
    }
  });

  it('backs both return-channel walls with collision up to the basin and alcove openings', () => {
    const [, flatWest, flatEast] = CHANNEL_X;
    for (const x of [69, 74, 86, 90, 97.8, 102.2, 110, 120, 127.2, 130.8, 134, 138]) {
      const rampRise = Math.max(0, flatWest - x, x - flatEast) * 3 / 8;
      const origin = new Vector3(x, CHANNEL_FLOOR + Math.min(rampRise + 0.5, 2.55), CHANNEL_Z);
      for (const side of [-1, 1]) {
        const hit = physics.ray(origin, new Vector3(0, 0, side), 2.1, Q_WORLD);
        expect(hit?.point.z, `at x=${x}, side=${side}`).toBeCloseTo(CHANNEL_Z + side * 2, 1);
      }
    }
    expect(physics.los(new Vector3(100, CHANNEL_FLOOR + 1, CHANNEL_Z), new Vector3(100, CHANNEL_FLOOR + 1, -117))).toBe(true);
    expect(physics.los(new Vector3(129, CHANNEL_FLOOR + 1, CHANNEL_Z), new Vector3(129, CHANNEL_FLOOR + 1, -127))).toBe(true);
  });

  it('holds the player on the tending deck and bridge until they jump', () => {
    for (const [from, to] of [
      [[64, -115], [60.5, -115]], [[64, -115], [68, -115]],
      [[103, -135], [103, -138.5]], [[110, -135], [110, -131]],
      [[139, -105], [139, -101.9]], [[100, -105.2], [97, -105.2]],
    ]) {
      const at = ([x, z]: number[], height: number) => new Vector3(x, TENDING_DECK + height, z);
      expect(physics.traversalClear(at(from, 0.03), at(to, 0.03)), `walking from ${from} to ${to}`).toBe(false);
      expect(physics.traversalClear(at(from, T.player.jumpHeight), at(to, T.player.jumpHeight)),
        `jumping from ${from} to ${to}`).toBe(true);
    }
  });

  it('cuts a real doorway behind the garden hatch, into the airlock', () => {
    const door = b.data.doors.find(({ id }) => id === GARDEN_DOOR)!;
    expect(door.openOn).toBe(GARDEN_OPEN);
    const { x, w, sill, top } = GARDEN_PORTAL;
    for (const dx of [-w / 2 + 0.1, 0, w / 2 - 0.1]) for (const y of [sill + 0.1, (sill + top) / 2, top - 0.1]) {
      const hit = physics.ray(new Vector3(x + dx, y, -86), new Vector3(0, 0, 1), 20, Q_WORLD);
      expect(hit?.point.z, `through the doorway at ${dx}, ${y}`).toBeCloseTo(AIRLOCK_SOUTH, 1);
    }
    // The hatch fits through the wall on its way back, and covers the opening when shut.
    expect(door.size[0]).toBeLessThan(w);
    expect(door.pos[1] + door.size[1] / 2).toBeGreaterThan(top - 0.1);
  });
});

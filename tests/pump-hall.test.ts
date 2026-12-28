import { Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { EmitterDef } from '../src/audio/emitters';
import type { Game } from '../src/game/game';
import { T } from '../src/tuning';
import { GALLERY_ENTRY, LOWER_CHECKPOINT, PIPE_MOUTHS, PUMP_FLOOR, PUMP_HALL, PUMP_ICE, RIM_CRAWLERS, UPPER_CHECKPOINT } from '../src/levels/hydroponics/pump-layout';
import { pumpHallBeats } from '../src/levels/hydroponics/pump-script';
import { DRAIN_OPEN, PUMP_FIGHT_CLEAR, ringValves, SUPPLY_SHUT } from '../src/levels/hydroponics/ring-valves';

// The pipe's blank, its steam and its collider need a real scene. Here only when it goes matters.
vi.mock('../src/levels/hydroponics/pipe-port', () => ({
  PipePort: class { out = new Vector3(1, 0, 0); lurk = vi.fn(); update = vi.fn(); warn(then: () => void) { then(); } },
}));

/** What the ice does is ice-fall.test.ts's business: here only who sets it off, and when. */
const fall = { state: 'whole', seen: false };
vi.mock('../src/levels/hydroponics/ice-fall', () => ({
  onIce: (at: { onIce?: boolean }) => at.onIce === true,
  IceFall: class {
    middle = new Vector3(166.5, 14.8, -56);
    get state() { return fall.state; }
    allows(id: string) { return id !== 'pump-hall-ice-panel'; }
    watched() { return fall.seen; }
    start() { fall.state = 'cracking'; }
    update() { if (fall.state === 'cracking') fall.state = 'gone'; }
  },
}));

function encounter() {
  fall.state = 'whole'; fall.seen = false;
  const flags = new Set<string>();
  const player = { pos: new Vector3(...UPPER_CHECKPOINT), dead: false, grounded: true };
  const checkpoint = { pos: player.pos.clone(), yaw: Math.PI };
  const dialogue = { gardenDoor: vi.fn(), pumpEntry: vi.fn(), pumpRattle: vi.fn() };
  const timers: { delay: number; run: () => void }[] = [];
  const sounds: EmitterDef[] = [];
  const robots: { dead: boolean; hold: boolean; cue: object | null; pos: Vector3; alert: () => void; warp: (pos: Vector3) => void }[] = [];
  const spawnEnemy = vi.fn((_kind: string, pos: Vector3) => {
    const unit = { dead: false, hold: false, pos: pos.clone(), alert: vi.fn(), emerge: vi.fn(), stowed: false, cue: null, chest: pos.clone(), warp(to: Vector3) { unit.pos.copy(to); } };
    robots.push(unit);
    return unit;
  });
  const g = {
    flags, player, checkpoint, spawnEnemy, zone: { id: 'header-stair' }, fracts: [], enemies: [], physics: {}, time: { now: 0 },
    level: { sounds }, handGear: { turned: vi.fn(() => 0) },
    after: (delay: number, run: () => void) => timers.push({ delay, run }),
    emit: (id: string) => {
      if (flags.has(id)) return;
      flags.add(id);
      if (pump.onEmit(id) === false) flags.delete(id);
    },
  };
  const pump = pumpHallBeats(g as unknown as Game, dialogue);
  /** let game time pass, a tenth at a time */
  const wait = (seconds: number) => { for (let t = 0; t < seconds; t += 0.1) { g.time.now += 0.1; pump.update(0.1); } };
  return { g, pump, dialogue, robots, timers, spawnEnemy, wait, eels: () => robots.slice(RIM_CRAWLERS.length) };
}

describe('Pump Hall progression', () => {
  it('keeps the rim populated from load and uses the low checkpoint for a gallery arrival', () => {
    const { g, pump, dialogue, robots } = encounter();
    expect(robots).toHaveLength(RIM_CRAWLERS.length);
    expect(robots.every((unit) => unit.hold)).toBe(true);
    pump.update(0);
    g.emit(SUPPLY_SHUT);
    expect(ringValves(g.flags).supplyShut).toBe(false);
    g.zone.id = PUMP_HALL;
    g.player.pos.set(...GALLERY_ENTRY);
    pump.update(0);
    expect(g.checkpoint.pos.toArray()).toEqual(LOWER_CHECKPOINT);
    expect(robots.every((unit) => unit.hold)).toBe(true);
    g.player.pos.set(160, GALLERY_ENTRY[1], -51);
    pump.update(0);
    expect(robots.every((unit) => !unit.hold)).toBe(true);
    expect(dialogue.pumpEntry).toHaveBeenCalledOnce();
  });

  it.each([false, true])('latches once and preserves the stages on respawn (drain first: %s)', (drainFirst) => {
    const { g, pump, dialogue, robots, timers, spawnEnemy, wait, eels } = encounter();
    if (drainFirst) g.emit(DRAIN_OPEN);
    g.zone.id = PUMP_HALL;
    pump.update(0);
    const water = g.level.sounds[0].water!;
    const supplyFlow = water.rush;
    expect(supplyFlow).toBeGreaterThan(0);
    g.handGear.turned.mockReturnValue(0.9);
    pump.update(0);
    expect(water.rush).toBeLessThan(supplyFlow);
    expect(water.hiss).toBeGreaterThan(0.85);
    g.handGear.turned.mockReturnValue(0);
    pump.update(0);
    expect(water).toEqual({ rush: supplyFlow, hiss: 0 });

    expect(pump.fractAllowed(PUMP_ICE)).toBe(false);
    g.emit(SUPPLY_SHUT);
    expect(ringValves(g.flags)).toEqual({ supplyShut: true, drainOpen: drainFirst, bothTurned: drainFirst });
    const waiting = timers.length;
    pump.onRespawn();
    g.emit(SUPPLY_SHUT);
    pump.update(0);
    expect(water).toEqual({ rush: 0, hiss: 0 });
    expect(timers).toHaveLength(waiting);
    timers.splice(0).forEach(({ run }) => run());
    expect(dialogue.pumpRattle).toHaveBeenCalledOnce();

    // One Eel, and the others hold back while the ice still stands for it to cross.
    wait(T.pumpHall.firstPipe + 0.2);
    expect(eels()).toHaveLength(1);
    expect(fall.state).toBe('whole');
    robots.forEach((unit) => { unit.dead = true; });
    pump.update(0);
    expect(g.flags.has(PUMP_FIGHT_CLEAR)).toBe(false);
    wait(T.pumpHall.longestWait - 0.5);
    expect(eels()).toHaveLength(1);
    pump.onRespawn();
    wait(1 + T.pumpHall.pipeSpacing);
    expect(eels()).toHaveLength(PIPE_MOUTHS.length);
    expect(spawnEnemy.mock.calls.filter(([kind]) => kind === 'eel')).toHaveLength(PIPE_MOUTHS.length);
    wait(20);
    expect(eels()).toHaveLength(PIPE_MOUTHS.length);
    expect(g.flags.has(PUMP_FIGHT_CLEAR)).toBe(false);
    robots.forEach((unit) => { unit.dead = true; });
    pump.update(0);
    pump.update(0);
    expect(g.flags.has(PUMP_FIGHT_CLEAR)).toBe(true);
    expect(pump.quiet()).toBe(true);

    if (!drainFirst) g.emit(DRAIN_OPEN);
    pump.onRespawn();
    expect(ringValves(g.flags).bothTurned).toBe(true);
    expect(g.flags.has(PUMP_FIGHT_CLEAR)).toBe(true);
  });

  it('gives way under the player at any time, and sends the next Eels on once it has', () => {
    const { g, pump, wait, eels } = encounter();
    g.zone.id = PUMP_HALL;
    g.player.pos.set(166, PUMP_FLOOR, -56);
    pump.update(0);
    expect(fall.state).toBe('whole'); // beside it
    Object.assign(g.player.pos, { onIce: true });
    g.player.grounded = false; pump.update(0);
    expect(fall.state).toBe('whole'); // over it
    g.player.grounded = true; g.player.dead = true; pump.update(0);
    expect(fall.state).toBe('whole');
    g.player.dead = false; pump.update(0);
    expect(fall.state).toBe('gone');
    g.emit(SUPPLY_SHUT);
    wait(T.pumpHall.firstPipe + T.pumpHall.pipeSpacing * 2 + 0.5);
    expect(eels()).toHaveLength(PIPE_MOUTHS.length);
    expect(eels()[0]!.cue).toBeNull(); // nothing left for it to act out
  });

  it('has the first Eel wait to be seen before it crosses', () => {
    const { g, pump, wait, eels } = encounter();
    g.zone.id = PUMP_HALL;
    pump.update(0); g.emit(SUPPLY_SHUT);
    wait(T.pumpHall.firstPipe + 6);
    const eel = eels()[0]!;
    expect(eel.cue).toMatchObject({ act: 'loom' });
    g.player.dead = true; pump.onRespawn(); g.player.dead = false;
    expect(eel.cue).toMatchObject({ act: 'loom' });
    fall.seen = true; wait(0.2);
    expect(eel.cue).toMatchObject({ act: 'charge' });
    expect(fall.state).toBe('whole');
  });
});

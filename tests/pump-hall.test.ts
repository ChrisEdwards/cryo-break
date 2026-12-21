import { Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { EmitterDef } from '../src/audio/emitters';
import type { Game } from '../src/game/game';
import { GALLERY_ENTRY, LOWER_CHECKPOINT, PIPE_MOUTHS, PUMP_HALL, PUMP_ICE, RIM_CRAWLERS, UPPER_CHECKPOINT } from '../src/levels/hydroponics/pump-layout';
import { pumpHallBeats } from '../src/levels/hydroponics/pump-script';
import { DRAIN_OPEN, PUMP_FIGHT_CLEAR, ringValves, SUPPLY_SHUT } from '../src/levels/hydroponics/ring-valves';

// The pipe's blank, its steam and its collider need a real scene. Here only when it goes matters.
vi.mock('../src/levels/hydroponics/pipe-port', () => ({
  PipePort: class { out = new Vector3(1, 0, 0); lurk = vi.fn(); update = vi.fn(); warn(then: () => void) { then(); } },
}));

function encounter() {
  const ice = { def: { id: PUMP_ICE }, mesh: { position: new Vector3() }, broken: false };
  const flags = new Set<string>();
  const player = { pos: new Vector3(...UPPER_CHECKPOINT) };
  const checkpoint = { pos: player.pos.clone(), yaw: Math.PI };
  const dialogue = { gardenDoor: vi.fn(), pumpEntry: vi.fn(), pumpRattle: vi.fn() };
  const timers: { delay: number; run: () => void }[] = [];
  const sounds: EmitterDef[] = [];
  const robots: { dead: boolean; hold: boolean; pos: Vector3; alert: () => void; warp: (pos: Vector3) => void }[] = [];
  const spawnEnemy = vi.fn((_kind: string, pos: Vector3) => {
    const unit = { dead: false, hold: false, pos: pos.clone(), alert: vi.fn(), emerge: vi.fn(), stowed: false, warp(to: Vector3) { unit.pos.copy(to); } };
    robots.push(unit);
    return unit;
  });
  const g = {
    flags, player, checkpoint, spawnEnemy, zone: { id: 'header-stair' }, fracts: [ice], physics: {},
    level: { sounds }, handGear: { turned: vi.fn(() => 0) },
    after: (delay: number, run: () => void) => timers.push({ delay, run }),
    hitFract: () => { ice.broken = true; },
    emit: (id: string) => {
      if (flags.has(id)) return;
      flags.add(id);
      if (pump.onEmit(id) === false) flags.delete(id);
    },
  };
  const pump = pumpHallBeats(g as unknown as Game, dialogue);
  return { g, pump, dialogue, ice, robots, timers, spawnEnemy };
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
    const { g, pump, dialogue, ice, robots, timers, spawnEnemy } = encounter();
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
    expect(timers).toHaveLength(2 + PIPE_MOUTHS.length);
    expect(ice.broken).toBe(false);
    pump.onRespawn();
    g.emit(SUPPLY_SHUT);
    pump.update(0);
    expect(water).toEqual({ rush: 0, hiss: 0 });
    expect(timers).toHaveLength(2 + PIPE_MOUTHS.length);

    const [warning, first, ...pipes] = timers.sort((a, b) => a.delay - b.delay);
    warning.run();
    expect(dialogue.pumpRattle).toHaveBeenCalledOnce();
    expect(ice.broken).toBe(false);
    first.run();
    expect(ice.broken).toBe(true);
    expect(robots).toHaveLength(RIM_CRAWLERS.length);
    robots.forEach((unit) => { unit.dead = true; });
    pump.update(0);
    expect(g.flags.has(PUMP_FIGHT_CLEAR)).toBe(false);

    pump.onRespawn();
    pipes.forEach(({ run }) => run());
    expect(spawnEnemy).toHaveBeenCalledTimes(RIM_CRAWLERS.length + PIPE_MOUTHS.length);
    expect(spawnEnemy.mock.calls.filter(([kind]) => kind === 'eel')).toHaveLength(PIPE_MOUTHS.length);
    pump.update(0);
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
    expect(ice.broken).toBe(true);
  });
});

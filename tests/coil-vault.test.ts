import { Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { EmitterDef } from '../src/audio/emitters';
import { Dialogue } from '../src/game/dialogue';
import type { Game } from '../src/game/game';
import { COIL_FIGHT_CLEAR, COIL_HIGH_CHECKPOINT, COIL_VAULT, RACKS } from '../src/levels/hydroponics/coil-layout';
import { coilBeats } from '../src/levels/hydroponics/coil-script';
import { COIL_OPEN, GALLERY } from '../src/levels/hydroponics/gallery-layout';
import { valveAnnouncements, wayBackMarker } from '../src/levels/hydroponics/ring-dialogue';
import { DRAIN_OPEN, PUMP_FIGHT_CLEAR, ringValves, SUPPLY_SHUT } from '../src/levels/hydroponics/ring-valves';
import { JACKET_LANE } from '../src/levels/hydroponics/jacket-layout';
import { HEADER, PUMP_HALL } from '../src/levels/hydroponics/pump-layout';
import { TOWER_RETURN_CLEAR } from '../src/levels/hydroponics/tower-layout';
import { T } from '../src/tuning';

describe('Coil Vault progression', () => {
  it('keeps the open drain, runoff, high arrival checkpoint and actual fight clearance across respawns', () => {
    const flags = new Set<string>();
    const pos = new Vector3(...COIL_HIGH_CHECKPOINT);
    const sounds: EmitterDef[] = [];
    const g = {
      flags, time: { now: 0 }, zone: { id: GALLERY }, player: { pos, dead: false },
      checkpoint: { pos: new Vector3(), yaw: 0 }, physics: {}, level: { sounds },
      handGear: { turned: vi.fn(() => 0) },
      fx: { addTrauma: vi.fn() },
      spawnEnemy: vi.fn((_kind: string, at: Vector3) => ({
        pos: at.clone(), dead: false, suspended: false, hold: false, warp: vi.fn(),
      })),
      say: vi.fn(), emit(id: string) {
        if (flags.has(id)) return;
        flags.add(id);
        if (id !== COIL_OPEN && coil.onEmit(id) === false) flags.delete(id);
      },
    };
    const coil = coilBeats(g as unknown as Game);
    const roster = g.spawnEnemy.mock.results.map(({ value }) => value);
    expect(flags.has(COIL_OPEN)).toBe(true);
    expect(roster).toHaveLength(RACKS.length);
    expect(roster.every(({ suspended, hold }) => suspended && hold)).toBe(true);
    g.emit(DRAIN_OPEN);
    expect(ringValves(flags).drainOpen).toBe(false);

    g.zone.id = COIL_VAULT;
    coil.update();
    const water = sounds[0].water!;
    expect(water).toEqual({ rush: 0, hiss: 0 });
    expect(g.checkpoint.pos.toArray()).toEqual(COIL_HIGH_CHECKPOINT);
    g.handGear.turned.mockReturnValue(0.5);
    coil.update();
    expect(water.rush).toBeGreaterThan(0);
    expect(water.rush).toBeLessThan(1);
    g.emit(DRAIN_OPEN);
    g.time.now += T.coilVault.drainSurge / 2;
    g.emit(DRAIN_OPEN); // another interaction must not restart the surge
    expect(ringValves(flags).drainOpen).toBe(true);
    expect(coil.quiet()).toBe(false);
    coil.onRespawn();
    coil.update();
    expect(sounds).toHaveLength(1);
    expect(water).toEqual({ rush: 1, hiss: 0 });

    for (const robot of roster.slice(0, -1)) robot.dead = true;
    coil.update();
    expect(flags.has(COIL_FIGHT_CLEAR)).toBe(false);
    roster[roster.length - 1].dead = true;
    g.time.now = T.coilVault.drainSettle;
    coil.update();
    coil.onRespawn();
    expect(flags.has(COIL_FIGHT_CLEAR)).toBe(true);
    expect(coil.quiet()).toBe(true);
    expect(g.level.sounds).toHaveLength(1);
    // The pumps still feed the main, so it keeps pouring. Shutting the supply leaves only the runoff.
    expect(water).toEqual({ rush: T.coilVault.drainFed, hiss: 0 });
    flags.add(SUPPLY_SHUT);
    coil.update();
    expect(water).toEqual({ rush: T.coilVault.drainRunoff, hiss: 0 });
    expect(g.checkpoint.pos.toArray()).toEqual(COIL_HIGH_CHECKPOINT);
    g.emit(TOWER_RETURN_CLEAR);
    expect(sounds).toHaveLength(0);
  });
});

describe('Ring valve announcements', () => {
  function session() {
    const said: string[] = [];
    const dialogue = new Dialogue({
      start: ({ text }) => { said.push(text); return false; },
      end: () => {},
      voiceBusy: () => false,
    });
    const flags = new Set<string>();
    const g = {
      flags, zone: undefined as { id: string } | undefined, player: { dead: false }, guide: { frame: { owns: false } },
      say: dialogue.say.bind(dialogue), dialogue, emit: (id: string) => { flags.add(id); },
    };
    const room = { quiet: true };
    const update = valveAnnouncements(g as unknown as Game, () => room.quiet);
    function step(seconds: number) {
      for (let t = 0; t < seconds; t += 0.05) { update(); dialogue.update(0.05); }
    }
    return { said, room, flags, g, dialogue, update, step };
  }

  it.each([
    [SUPPLY_SHUT, PUMP_FIGHT_CLEAR, DRAIN_OPEN, COIL_FIGHT_CLEAR, 'One down. Coil vault next.'],
    [DRAIN_OPEN, COIL_FIGHT_CLEAR, SUPPLY_SHUT, PUMP_FIGHT_CLEAR, 'One down. Pump hall next.'],
  ])('waits for each fight and sends the correct next objective with %s first', (first, firstFight, second, secondFight, firstLine) => {
    const { said, flags, room, g, step } = session();
    flags.add(first);
    step(5);
    expect(said).toEqual([]);
    room.quiet = false;
    flags.add(firstFight);
    step(5);
    expect(said).toEqual([]);
    room.quiet = true;
    step(5);
    expect(said).toEqual([firstLine]);

    flags.add(second);
    step(5);
    expect(said).toEqual([firstLine]);
    flags.add(secondFight);
    g.player.dead = true;
    step(5);
    expect(said).toEqual([firstLine]);
    g.player.dead = false;
    g.guide.frame.owns = true;
    step(5);
    expect(said).toEqual([firstLine]);
    g.guide.frame.owns = false;
    step(12);
    expect(said).toEqual([firstLine, "That's both. Back to the tower hall."]);
  });

  it('says the way on again when the player died while hearing it, and only then', () => {
    const { said, flags, g, step } = session();
    flags.add(DRAIN_OPEN).add(COIL_FIGHT_CLEAR);
    step(1);
    expect(said).toEqual(['One down. Pump hall next.']);
    g.player.dead = true;
    step(2);
    g.player.dead = false;
    step(12);
    expect(said).toEqual(['One down. Pump hall next.', 'One down. Pump hall next.']);
    g.player.dead = true;
    step(2);
    g.player.dead = false;
    step(12);
    expect(said).toHaveLength(2);
  });

  const UP = "That's both. Don't go back, go up. Top door's a shortcut to the tower hall.";
  const BACK = "That's both. Back to the tower hall.";
  const bothDone = (flags: Set<string>) => { for (const id of [SUPPLY_SHUT, PUMP_FIGHT_CLEAR, DRAIN_OPEN, COIL_FIGHT_CLEAR]) flags.add(id); };

  it.each([
    ['up, from the vault, to a player who has not seen the lane', COIL_VAULT, false, UP],
    ['back, from the vault, to a player who came by the lane', COIL_VAULT, true, BACK],
    ['back, from the Pump Hall', PUMP_HALL, false, BACK],
  ])('sends you %s', (_name, zone, seenLane, line) => {
    const { said, flags, g, step } = session();
    g.zone = { id: zone };
    if (seenLane) flags.add('zone:' + JACKET_LANE);
    bothDone(flags);
    step(12);
    expect(said).toEqual([line]);
  });

  it('finishes the shortcut line for a player already going through that door', () => {
    const { said, flags, g, dialogue, step } = session();
    g.zone = { id: COIL_VAULT };
    bothDone(flags);
    step(1);
    expect(said).toEqual([UP]);
    g.zone = { id: JACKET_LANE };
    flags.add('zone:' + JACKET_LANE);
    step(2);
    expect(dialogue.current?.text).toBe(UP);
    step(12);
    expect(said).toEqual([UP]);
  });

  it('marks the door to the Tower Hall from when he speaks until you are through it', () => {
    const { flags, g, step } = session();
    const objective = vi.fn();
    const marker = wayBackMarker(Object.assign(g, { hud: { objective } }) as unknown as Game);
    const go = (id: string) => { g.zone = { id }; marker.update(); };
    go(COIL_VAULT);
    bothDone(flags);
    marker.update();
    expect(objective).not.toHaveBeenCalled();
    step(1);
    marker.update();
    marker.update();
    expect(objective).toHaveBeenCalledTimes(1);
    expect(objective.mock.lastCall?.[2]).toBe('TOWER HALL');
    // The long way round: nothing in the gallery, then the Pump Hall's own door.
    go(GALLERY);
    expect(objective.mock.lastCall?.[0]).toBeNull();
    go(PUMP_HALL);
    expect(objective.mock.lastCall?.[0]?.x).toBe(170);
    go(HEADER);
    expect(objective.mock.lastCall?.[0]).toBeNull();
    go(PUMP_HALL);
    expect(objective).toHaveBeenCalledTimes(4);
  });

  it('drops a queued first-valve instruction when both are now turned', () => {
    const { said, flags, dialogue, update, step } = session();
    flags.add(SUPPLY_SHUT).add(PUMP_FIGHT_CLEAR);
    update();
    expect(dialogue.queue).toHaveLength(1);
    flags.add(DRAIN_OPEN);
    step(5);
    expect(said).toEqual([]);
    flags.add(COIL_FIGHT_CLEAR);
    step(8);
    expect(said).toEqual(["That's both. Back to the tower hall."]);
  });
});

import { Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Dialogue } from '../src/game/dialogue';
import type { Game } from '../src/game/game';
import { COIL_FIGHT_CLEAR, COIL_HIGH_CHECKPOINT, COIL_VAULT, RACKS } from '../src/levels/hydroponics/coil-layout';
import { coilBeats } from '../src/levels/hydroponics/coil-script';
import { COIL_OPEN, GALLERY } from '../src/levels/hydroponics/gallery-layout';
import { valveAnnouncements } from '../src/levels/hydroponics/ring-dialogue';
import { DRAIN_OPEN, PUMP_FIGHT_CLEAR, ringValves, SUPPLY_SHUT } from '../src/levels/hydroponics/ring-valves';
import { T } from '../src/tuning';

describe('Coil Vault progression', () => {
  it('keeps the open drain, runoff, high arrival checkpoint and actual fight clearance across respawns', () => {
    const flags = new Set<string>();
    const pos = new Vector3(...COIL_HIGH_CHECKPOINT);
    const g = {
      flags, time: { now: 0 }, zone: { id: GALLERY }, player: { pos, dead: false },
      checkpoint: { pos: new Vector3(), yaw: 0 }, physics: {}, level: { sounds: [] },
      spawnEnemy: vi.fn((_kind: string, at: Vector3) => ({
        pos: at.clone(), dead: false, suspended: false, hold: false, teachCryo: true, warp: vi.fn(),
      })),
      after: vi.fn(), say: vi.fn(), emit(id: string) {
        if (flags.has(id)) return;
        flags.add(id);
        if (id === DRAIN_OPEN && coil.onEmit(id) === false) flags.delete(id);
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
    expect(g.checkpoint.pos.toArray()).toEqual(COIL_HIGH_CHECKPOINT);
    g.emit(DRAIN_OPEN);
    g.emit(DRAIN_OPEN);
    expect(ringValves(flags).drainOpen).toBe(true);
    expect(g.after).toHaveBeenCalledOnce();
    expect(coil.quiet()).toBe(false);
    coil.onRespawn();
    g.after.mock.calls[0][1]();
    expect(g.level.sounds).toEqual([expect.objectContaining({ kind: 'trickle' })]);

    for (const robot of roster.slice(0, -1)) robot.dead = true;
    coil.update();
    expect(flags.has(COIL_FIGHT_CLEAR)).toBe(false);
    roster[roster.length - 1].dead = true;
    g.time.now += T.coilVault.drainLead;
    coil.update();
    coil.onRespawn();
    expect(flags.has(COIL_FIGHT_CLEAR)).toBe(true);
    expect(coil.quiet()).toBe(true);
    expect(g.level.sounds).toHaveLength(1);
    expect(g.checkpoint.pos.toArray()).toEqual(COIL_HIGH_CHECKPOINT);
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
      flags, player: { dead: false }, guide: { frame: { owns: false } },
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

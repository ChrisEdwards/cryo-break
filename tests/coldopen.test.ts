import { describe, expect, it, vi } from 'vitest';
import { Group, Vector3 } from 'three';
import { Restraint } from '../src/game/control';
import { Dialogue } from '../src/game/dialogue';
import { Guide } from '../src/game/guided';
import type { Game } from '../src/game/game';
import { ColdOpen } from '../src/levels/wake-cycle/coldopen';
import { WakeCycle } from '../src/levels/wake-cycle/script';
import { PodState } from '../src/render/podscreen';

vi.mock('../src/levels/wake-cycle/yourpod', () => ({
  YourPod: class {
    readonly feed = { s: new PodState() };
    readonly pivot = new Group();
    tilt = 0;
    lapOpen = 0;
    update() {}
    strain() {}
    eye(out: Vector3) { return out.set(0, 2, 0); }
    point(rel: Vector3) { return rel; }
  },
}));

/** The bay's own air, and what the opening last asked for. */
const bay = { id: 'A', fog: 0x0c1222, fogDensity: 0.012 };
const air = () => { const zone = { ...bay }, asked = { ...bay }; return { asked, level: { zones: [zone] }, zone, zoneAtmosphere: (z: typeof bay) => void Object.assign(asked, z) }; };

describe('Wake Cycle opening encounter', () => {
  it('moves SPARK clear of the rising pod and holds the restraint through the wrench recording', () => {
    let speaking = true;
    const tutorial = 'It freezes whatever it hits.';
    const dialogue = new Dialogue({
      start: (line) => line.text.endsWith(tutorial),
      end: () => {},
      voiceBusy: () => speaking,
    });
    const g = {
      ...air(), dialogue, say: dialogue.say.bind(dialogue),
      input: { firePressed: false, hit: () => false },
      hud: { prompt: () => {}, setFrost: () => {} },
      fx: { addTrauma: () => {}, frostCloud: () => {} },
      started: true, flags: new Set<string>(), restraint: new Restraint(),
      player: { pitch: 0 }, stationHeat: { t: 0 }, time: { real: 0 }, spark: new Group(),
    };
    const opening = new ColdOpen(g as unknown as Game);
    const step = () => { opening.placeSpark(); opening.update(0.05); dialogue.update(0.05); };
    opening.start();
    opening.placeSpark(); opening.update(0.05);
    expect(g.asked.fogDensity).toBeGreaterThan(bay.fogDensity); // cold haze, for as long as you lie there
    const startingZ = g.spark.position.z;
    for (let i = 0; i < 700 && !dialogue.current?.text.endsWith(tutorial); i++) step();
    expect(dialogue.current?.text).toContain(tutorial);
    expect(dialogue.current?.text).not.toContain('WASD');

    for (let i = 0; i < 160; i++) step();
    expect(g.spark.position.z).toBeLessThan(startingZ - 0.7);
    expect(g.asked).toEqual(bay); // cleared as the capsule rose
    expect(g.restraint.allows('move')).toBe(false);
    expect(opening.glassAllowed()).toBe(false);
    expect(opening.pod.feed.s.restraintsReleased).toBe(false);

    speaking = false;
    for (let i = 0; i < 20; i++) step();
    expect(g.restraint.allows('move')).toBe(true);
    expect(opening.glassAllowed()).toBe(true);
    expect(opening.pod.feed.s.restraintsReleased).toBe(true);
    g.flags.add('awake');
    expect(opening.placeSpark()).toBe(false);
  });

  it('opens the encounter on HALCYON’s first words on the frame after wrench pickup', () => {
    const events: string[] = [];
    const dialogue = new Dialogue({
      start: (line) => { events.push(`${line.who}: ${line.text}`); return false; },
      end: () => {},
      voiceBusy: () => false,
    });
    const openingWasp = {
      dead: false, hold: true, vel: new Vector3(),
      release: () => events.push('release'), alert: () => events.push('alert'),
    };
    const g = { say: dialogue.say.bind(dialogue) };
    const level = new WakeCycle(g as unknown as Game);
    Object.assign(level, { openingWasp });
    level.onWeapon('wrench');
    expect(events).toEqual([]);
    expect(openingWasp.hold).toBe(true);
    dialogue.update(1 / 60);
    expect(events).toEqual(['halcyon: Hold still, Engineer. This will not hurt.', 'release', 'alert']);
    expect(openingWasp.hold).toBe(false);
    expect(openingWasp.vel.y).toBeLessThan(0);
  });

  it('holding Space through the cold open frees you upright, and SPARK still gives the wrench instructions', () => {
    const said: string[] = [];
    const dialogue = new Dialogue({ start: (line) => { said.push(line.text); return true; }, end: () => {}, voiceBusy: () => false });
    const guide = new Guide({ eye: () => ({ x: 0, y: 0, z: 0 }), view: () => ({ yaw: 0, pitch: 0 }), alive: () => true, say: () => {}, pending: () => 0, cut: () => {} });
    const fades: number[] = [];
    const g = {
      ...air(), dialogue, say: dialogue.say.bind(dialogue), guide,
      input: { firePressed: false, hit: () => false, down: () => false },
      hud: { prompt: () => {}, setFrost: () => {}, fade: (v: number) => fades.push(v), caption: () => {} },
      fx: { addTrauma: () => {}, frostCloud: () => {} },
      started: true, flags: new Set<string>(), restraint: new Restraint(), weapons: { owned: new Set<string>() },
      player: { pitch: 0, dead: false }, stationHeat: { t: 0 }, time: { real: 0, now: 0 }, spark: new Group(),
    };
    const level = new WakeCycle(g as unknown as Game);
    const opening = new ColdOpen(g as unknown as Game);
    Object.assign(level, { coldOpen: opening, stacks: { update() {} }, coldStorage: { update() {} }, atrium: { update() {} }, coreArray: { update() {} }, lift: { update() {} } });
    opening.start();
    const DT = 1 / 60;
    const step = (space: boolean) => { level.update(DT, DT); guide.update(DT, { dYaw: 0, dPitch: 0, skip: space }); dialogue.update(DT); };
    for (let i = 0; i < 120; i++) step(false);
    expect(guide.offered).toBe('coldopen');
    expect(g.restraint.allows('move')).toBe(false);
    for (let i = 0; i < 70; i++) step(true);
    expect(opening.phase).toBe('free');
    expect(g.asked).toEqual(bay); // skipping leaves no haze behind
    expect(opening.pod.tilt).toBe(0);
    expect(opening.glassAllowed()).toBe(true);
    expect(g.restraint.allows('move')).toBe(true);
    expect(fades).toContain(1); // the blink of black that hides the capsule snapping upright
    for (let i = 0; i < 120; i++) step(false);
    expect(fades.at(-1)).toBe(0);
    expect(guide.offered).toBe(null);
    expect(said.at(-1)).toContain('It freezes whatever it hits.');
  });
});

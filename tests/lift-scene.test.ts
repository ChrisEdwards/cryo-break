import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Restraint } from '../src/game/control';
import { Dialogue } from '../src/game/dialogue';
import { Guide } from '../src/game/guided';
import type { Game, Lamp } from '../src/game/game';
import { HATCH_X, HATCH_Z, type LiftCar, ROOF_Y } from '../src/levels/shared/liftcar';
import { STRANDED_Y } from '../src/levels/hydroponics/layout';
import { strandedLift, strandedRide } from '../src/levels/hydroponics/lift-script';
import { SPIRE } from '../src/levels/shared/spire-shaft';
import { T } from '../src/tuning';

const audio = vi.hoisted(() => ({ starting: null, music: 0, played: [] as string[], play(name: string) { audio.played.push(name); }, startMusic() { audio.music++; } }));
vi.mock('../src/audio', () => ({ audio }));

const DT = 1 / 30;

function rig(pace = 1, clip = 0) {
  audio.music = 0; audio.played = [];
  const said: { text: string; at: number; ended: number }[] = [];
  let clock = 0, spoken = 0;
  const dialogue = new Dialogue({
    start: (line) => { said.push({ text: line.text, at: clock, ended: 0 }); spoken = clock + clip; return clip > 0; },
    end: () => { said.at(-1)!.ended = clock; },
    voiceBusy: () => clock < spoken,
  });
  dialogue.pace = pace;
  const restraint = new Restraint(), look = { yaw: 0, pitch: 0 }, state = { alive: true };
  const say = dialogue.say.bind(dialogue);
  const guide = new Guide({ eye: () => ({ x: -1.66, y: STRANDED_Y + 1.6, z: SPIRE.z }), view: () => look, alive: () => state.alive,
    say: (group, lines) => { for (const { who, text, ...opts } of lines) say(who, text, { ...opts, group, priority: 'story', finish: true }); }, pending: (id) => dialogue.pending(id), cut: (id) => dialogue.cut(id) });
  const lamp = () => ({ pos: new THREE.Vector3(), def: { spot: { dir: [0, -1, 0], len: 4 } }, gain: 1, on: true }) as unknown as Lamp;
  const car = { car: new THREE.Group(), lamp: lamp(), beacons: [], drawScreen: () => {}, setHatch: vi.fn(), serviceLadder: () => ({}),
    local: (x: number, y: number, z: number) => new THREE.Vector3(x, STRANDED_Y + y, SPIRE.z + z) };
  const unlock = vi.fn(), fade = vi.fn(), ladders: unknown[] = [];
  const g = {
    dialogue, say, guide, restraint, started: true, scene: new THREE.Scene(), mats: {}, lamps: [], addLamp: lamp, mains: 1,
    guided: (target: never, lines: never, opts: object) => guide.start({ ...opts, target, lines }),
    unlockHeatReadout: unlock, level: { ladders }, spark: new THREE.Group(), time: { get now() { return clock; }, get real() { return clock; } },
    player: { yaw: 0, pitch: 0, dead: false, pos: new THREE.Vector3(-1.66, STRANDED_Y, SPIRE.z), eye: () => new THREE.Vector3(-1.66, STRANDED_Y + 1.6, SPIRE.z) },
    hud: { fade, setFrost: () => {} },
    fx: { addTrauma: () => {}, sparkBurst: () => {}, flash: () => {}, smoke: { spawn: () => {} } },
  };
  const scene = strandedLift(g as unknown as Game, car as unknown as LiftCar, [], lamp());
  scene.start();
  const step = (skip = false) => { clock += DT; scene.update(DT, DT); Object.assign(look, guide.update(DT, { dYaw: 0, dPitch: 0, skip })); dialogue.update(DT); };
  const run = (seconds: number, skip = false) => { for (let t = 0; t < seconds; t += DT) step(skip); };
  const until = (done: () => boolean, limit = 200) => { for (let t = 0; t < limit && !done(); t += DT) step(); return done(); };
  const settled = () => {
    expect(restraint.allows('move')).toBe(true);
    expect(unlock).toHaveBeenCalled();
    run(12);
    expect(fade.mock.calls.at(-1)).toEqual([0]);
    expect(scene.open).toBe(true);
    expect(ladders).toHaveLength(1);
    expect(audio.music).toBe(1);
    expect(said.filter(({ text }) => text.startsWith('Roof hatch'))).toHaveLength(1);
    expect(scene.quiet).toBe(true);
  };
  /** SPARK's place in the car's own space */
  const spark = () => g.spark.position.clone().sub(new THREE.Vector3(0, STRANDED_Y, SPIRE.z));
  return { said, scene, guide, restraint, state, unlock, run, until, settled, spark, step };
}

describe('the stranded lift car', () => {
  it('climbs, stops dead on the brake, and hangs still', () => {
    const K = T.strandedLift, stopped = K.brakeAt + K.biteFor;
    expect(strandedRide(0)).toBeLessThan(-1);
    for (const t of [K.brakeAt, stopped]) expect(strandedRide(t - 1e-6)).toBeCloseTo(strandedRide(t + 1e-6), 4);
    expect(Math.abs(strandedRide(stopped + 5))).toBeLessThan(0.001);
  });

  for (const [name, pace, clip] of [['voiced', 1, 2.5], ['relaxed, voices off', 1.5, 0], ['fast, voices off', 0.75, 0]] as const)
    it(`plays every line in order and holds you to the end (${name})`, () => {
      const r = rig(pace, clip);
      r.run(1);
      expect(r.restraint.allows('move')).toBe(false);
      expect(r.until(() => !r.guide.busy)).toBe(true);
      expect(r.said.slice(0, 11).map(({ text }) => text.slice(0, 12))).toEqual(['I have stopp', 'SPARK… HALCY', 'Seen by who?', 'Not who. Wha', 'How do you k',
        '…I just do.', '…And I lit a', 'We both did.', 'Seven hundre', 'So if we run', '…Then we sta']);
      const quiet = (i: number) => r.said[i]!.at - r.said[i - 1]!.ended;
      expect(quiet(1)).toBeGreaterThanOrEqual(T.strandedLift.quiet.spark - DT * 2);
      expect(quiet(9)).toBeGreaterThanOrEqual(3);
      expect(quiet(9)).toBeLessThan(5);
      r.settled();
    });

  it('keeps SPARK in the car with you from the first frame until the lid is over, then sends him out through the hatch', () => {
    for (const skipAt of [Infinity, 1]) {
      const r = rig(1, 2.5);
      const inside = () => { const { x, y, z } = r.spark(); return Math.abs(x) < 2.2 && y > -1.6 && y < ROOF_Y - 0.3 && Math.abs(z) < 2.2; };
      expect(inside()).toBe(true);
      expect(r.spark().distanceTo(new THREE.Vector3(-1.66, r.spark().y, 0))).toBeLessThan(2.2); // close, and the view opens on him
      for (let t = 0; t < 200 && !r.scene.open; t += DT) {
        r.step(r.said.length >= skipAt);
        r.scene.placeSpark(DT);
        if (r.scene.staging && r.spark().y > ROOF_Y - 0.3) break;
        expect(inside()).toBe(true);
      }
      let out = false;
      for (let t = 0; t < 4 && !out; t += DT) {
        r.step(); r.scene.placeSpark(DT);
        const { x, y, z } = r.spark();
        if (Math.abs(y - (ROOF_Y - 0.09)) < 0.25) { // passing the roof: only through the opening
          expect(Math.abs(x - HATCH_X)).toBeLessThan(0.7 - 0.15);
          expect(z).toBeGreaterThan(HATCH_Z + 0.15);
          expect(z).toBeLessThan(HATCH_Z + 1.36 - 0.15);
        }
        out = !r.scene.staging;
      }
      expect(out).toBe(true);
      expect(r.spark().y).toBeGreaterThan(ROOF_Y + 0.5);
    }
  });

  it('settles once if you skip at the first line, or at the last', () => {
    for (const lines of [0, 1, 11]) {
      const r = rig(1, 2.5);
      r.run(0.1); // the key must be up before it can be held
      if (lines) r.until(() => r.said.length >= lines);
      r.run(T.guided.skipHold + 0.6, true);
      expect(r.until(() => !r.guide.busy, 1.5)).toBe(true);
      r.settled();
    }
  });

  it('settles once through a death or a restart, during the scene and after it', () => {
    const dying = rig(1, 2.5);
    dying.until(() => dying.said.length >= 4);
    dying.state.alive = false; dying.run(1);
    dying.state.alive = true; dying.scene.onRespawn(); dying.run(0.1);
    dying.settled();
    dying.scene.onRespawn();
    dying.settled();

    const restarted = rig(1, 2.5);
    restarted.until(() => restarted.said.length >= 9);
    restarted.scene.onRespawn(); restarted.run(0.1);
    restarted.settled();
  });
});

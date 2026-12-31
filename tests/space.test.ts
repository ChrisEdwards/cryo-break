import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Space, type SoundWorld } from '../src/audio/space';
import { glide } from '../src/audio/stage';
import { lateBy, wallOf } from '../src/audio/placing';
import { LevelSound } from '../src/game/sound-world';
import { Physics } from '../src/game/physics';
import { T } from '../src/tuning';

const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
let world: SoundWorld, physics: Physics;
const box = (p: number[], h: number[]) => physics.addStaticBox(at(p[0]!, p[1]!, p[2]!), at(h[0]!, h[1]!, h[2]!));
const hear = (ear: THREE.Vector3, src: THREE.Vector3) => { const s = new Space(world); for (let i = 0; i < 40; i++) s.update(ear, 1 / 60); return s.route(src); };

/** two rooms with a wall between them at z = -5, and a doorway in it from x = 4 to 6. A crate, a glass pane and a lamp's case besides */
beforeAll(async () => {
  physics = new Physics(); await physics.init();
  box([0, -0.1, 0], [30, 0.1, 30]); box([0, 4.1, 0], [30, 0.1, 30]);
  box([-13, 2, -5], [17, 2, 0.15]); box([18, 2, -5], [12, 2, 0.15]);
  box([0, 0.5, 3], [0.4, 0.5, 0.4]);
  box([-20, 1.5, -10], [0.6, 0.6, 0.6]);
  const pane = box([0, 2, 8], [30, 2, 0.05]); physics.owners.set(pane.handle, { def: { kind: 'glass' } });
  physics.step(); world = new LevelSound(physics);
});

describe('how sound finds its way', () => {
  it('leaves what is in plain view alone, past a crate too', () => {
    const h = hear(at(0, 1.6, 1), at(0, 0.4, 5));
    expect(h.open).toBe(1); expect(h.gain).toBe(1); expect(h.pos).toMatchObject({ x: 0, y: 0.4, z: 5 });
  });
  it('brings a robot in the next room in by the doorway, not through the wall', () => {
    const ear = at(1, 1.6, 0), src = at(1, 1.4, -9), h = hear(ear, src);
    expect(h.open).toBeGreaterThan(0); expect(h.open).toBeLessThan(1);
    expect(h.pos.x).toBeGreaterThan(2.5); // to the right, where the opening is
    expect(h.dist).toBeGreaterThan(ear.distanceTo(src)); expect(h.gain).toBeLessThan(0.9);
  });
  it('muffles what has no way in, less through glass, and never to nothing', () => {
    const shut = hear(at(-20, 1.6, 0), at(-20, 1.4, -8)), pane = hear(at(-20, 1.6, 5), at(-20, 1.4, 11));
    expect(shut.gain).toBeLessThan(0.35); expect(shut.cutoff).toBeLessThan(2500); expect(shut.gain).toBeGreaterThan(0.01);
    expect(pane.gain).toBeGreaterThan(shut.gain * 1.5); expect(pane.cutoff).toBeGreaterThan(shut.cutoff);
  });
  it("doesn't muffle a thing with its own case", () => {
    expect(hear(at(-20, 1.6, -7), at(-20, 1.5, -10)).open).toBe(1);
  });
  it('knows a big room from a small one, and the walls that answer a shot', () => {
    const s = new Space(world); s.update(at(0, 1.6, -4), 1);
    const near = s.walls({ x: 1, y: 0, z: 0 }); // facing east, the wall with the doorway is a metre to the left
    expect(near.find((w) => w.side === -1)!.dist).toBeLessThan(2);
    expect(near.find((w) => w.side === 1)?.dist ?? 99).toBeGreaterThan(5);
  });
  it('costs a few rays a frame, and all of them only after a jump', () => {
    const s = new Space(world); s.update(at(0, 1.6, 0), 1 / 60); const all = s.rays; s.update(at(0.1, 1.6, 0), 1 / 60);
    expect(all).toBeGreaterThan(40); expect(s.rays - all).toBeLessThan(9);
  });
});

describe('what a sound is', () => {
  it('lets warnings and shakes through walls that hold back the rest', () => {
    expect(wallOf('impact_metal').wall).toBeUndefined();
    expect(wallOf('wasp_charge').wall).toBe(T.sound.warns); expect(wallOf('titan_step').wall).toBe(T.sound.shakes);
  });
  it('hears a far blast late, and nothing else', () => {
    expect(lateBy('explosion', 60)).toBeCloseTo(60 / 343); expect(lateBy('explosion', 5)).toBe(0); expect(lateBy('door_slide', 60)).toBe(0);
  });
  it('moves a little at once and a lot slowly', () => {
    expect(glide(1, 0.95)).toBeLessThan(0.06); expect(glide(1, 0.01)).toBeCloseTo(T.sound.glide[1]!);
  });
});

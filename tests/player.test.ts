import { describe, it, expect, beforeEach } from 'vitest';
import * as THREE from 'three';
import { Physics } from '../src/game/physics';
import { LevelBuilder } from '../src/game/level';
import { Player, type Input } from '../src/game/player';
import { T } from '../src/tuning';

/** Minimal stand-in for Game: only what Player touches. */
function fakeGame(physics: Physics) {
  return {
    physics, time: { now: 0, real: 0 }, settings: { sensitivity: 0.002, fov: 100, shake: 1 },
    diff: T.difficulty.veteran, stats: { damageTaken: 0 },
    fx: { addTrauma() {}, smoke: { spawn() {} }, trauma: 0, fovPunch: 0 },
    post: { aberration() {} }, hud: { damageFrom() {} }, overclockMove: () => 1, playerDied() {},
  };
}
function fakeInput(keys: string[] = [], hits: string[] = []): Input {
  const held = new Set(keys), pressed = new Set(hits);
  return { mouseDX: 0, mouseDY: 0, down: (c: string) => held.has(c), hit: (c: string) => pressed.has(c) } as unknown as Input;
}

let physics: Physics, g: ReturnType<typeof fakeGame>, p: Player;
const DT = 1 / 60;
function step(input: Input, n = 1) {
  for (let i = 0; i < n; i++) { g.time.now += DT; p.update(DT, input); physics.world.timestep = DT; physics.step(); }
}

beforeEach(async () => {
  physics = new Physics();
  await physics.init();
  const b = new LevelBuilder(physics);
  b.box([-50, -1, -200], [50, 0, 10], 'floor'); // floor: a long runway
  b.box([-50, -1, -120], [50, 0, -100], 'floor');
  b.box([-5, 0, -66], [5, 1.7, -59], 'floor'); // 1.7 m platform: too high to jump, must mantle
  physics.world.step();
  g = fakeGame(physics);
  p = new Player(g as never);
  p.init(new THREE.Vector3(0, 0, 0), 0);
  step(fakeInput(), 5);
});

describe('player movement feel', () => {
  it('reaches full ground speed almost instantly', () => {
    step(fakeInput(['KeyW']), 8); // ~133 ms
    expect(Math.hypot(p.vel.x, p.vel.z)).toBeGreaterThan(T.player.speed * 0.95);
    expect(p.vel.z).toBeLessThan(0); // forward is -Z
  });

  it('jumps to the tuned height', () => {
    expect(p.grounded).toBe(true);
    let maxY = 0;
    step(fakeInput([], ['Space']));
    for (let i = 0; i < 60; i++) { step(fakeInput()); maxY = Math.max(maxY, p.pos.y); }
    expect(maxY).toBeGreaterThan(T.player.jumpHeight * 0.85);
    expect(maxY).toBeLessThan(T.player.jumpHeight * 1.15);
  });

  it('allows a coyote-time jump just after walking off a ledge', () => {
    p.grounded = false; p.lastGrounded = g.time.now - 0.05;
    step(fakeInput([], ['Space']));
    expect(p.vel.y).toBeGreaterThan(5);
  });

  it('dash covers ~6 m and spends a charge', () => {
    const z0 = p.pos.z;
    step(fakeInput(['KeyW'], ['ShiftLeft']));
    step(fakeInput(['KeyW']), Math.ceil(T.player.dashTime / DT));
    expect(z0 - p.pos.z).toBeGreaterThan(T.player.dashDist * 0.8);
    expect(p.dashCharges).toBe(T.player.dashCharges - 1);
  });

  it('jump + dash clears an 8 m gap', () => {
    // run up, jump, dash at apex, measure horizontal distance in the air
    step(fakeInput(['KeyW']), 20);
    const z0 = p.pos.z;
    step(fakeInput(['KeyW'], ['Space']));
    step(fakeInput(['KeyW']), 12);
    step(fakeInput(['KeyW'], ['ShiftLeft']));
    let airZ = z0;
    for (let i = 0; i < 60 && !p.grounded; i++) { step(fakeInput(['KeyW'])); airZ = p.pos.z; }
    expect(z0 - airZ).toBeGreaterThan(8);
  });

  it('mantles onto a ledge too high to jump onto', () => {
    p.teleport(new THREE.Vector3(0, 0, -57.5), 0);
    step(fakeInput(), 3);
    step(fakeInput(['KeyW'], ['Space']));
    step(fakeInput(['KeyW']), 50);
    expect(p.pos.y).toBeGreaterThan(1.6);
  });

  it('grav-lift launch lands on the target', () => {
    const to = new THREE.Vector3(0, 0, -20);
    p.launch(to);
    for (let i = 0; i < 240 && !(p.grounded && i > 5); i++) step(fakeInput());
    expect(p.pos.distanceTo(to)).toBeLessThan(1.5);
  });
});

describe('health regen', () => {
  it('regenerates after the delay, not before', () => {
    p.health = 50; p.damage(0);
    step(fakeInput(), Math.floor((T.player.regenDelay - 0.5) / DT));
    expect(p.health).toBe(50);
    step(fakeInput(), Math.floor(2 / DT));
    expect(p.health).toBeGreaterThan(50);
    step(fakeInput(), Math.floor(30 / DT));
    expect(p.health).toBe(T.player.maxHealth);
  });
});

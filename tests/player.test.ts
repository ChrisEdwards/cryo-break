import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { Physics, Q_WORLD, RAPIER } from '../src/game/physics';
import { LevelBuilder } from '../src/game/level';
import { Player, type Input } from '../src/game/player';
import { buildLevel1 } from '../src/levels/wake-cycle/build';
import { buildMedDeck } from '../src/levels/wake-cycle/meddeck';
import { T } from '../src/tuning';

/** Minimal stand-in for Game: only what Player touches. */
function fakeGame(physics: Physics) {
  return {
    physics, time: { now: 0, real: 0 }, settings: { sensitivity: 0.002, fov: 100, shake: 1 },
    diff: T.difficulty.veteran, stats: { damageTaken: 0 },
    fx: { addTrauma() {}, smoke: { spawn() {} }, trauma: 0, fovPunch: 0 },
    post: { aberration() {}, setCritical() {} }, hud: { damageFrom() {} }, overclockMove: () => 1, playerDied() {}, doorFunnel: () => new THREE.Vector3(), stepSound: () => 'step_plate' as const,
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
  b.ramp([30, 0, -20], [30, 5, -33], 2.5, 'grate'); // ~21 deg ramp running -Z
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

  // 1 jump in 900 through the Spire Lift's door hung on its raised gate for good. The pin needs the lift's exact numbers, so
  // it is played back here: against a face, the controller refuses every move that doesn't lead off it.
  it('falls away from a wall the controller has pinned it to', () => {
    p.teleport(new THREE.Vector3(0, 3, -31), 0);
    const cc = p.cc, compute = cc.computeColliderMovement.bind(cc);
    let pinned = false;
    cc.computeColliderMovement = (c, d, ...rest) => { pinned = d.z < 0.0005; compute(c, d, ...rest); };
    const moved = cc.computedMovement.bind(cc);
    cc.computedMovement = () => (pinned ? new RAPIER.Vector3(0, 0, 0) : moved());
    cc.numComputedCollisions = () => (pinned ? 1 : 0);
    cc.computedCollision = () => ({ normal1: { x: 0, y: 5.7e-7, z: 1 } }) as never;
    step(fakeInput(['KeyW']), 30);
    expect(p.pos.y).toBeLessThan(1);
  });

  it('mantles onto a ledge too high to jump onto', () => {
    p.teleport(new THREE.Vector3(0, 0, -57.5), 0);
    step(fakeInput(), 3);
    step(fakeInput(['KeyW'], ['Space']));
    step(fakeInput(['KeyW']), 50);
    expect(p.pos.y).toBeGreaterThan(1.6);
  });

  it('is never pinned inside something that teleported onto it (a dropped canister)', () => {
    // a canister-sized box set down through your upper body: the controller alone can't leave it, and sinks you instead
    physics.addStaticBox(new THREE.Vector3(0.1, 1.3, 0), new THREE.Vector3(0.3, 0.6, 0.3));
    physics.world.step();
    step(fakeInput(), 2);
    expect(physics.embedded(p.pos, T.player.halfHeight, T.player.radius, Q_WORLD, p.collider)).toBe(false);
    expect(p.pos.y).toBeGreaterThan(-0.05); // still on the floor, not under it
    // free to go anywhere but back into the box
    const free = ['KeyW', 'KeyS', 'KeyA', 'KeyD'].filter((key) => {
      step(fakeInput(), 20); // come to a stop first
      const at = p.pos.clone();
      step(fakeInput([key]), 12);
      return p.pos.distanceTo(at) > 1;
    });
    expect(free.length).toBe(4);
  });

  it.each(['box', 'rail'] as const)('is let go by a low %s it has sunk a few centimetres into', (kind) => {
    // the tipped chair by the crane console: clear air above it, so the rescue took the floor inside it for free
    if (kind === 'box') physics.addStaticBox(new THREE.Vector3(0.45 + 0.34, 0.25, 0), new THREE.Vector3(0.45, 0.25, 0.35));
    else physics.addRail(new THREE.Vector3(0.05 + 0.34, 0, -1), new THREE.Vector3(0.05 + 0.34, 0, 1), 1, 0.05);
    physics.world.step();
    for (const key of ['KeyW', 'KeyS', 'KeyA']) {
      p.teleport(new THREE.Vector3(0, 0.03, 0), 0);
      step(fakeInput([key]), 12);
      expect(Math.hypot(p.pos.x, p.pos.z), key).toBeGreaterThan(0.7);
    }
    p.teleport(new THREE.Vector3(0, 0.03, 0), 0);
    step(fakeInput(), 2);
    expect(Math.hypot(p.pos.x, p.pos.z)).toBeLessThan(0.2); // eased out, not thrown
  });

  it('climbs back out of a slot too narrow to fall through', () => {
    // a guard 0.7 m in front of a wall, and nothing to stand on between them
    physics.addStaticBox(new THREE.Vector3(20, 2, -3.4), new THREE.Vector3(3, 2, 0.25));
    physics.addStaticBox(new THREE.Vector3(20, 1.2, -2.15), new THREE.Vector3(3, 0.6, 0.2), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.12));
    physics.world.step();
    p.teleport(new THREE.Vector3(20, 0.03, 1), 0);
    step(fakeInput(['KeyS']), 6);
    const walked = p.pos.clone();
    p.pos.set(20, 1.9, -2.72); p.vel.set(0, 0, 0); p.grounded = false;
    step(fakeInput(['KeyW']), 60);
    expect(p.grounded).toBe(true);
    step(fakeInput(['KeyS']), 20);
    expect(p.pos.z).toBeGreaterThan(walked.z);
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

describe('ramps', () => {
  it('walks down a ramp without launching into the air', () => {
    p.teleport(new THREE.Vector3(30, 4.6, -31.5), 0);
    step(fakeInput(), 10);
    let airborne = 0;
    for (let i = 0; i < 90 && p.pos.y > 0.3; i++) { step(fakeInput(['KeyS'])); if (!p.grounded) airborne++; }
    expect(p.pos.y).toBeLessThan(1.5); // got down
    expect(airborne).toBeLessThan(4);
  });

  it('climbs at full ground speed', () => {
    p.teleport(new THREE.Vector3(30, 0, -14), 0);
    step(fakeInput(), 3);
    const speeds: number[] = [];
    for (let i = 0; i < 100; i++) {
      step(fakeInput(['KeyW']));
      if (p.pos.y > 0.6 && p.pos.y < 4.2) speeds.push(Math.hypot(p.vel.x, p.vel.z));
    }
    expect(speeds.length).toBeGreaterThan(20);
    const avg = speeds.reduce((a, c) => a + c, 0) / speeds.length;
    expect(avg).toBeGreaterThan(T.player.speed * 0.95);
  });

  it('side rails keep you from walking off the ramp', () => {
    p.teleport(new THREE.Vector3(30, 2.5, -26.5), 0);
    step(fakeInput(), 10);
    expect(p.pos.y).toBeGreaterThan(2);
    step(fakeInput(['KeyD']), 90); // strafe hard to the side
    expect(p.pos.y).toBeGreaterThan(2);
    expect(Math.abs(p.pos.x - 30)).toBeLessThan(1.3);
  });

  it('you cannot wedge into the cramped space under a ramp', () => {
    p.teleport(new THREE.Vector3(33.5, 0, -22), Math.PI / 2); // facing -X, toward the ramp side
    step(fakeInput(), 3);
    step(fakeInput(['KeyW']), 90);
    expect(p.pos.x).toBeGreaterThan(31.3);
    expect(p.pos.y).toBeLessThan(0.2);
  });

  it('walks up the north-wall ramp onto the Cold Storage gantry', async () => {
    const room = new Physics();
    await room.init();
    try {
      buildLevel1(new LevelBuilder(room));
      room.world.timestep = DT;
      room.step();
      const game = fakeGame(room);
      const player = new Player(game as never);
      player.init(new THREE.Vector3(26, 0, -70.15), -Math.PI / 2); // the west aisle, square to the north-wall ramp
      const walk = fakeInput(['KeyW']);
      for (let i = 0; i < 180 && player.pos.x < 44.3; i++) {
        game.time.now += DT;
        player.update(DT, walk);
        room.step();
      }
      expect(player.pos.x).toBeGreaterThanOrEqual(44.3);
      expect(player.pos.y).toBeCloseTo(5, 1);
      expect(player.grounded).toBe(true);
    } finally {
      room.world.free();
    }
  });
});

describe('Med-Deck circulation', () => {
  let deck: Physics, player: Player, game: ReturnType<typeof fakeGame>;
  const walk = fakeInput(['KeyW']);

  beforeEach(async () => {
    deck = new Physics();
    await deck.init();
    buildMedDeck(new LevelBuilder(deck));
    deck.world.timestep = DT;
    deck.step();
    game = fakeGame(deck);
    player = new Player(game as never);
    player.init(new THREE.Vector3(-23, 0, -81), 0);
  });
  afterEach(() => deck.world.free());

  function tick(input: Input) {
    game.time.now += DT;
    player.update(DT, input);
    deck.step();
  }

  function walkTo(x: number, z: number) {
    const distance = () => Math.hypot(x - player.pos.x, z - player.pos.z);
    player.yaw = Math.atan2(player.pos.x - x, player.pos.z - z);
    for (let i = 0; i < 260 && distance() > 0.18; i++) tick(walk);
    expect(distance(), `walking to (${x}, ${z}) from ${player.pos.toArray()}`).toBeLessThan(0.18);
    for (let i = 0; i < 4; i++) tick(fakeInput());
  }

  it('circles the scanner and returns to the ward by the scrub passage at floor level', () => {
    walkTo(-35.02, -81);
    walkTo(-35.02, -84.9);
    walkTo(-39.62, -84.9);
    walkTo(-39.62, -87.96);
    walkTo(-26.4, -87.96);
    walkTo(-26.4, -81);
    expect(player.pos.y).toBeCloseTo(0, 1);
  });

  it('walks up the observer ramp, past the viewing consoles and down the stairs without jumping', () => {
    player.teleport(new THREE.Vector3(-44.46, 0, -71.22), 0);
    walkTo(-44.46, -89.34);
    expect(player.pos.y).toBeCloseTo(2.4, 1);
    walkTo(-41.64, -89.34);
    walkTo(-41.64, -72.43);
    expect(player.pos.y).toBeCloseTo(2.4, 1);
    walkTo(-34.78, -72.43);
    expect(player.pos.y).toBeCloseTo(0, 1);
    walkTo(-41.64, -72.43);
    expect(player.pos.y).toBeCloseTo(2.4, 1);
    expect(player.grounded).toBe(true);
  });
});

it('runs both ways on the atrium well and dais stairs with just directional input', async () => {
  const room = new Physics();
  await room.init();
  try {
    buildLevel1(new LevelBuilder(room));
    const game = fakeGame(room), player = new Player(game as never);
    player.init(new THREE.Vector3(), 0);
    room.step();

    const tick = (input: Input) => { game.time.now += DT; player.update(DT, input); room.step(); };
    const settle = () => { for (let i = 0; i < 5; i++) tick(fakeInput()); };
    for (const [dx, dz, key] of [[-1, -0.2, 'KeyW'], [1, 0.2, 'KeyD'], [-0.55, 1, 'KeyW'], [0.57, -1, 'KeyD']] as const) {
      const outward = new THREE.Vector3(dx, 0, dz).normalize();
      const start = outward.clone().multiplyScalar(4.15).add(new THREE.Vector3(0, -2.4, -81));
      const yaw = Math.atan2(-outward.x, -outward.z) + (key === 'KeyD' ? Math.PI / 2 : 0);
      player.teleport(start, yaw);
      const radius = () => Math.hypot(player.pos.x, player.pos.z + 81);
      settle();
      const ascend = fakeInput([key]);
      for (let i = 0; i < 60 && radius() < 11.8; i++) tick(ascend);
      expect(radius(), `ascent along (${dx}, ${dz})`).toBeGreaterThanOrEqual(11.8);
      expect(player.pos.y).toBeCloseTo(0, 1);
      expect(player.grounded).toBe(true);

      const descend = fakeInput([key === 'KeyW' ? 'KeyS' : 'KeyA']);
      for (let i = 0; i < 60 && radius() > 4.4; i++) tick(descend);
      expect(radius(), `descent along (${dx}, ${dz})`).toBeLessThanOrEqual(4.4);
      expect(player.pos.y).toBeCloseTo(-2.4, 1);
      expect(player.grounded).toBe(true);
    }

    const walk = fakeInput(['KeyW']), back = fakeInput(['KeyS']);
    for (const [x, z, yaw, edge] of [[2, -92.45, 0, () => player.pos.z < -95.55],
      [16.6, -98, Math.PI / 2, () => player.pos.x < 13.5],
      [-16.6, -97.7, -Math.PI / 2, () => player.pos.x > -13.5]] as const) {
      player.teleport(new THREE.Vector3(x, 0, z), yaw);
      settle();
      for (let i = 0; i < 28 && !edge(); i++) tick(walk);
      expect(edge(), `dais ascent from (${x}, ${z})`).toBe(true);
      expect(player.pos.y).toBeCloseTo(1.2, 1);
      const onDeck = () => Math.hypot(player.pos.x - x, player.pos.z - z) < 0.25;
      for (let i = 0; i < 28 && !onDeck(); i++) tick(back);
      expect(onDeck(), `dais descent to (${x}, ${z})`).toBe(true);
      expect(player.pos.y).toBeCloseTo(0, 1);
    }
  } finally {
    room.world.free();
  }
});

describe('Overcharge Shield', () => {
  it('stays whole until damage takes it, however long you wait', () => {
    expect(p.overcharge()).toBe(true);
    step(fakeInput(['KeyW']), 60 * 30);
    expect(p.shield).toBe(T.player.overcharge);
    p.damage(30);
    const hit = 30 * g.diff.dmg;
    expect(p.shield).toBeCloseTo(T.player.overcharge - hit * T.player.shieldAbsorb);
    expect(p.health).toBeCloseTo(T.player.maxHealth - hit * (1 - T.player.shieldAbsorb));
    const left = p.shield;
    step(fakeInput(), 60 * 30); // health comes back; the shield neither grows nor runs down
    expect(p.health).toBe(T.player.maxHealth);
    expect(p.shield).toBe(left);
  });

  it('stacks to full whatever your health, then leaves the pickup alone', () => {
    p.health = 20;
    p.overcharge();
    expect(p.overcharge()).toBe(true);
    expect(p.shield).toBe(T.player.maxShield);
    expect(p.overcharge()).toBe(false);
    p.shield -= 5;
    expect(p.overcharge()).toBe(true);
    expect(p.shield).toBe(T.player.maxShield);
  });
});

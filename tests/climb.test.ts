import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { advanceMantle, findMantle } from '../src/game/climb';
import { Restraint } from '../src/game/control';
import { Game } from '../src/game/game';
import { HandGear } from '../src/game/hand-gear';
import { LevelBuilder } from '../src/game/level';
import { PLAYER_CENTER, Physics, Q_FOOTING } from '../src/game/physics';
import { Player, STILL, type Input } from '../src/game/player';
import { climbCourse } from '../src/dev/climb-course';
import { T } from '../src/tuning';

const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const down = vec(0, -1, 0);
const forward = vec(0, 0, -1);
const walk = keys('KeyW');
const back = keys('KeyS');

function keys(...held: string[]): Input {
  return { down: (key: string) => held.includes(key), hit: () => false } as unknown as Input;
}
function press(key: string, held = walk): Input {
  return { down: held.down, hit: (code: string) => code === key } as unknown as Input;
}

let physics: Physics, builder: LevelBuilder, player: Player, game: Game;
let dt = 1 / 60;

beforeEach(async () => {
  physics = new Physics();
  await physics.init();
  builder = new LevelBuilder(physics);
  dt = 1 / 60;
  game = {
    physics, level: builder.data, time: { now: 1, real: 1 }, restraint: new Restraint(),
    flags: new Set(), waves: [], pickups: [], script: {}, scene: new THREE.Scene(),
    fx: { addTrauma() {}, smoke: { spawn() {} } }, post: { setCritical() {} },
    doorFunnel: () => vec(0, 0, 0), overclockMove: () => 1, stepSound: () => 'step_plate',
    emit: Game.prototype.emit,
  } as unknown as Game;
});

afterEach(() => physics.world.free());

function spawn(x: number, y: number, z: number, yaw = 0) {
  physics.step();
  player = new Player(game);
  game.player = player;
  player.init(vec(x, y, z), yaw);
  frame(STILL, 4);
}

function frame(input: Input, count = 1) {
  for (let i = 0; i < count; i++) {
    game.time.now += dt;
    player.update(dt, input);
    physics.world.timestep = dt;
    physics.step();
    const body = player.body.translation();
    expect(vec(body.x, body.y, body.z).distanceTo(player.pos.clone().add(vec(0, PLAYER_CENTER, 0)))).toBeLessThan(1e-4);
  }
}

function simpleShaft() {
  builder.box([-5, -1, -8], [5, 0, 8], 'floor');
  builder.box([-3, 3.7, -5], [3, 4, 0], 'grate');
  builder.ladder([0, 0, 0], [0, 4, 0], 0, { iced: true });
}

describe('ladder traversal', () => {
  it.each([30, 60, 120])('grabs off-centre and tops out at combat pace at %i fps', (fps) => {
    dt = 1 / fps;
    simpleShaft();
    spawn(0.48, 0, 2);
    frame(walk, Math.ceil(fps * 0.28));
    expect(player.climb.active).toBe(true);
    expect(Math.abs(player.pos.x)).toBeLessThan(0.20);
    const height = player.pos.y;
    frame(walk, Math.round(fps / 3));
    expect((player.pos.y - height) * 3).toBeCloseTo(T.climb.speed, 1);
    frame(walk, Math.round(fps * 0.56));
    expect(player.climb.active).toBe(false);
    expect(player.grounded).toBe(true);
    expect(player.pos.y).toBeCloseTo(4.02, 2);
    expect(player.pos.z).toBeLessThan(-0.8);
  });

  it('steps off the top into a descent looking down, and backs onto the catch deck', () => {
    simpleShaft();
    spawn(-0.39, 4, -1.3, Math.PI);
    player.pitch = -0.65;
    frame(walk, 30);
    expect(player.climb.active).toBe(true);
    expect(player.pos.y).toBeLessThan(3.5);
    player.yaw = 0; player.pitch = 0;
    frame(back, 55);
    expect(player.climb.active).toBe(false);
    expect(player.grounded).toBe(true);
    expect(player.pos.y).toBeCloseTo(0.02, 2);
    expect(player.pos.z).toBeGreaterThan(0.65);
  });

  it('looks down to reverse on the ladder, and holds when movement is released', () => {
    simpleShaft();
    spawn(0, 0, 1);
    frame(walk, 26);
    const high = player.pos.y;
    frame(keys(), 15);
    expect(player.pos.y).toBe(high);
    player.pitch = -0.65;
    frame(walk, 9);
    expect(player.pos.y).toBeCloseTo(high - T.climb.speed * 9 / 60);
  });

  it('kicks away from the rung plane, ignores early re-grab, and can grab again', () => {
    simpleShaft();
    spawn(0, 0, 1);
    frame(walk, 26);
    player.yaw = Math.PI / 2;
    frame(press('Space', keys()));
    expect(player.climb.active).toBe(false);
    expect(player.vel.z).toBeGreaterThan(4);
    expect(player.vel.y).toBeGreaterThan(3);
    player.yaw = 0;
    frame(walk, 12);
    expect(player.climb.active).toBe(false);
    frame(walk, 16);
    expect(player.climb.active).toBe(true);
  });

  it('does not cross a closed hatch and resumes through an opened hatch', () => {
    simpleShaft();
    const hatch = physics.addStaticBox(vec(0, 3.82, 0.72), vec(0.64, 0.07, 0.72));
    spawn(0, 0, 2);
    frame(walk, 70);
    expect(player.climb.active).toBe(true);
    expect(player.pos.y + 2 * PLAYER_CENTER).toBeLessThan(3.82 - 0.067);
    physics.world.removeCollider(hatch, false);
    frame(walk, 49);
    expect(player.climb.active).toBe(false);
    expect(player.grounded).toBe(true);
    expect(player.pos.y).toBeCloseTo(4.02, 2);
  });

  it('honours a restraint during a climb, clears traversal on teleport and gives dash priority over kick', () => {
    simpleShaft();
    spawn(0, 0, 1);
    frame(walk, 26);
    const height = player.pos.y;
    frame(STILL, 8);
    expect(player.climb.active).toBe(false);
    expect(player.pos.y).toBeLessThan(height);
    player.teleport(vec(0, 0.024, 0.87), 0);
    frame(walk, 8);
    expect(player.climb.active).toBe(true);
    frame({ down: back.down, hit: (key: string) => ['Space', 'ShiftLeft'].includes(key) } as Input);
    expect(player.climb.active).toBe(false);
    expect(player.dashTime).toBeGreaterThan(0);
    expect(player.vel.y).toBe(0);
    player.teleport(vec(0, 0.024, 0.87), 0);
    expect(player.dashTime).toBe(0);
    expect(player.vel.length()).toBe(0);
    frame(walk, 2);
    expect(player.climb.active).toBe(true);
  });

  it('climbs the built course through both runs and drops onto the intermediate catch deck', () => {
    climbCourse.build(builder);
    spawn(...builder.data.start);
    frame(walk, 109);
    expect(player.climb.active).toBe(true);
    expect(player.climb.ladder?.iced).toBe(true);
    expect(player.pos.y).toBeGreaterThan(4.5);
    frame(press('Space', keys()));
    frame(keys(), 48);
    expect(player.grounded).toBe(true);
    expect(player.pos.y).toBeCloseTo(3.82, 2);
  });
});

describe('mantle clearance', () => {
  function ledge() {
    builder.box([-5, -1, -8], [5, 0, 8], 'floor');
    builder.box([-2, 0, -4], [2, 1.7, 0], 'floor');
  }

  it('mantles off-centre and obliquely onto supported footing', () => {
    ledge();
    spawn(2.13, 0.57, 0.71, 0.35);
    const before = player.pos.clone();
    const toward = player.forward().setY(0).normalize();
    const mantle = findMantle(physics, player.pos, toward);
    expect(mantle).not.toBeNull();
    expect(advanceMantle(physics, player.pos, mantle!, 0.23)).toBe('landed');
    expect(player.pos.y).toBeCloseTo(1.724);
    expect(player.pos.x).toBeLessThan(before.x - 0.24);
  });

  it('rejects a low overhang en route even when the destination has head clearance', () => {
    ledge();
    builder.box([-3, 2.75, 0.24], [3, 2.88, 1.35], 'steel');
    spawn(0, 0.65, 0.7);
    expect(findMantle(physics, player.pos, forward)).toBeNull();
  });

  it('lets the player fall safely if an obstacle moves in mid-mantle', () => {
    ledge();
    spawn(0, 0.65, 0.62);
    frame(walk);
    expect(player.mantle).not.toBeNull();
    const blocker = physics.addStaticBox(vec(0, 2.85, 0.47), vec(3, 0.08, 0.45));
    physics.step();
    frame(walk, 45);
    expect(player.mantle).toBeNull();
    expect(player.grounded).toBe(true);
    expect(player.pos.y).toBeCloseTo(0.02, 2);
    physics.world.removeCollider(blocker, false);
  });

  it('never starts during a dash, then mantles after the dash releases the ledge', () => {
    ledge();
    spawn(0, 0.57, 1.1);
    frame(press('ShiftLeft'));
    const start = player.pos.y;
    for (let i = 0; i < 8; i++) {
      expect(player.mantle).toBeNull();
      frame(walk);
    }
    expect(player.pos.y).toBeCloseTo(start);
    frame(walk, 24);
    expect(player.grounded).toBe(true);
    expect(player.pos.y).toBeCloseTo(1.72, 2);
  });
});

describe('hand-operated gear', () => {
  function gear(kind: 'lever' | 'valve' | 'crank', ratchet = false) {
    const mat = new THREE.MeshStandardMaterial();
    builder.handGear({ kind, pos: [0, 1.53, 0], yaw: 0, signal: 'bypass', label: 'SERVICE BYPASS', seconds: 0.4, ratchet });
    const system = new HandGear(game, builder.data.handGear, { steel: mat, hullDark: mat, rubber: mat, hazard: mat });
    spawn(0, 0, 0.98);
    return system;
  }

  it.each(['lever', 'valve', 'crank'] as const)('latches a %s once and retains the signal through checkpoint reset', (kind) => {
    const control = gear(kind);
    const work = keys('KeyE');
    let signals = 0;
    game.script.onEmit = () => { signals++; };
    expect(physics.ray(vec(0, 1.44, 1.35), forward, 2, Q_FOOTING)).not.toBeNull();
    control.update(0.2, work);
    expect(control.engaged).toBe(true);
    expect(control.focused?.progress).toBeCloseTo(0.5);
    control.update(0.22, work);
    expect(game.flags.has('bypass')).toBe(true);
    control.reset();
    control.update(0.6, work);
    expect(control.focused).toBeNull();
    expect(signals).toBe(1);
  });

  it('offers nothing and ignores E while withheld, then works as usual', () => {
    const control = gear('lever'), work = keys('KeyE');
    control.withhold('bypass', true);
    control.update(0.6, work);
    expect(control.focused).toBeNull();
    expect(control.engaged).toBe(false);
    expect(control.turned('bypass')).toBe(0);
    control.withhold('bypass', false);
    control.update(0.6, work);
    expect(game.flags.has('bypass')).toBe(true);
  });

  it('walks into reach before turning, and never advances from prompt range alone', () => {
    builder.box([-4, -1, -4], [4, 0, 4], 'floor');
    const control = gear('valve'), work = keys('KeyE');
    game.handGear = control;
    player.teleport(vec(0, 0, 2), 0);
    frame(STILL, 4);
    control.update(dt, work);
    expect(control.focused).not.toBeNull();
    expect(control.workingGrip()).toBeNull();
    expect(control.turned('bypass')).toBe(0);
    for (let i = 0; i < 30 && !control.engaged; i++) {
      frame(work);
      control.update(dt, work);
    }
    expect(control.engaged).toBe(true);
    expect(player.eye().distanceTo(control.focused!.grip)).toBeLessThanOrEqual(T.suit.contactRange);
  });

  it('never steps off a ledge to reach a control', () => {
    builder.box([-2, -1, 1.7], [2, 0, 4], 'floor');
    const control = gear('lever'), work = keys('KeyE');
    game.handGear = control;
    player.teleport(vec(0, 0, 2), 0);
    frame(STILL, 4);
    for (let i = 0; i < 30; i++) { control.update(dt, work); frame(work); }
    expect(control.focused).not.toBeNull();
    expect(control.engaged).toBe(false);
    expect(player.pos.z).toBeCloseTo(2);
  });

  it('returns incomplete progress, obeys restraint, and cannot be worked through a wall', () => {
    const control = gear('lever');
    const work = keys('KeyE');
    control.update(0.2, work);
    player.yaw = Math.PI / 2;
    control.update(0.2, work);
    player.yaw = 0;
    control.update(0.1, work);
    expect(control.focused?.progress).toBeCloseTo(0.25);
    game.restraint.hold('guide');
    control.update(0.5, work);
    expect(control.engaged).toBe(false);
    game.restraint.release('guide');
    physics.addStaticBox(vec(0, 1.5, 0.54), vec(1, 0.8, 0.04));
    physics.step();
    control.update(0.8, work);
    expect(control.focused).toBeNull();
    expect(game.flags.has('bypass')).toBe(false);
  });

  it('holds a ratchet where it was let go', () => {
    const control = gear('crank', true), work = keys('KeyE');
    control.update(0.1, work);
    control.update(0.5, keys());
    expect(control.turned('bypass')).toBeCloseTo(0.25);
    control.update(0.32, work);
    expect(game.flags.has('bypass')).toBe(true);
  });

  it('refuses a locked control without moving it, and works on a fresh press once it is unlocked', () => {
    const control = gear('valve', true), work = keys('KeyE');
    control.lock('bypass', true);
    control.update(0.3, work);
    expect(control.refused).toBe(true);
    expect(control.engaged).toBe(false);
    expect(control.turned('bypass')).toBe(0);
    control.lock('bypass', false);
    control.update(0.3, work);
    expect(control.turned('bypass')).toBe(0);
    control.update(dt, keys());
    control.update(0.42, work);
    expect(game.flags.has('bypass')).toBe(true);
  });

  it('carries a control on the door it frees: the wheel moves with the door, and leaves nothing to bump into', () => {
    const control = gear('valve'), door = new THREE.Group();
    door.position.set(0.4, 0, -0.3);
    door.rotation.y = 0.6;
    const hub = () => { control.update(0.05, keys('KeyE')); return control.workingGrip()!.center.clone(); };
    const before = hub();
    control.carry('bypass', door);
    expect(hub().distanceTo(before)).toBeLessThan(0.001);
    door.position.x += 1;
    expect(hub().x).toBeCloseTo(before.x + 1);
    const inTheWay = () => physics.ray(vec(0, 1.44, 1.35), forward, 2, Q_FOOTING);
    expect(inTheWay()).not.toBeNull();
    control.update(0.4, keys('KeyE'));
    physics.step();
    expect(inTheWay()).toBeNull();
  });

  /** Aim from the eye at a point, then swing the view `yaw` radians off it. */
  function look(at: THREE.Vector3, yaw = 0) {
    const d = at.clone().sub(player.eye());
    player.yaw = Math.atan2(-d.x, -d.z) + yaw;
    player.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
  }

  it('focuses a control below the eye when the player faces it in plan, however they pitch the view', () => {
    builder.handGear({ kind: 'lever', pos: [0, 0.9, 0], yaw: 0, signal: 'low', label: 'LOW LEVER' });
    const mat = new THREE.MeshStandardMaterial();
    const control = new HandGear(game, builder.data.handGear, { steel: mat, hullDark: mat, rubber: mat, hazard: mat });
    spawn(0, 0, 0.98);
    for (const pitch of [0.35, 0, -0.2]) {
      player.yaw = 0; player.pitch = pitch;
      control.update(dt, keys());
      expect(control.focused).not.toBeNull();
      expect(player.forward().dot(control.focused!.grip.clone().sub(player.eye()).normalize())).toBeLessThan(T.climb.workAimDot);
    }
    player.yaw = Math.PI * 0.6; player.pitch = 0;
    control.update(dt, keys());
    expect(control.focused).toBeNull();
  });

  function button() {
    builder.box([-4, -1, -4], [4, 0, 4], 'floor');
    builder.handGear({ kind: 'button', pos: [0, 1.05, 0], yaw: 0, tilt: 1.1, signal: 'go', label: 'GO', interaction: { range: 3.4, aimDot: 0.86 } });
    const mat = new THREE.MeshStandardMaterial();
    const control = new HandGear(game, builder.data.handGear, { steel: mat, hullDark: mat, rubber: mat, hazard: mat });
    game.handGear = control;
    const run = (input: Input, seconds: number) => { for (let t = 0; t < seconds; t += dt) { frame(input); control.update(dt, input); } };
    return { control, run };
  }

  it('slaps a button on one tap, from a few steps off, and does it once however long E is held', () => {
    const { control, run } = button(), sent: string[] = [];
    game.script.onEmit = (signal: string) => { sent.push(signal); };
    spawn(0, 0, 2.4); look(vec(0, 1.05, 0)); run(STILL, 0.05);
    run(keys('KeyE'), dt / 2);
    expect(sent).toEqual([]);
    run(STILL, T.button.reachFor + T.button.seconds);
    expect(sent).toEqual(['go']);
    run(keys('KeyE'), 2);
    expect(sent).toEqual(['go']);
    expect(control.engaged).toBe(false);
  });

  it('gives up on a button it cannot get to, and hands control back', () => {
    const { control, run } = button();
    spawn(0, 0, 2.4); look(vec(0, 1.05, 0)); run(STILL, 0.05);
    physics.addStaticBox(vec(0, 0.3, 1.5), vec(2, 0.3, 0.1)); physics.step();
    run(keys('KeyE'), dt / 2); run(STILL, T.button.reachFor + 0.1);
    expect(game.flags.has('go')).toBe(false);
    expect(control.pressing).toBe(false);
  });

  it('focuses a control by its volume, the machine it is wired to, but never through a wall', () => {
    const volume = { center: [1.5, 1, -0.1] as [number, number, number], half: [0.6, 1, 0.4] as [number, number, number], yaw: 0.2 };
    builder.handGear({ kind: 'lever', pos: [0, 1.53, 0], yaw: 0, signal: 'drive', label: 'DRIVE', volume });
    builder.handGear({ kind: 'lever', pos: [-6, 1.53, 0], yaw: 0, signal: 'plain', label: 'PLAIN' });
    const mat = new THREE.MeshStandardMaterial();
    const control = new HandGear(game, builder.data.handGear, { steel: mat, hullDark: mat, rubber: mat, hazard: mat });
    spawn(0, 0, 2.2);
    const machine = vec(1.5, 1.1, -0.1);
    look(machine);
    expect(player.forward().dot(vec(0, 1.61, 0.24).sub(player.eye()).normalize())).toBeLessThan(T.climb.workAimDot);
    control.update(dt, keys());
    expect(control.focused?.def.signal).toBe('drive');
    look(machine, -0.9); // further right, away from the lever too
    control.update(dt, keys());
    expect(control.focused).toBeNull();
    look(machine);
    physics.addStaticBox(vec(0.9, 1.2, 1.15), vec(0.6, 1.2, 0.04));
    physics.step();
    control.update(dt, keys());
    expect(control.focused).toBeNull();
  });

  it('is never focused from behind its own face, where E could not reach it', () => {
    const volume = { center: [1, 1, -0.3] as [number, number, number], half: [0.6, 1, 0.5] as [number, number, number], yaw: 0 };
    builder.handGear({ kind: 'lever', pos: [0, 1.2, 0], yaw: 0, signal: 'drive', label: 'DRIVE', volume });
    const mat = new THREE.MeshStandardMaterial();
    const control = new HandGear(game, builder.data.handGear, { steel: mat, hullDark: mat, rubber: mat, hazard: mat });
    spawn(0, 0, 2);
    for (const [x, z, seen] of [[-1, 0.4, true], [-1, -0.2, false], [2.2, 0.4, true], [2.2, -0.2, false], [1, -1.4, false]] as const) {
      control.reset(); player.teleport(vec(x, 0, z), 0);
      for (const aim of [vec(0, 1.28, 0.24), vec(1, 1.2, -0.3)]) {
        control.reset(); look(aim); control.update(dt, keys());
        if (!seen) expect(control.focused, `${x}, ${z}`).toBeNull();
      }
      if (seen) { look(vec(0, 1.28, 0.24)); control.update(dt, keys()); expect(control.focused, `${x}, ${z}`).not.toBeNull(); }
    }
  });

  it('holds focus past the edge it was acquired at, so the prompt never flickers', () => {
    const control = gear('lever');
    player.teleport(vec(0, 0, 2.15), 0);
    frame(STILL, 2);
    const grip = vec(0, 1.61, 0.24);
    expect(player.eye().distanceTo(grip)).toBeGreaterThan(T.interact.nearRange * T.interact.stickyRange);
    const edge = Math.acos(T.climb.workAimDot) + 0.06; // just outside the aim cone, inside its sticky margin
    look(grip, edge);
    control.update(dt, keys());
    expect(control.focused).toBeNull();
    look(grip);
    control.update(dt, keys());
    expect(control.focused).not.toBeNull();
    look(grip, edge);
    control.update(dt, keys());
    expect(control.focused).not.toBeNull();
    look(grip, edge + 0.35);
    control.update(dt, keys());
    expect(control.focused).toBeNull();
  });

  it('allows a refused signal to be retried only after the key is released', () => {
    const control = gear('lever');
    let attempts = 0;
    game.script.onEmit = () => ++attempts > 1;
    const work = keys('KeyE');
    control.update(0.5, work);
    expect(game.flags.has('bypass')).toBe(false);
    control.update(0.5, work);
    expect(attempts).toBe(1);
    control.update(0.02, keys());
    control.update(0.5, work);
    expect(game.flags.has('bypass')).toBe(true);
    expect(attempts).toBe(2);
  });
});

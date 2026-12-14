import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Climb } from '../src/game/climb';
import type { Game } from '../src/game/game';
import { LevelBuilder } from '../src/game/level';
import { Physics, Q_WORLD } from '../src/game/physics';
import { buildHydroponics } from '../src/levels/hydroponics/build';
import { CAR_ROOF, GATE_X, LOBBY_FLOOR, SERVICE_CENTRE_Z, SERVICE_DOOR_X, SHAFT_RUNG_X, SHAFT_RUNG_Z, STRANDED_Y } from '../src/levels/hydroponics/layout';
import { buildTrolleyGate } from '../src/levels/hydroponics/quarantine-script';
import { GATE_UP, HATCH_X, HATCH_Z, LiftCar, ROOF_Y } from '../src/levels/shared/liftcar';
import { SERVICE_SILL, SPIRE } from '../src/levels/shared/spire-shaft';

const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const up = vec(0, 1, 0), east = vec(1, 0, 0), south = vec(0, 0, 1);
let physics: Physics;

beforeEach(async () => {
  physics = new Physics();
  await physics.init();
  const method = () => {};
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method }) }),
  });
});

afterEach(() => {
  physics.world.free();
  vi.unstubAllGlobals();
});

function makeCar(yaw = 0) {
  const material = new THREE.MeshStandardMaterial();
  const g = {
    physics, mats: new Proxy({}, { get: () => material }), scene: new THREE.Scene(),
    addLamp: (def: { pos: [number, number, number] }) => ({ def, pos: vec(...def.pos) }),
  } as unknown as Game;
  return new LiftCar(g, SPIRE.x, STRANDED_Y, SPIRE.z, yaw, { serviceRoof: true, gateUp: false });
}

describe('Spire Lift service roof', () => {
  it('moves the roof, glazing, and gate collision with the car and its yaw', () => {
    const car = makeCar(Math.PI / 2);
    const gate = () => physics.ray(car.local(0, 1.15, 1.55), east, 2, Q_WORLD);
    physics.step();
    expect(gate()?.dist).toBeCloseTo(0.935, 2);
    expect(physics.ray(car.local(-1.1, 1.55, 0.6), south, 2, Q_WORLD)?.dist).toBeCloseTo(1.345, 2);
    car.setGate(GATE_UP);
    car.place(STRANDED_Y + 1);
    physics.step();
    expect(gate()).toBeNull();
    expect(physics.traversalClear(car.local(0, 0.024, 2.1), car.local(0, 0.024, -2.0))).toBe(true);
    expect(physics.ray(car.local(-1.1, 1.55, 0.6), south, 2, Q_WORLD)?.dist).toBeCloseTo(1.345, 2);
    expect(physics.ray(car.local(-1.1, 1.55, 0.6), up, 2, Q_WORLD)?.point.y).toBeCloseTo(car.y + ROOF_Y - 0.18);
  });

  it('blocks the closed hatch and clears the full ascent lane as the lid swings away', () => {
    const car = makeCar();
    const feet = car.local(HATCH_X, 0.024, HATCH_Z + 0.58);
    const top = feet.clone().setY(CAR_ROOF + 0.024);
    physics.step();
    expect(physics.traversalClear(feet, top)).toBe(false);
    car.setHatch(1);
    physics.step();
    expect(physics.traversalClear(feet, top)).toBe(true);
  });
});

describe('Hydroponics shaft route', () => {
  it('tops out from both runs, supports the door approach, and allows a controlled return', () => {
    const builder = new LevelBuilder(physics);
    buildHydroponics(builder);
    const car = makeCar();
    car.setHatch(1);
    physics.step();
    const roofLadder = car.serviceLadder(), [shaftLadder] = builder.data.ladders;
    const climb = new Climb(), dt = 1 / 60;
    const climbRun = (ladder: typeof roofLadder, feet: THREE.Vector3) => {
      climb.reset();
      climb.grab(physics, [ladder], feet, ladder.out.clone().negate(), false);
      expect(climb.active).toBe(true);
      for (let i = 0; i < 100 && climb.active; i++) climb.move(physics, feet, 1, dt);
      expect(climb.active).toBe(false);
      expect(feet.y).toBeCloseTo(ladder.top.y + 0.024, 2);
    };

    // Start off centre and let the controller align as it climbs.
    const roof = car.local(HATCH_X + 0.36, 0.024, HATCH_Z + 0.86);
    climbRun(roofLadder, roof);
    const aftWalk = car.local(0.12, ROOF_Y + 0.024, HATCH_Z - 0.67);
    const next = vec(SHAFT_RUNG_X - 0.83, CAR_ROOF + 0.024, SHAFT_RUNG_Z + 0.19);
    expect(physics.traversalClear(roof, aftWalk)).toBe(true);
    expect(physics.traversalClear(aftWalk, next)).toBe(true);
    climbRun(shaftLadder, next);
    expect(physics.traversalClear(next, vec(SERVICE_DOOR_X + 1, next.y, SERVICE_CENTRE_Z))).toBe(true);
    expect(physics.ray(vec(SERVICE_DOOR_X + 1, SERVICE_SILL + 0.1, SERVICE_CENTRE_Z), up.clone().negate(), 0.3, Q_WORLD)?.point.y).toBeCloseTo(SERVICE_SILL, 2);

    climb.reset();
    climb.grab(physics, [shaftLadder], next, shaftLadder.out, true);
    expect(climb.active).toBe(true);
    for (let i = 0; i < 100 && climb.active; i++) climb.move(physics, next, -1, dt);
    expect(climb.active).toBe(false);
    expect(next.y).toBeCloseTo(CAR_ROOF + 0.024, 2);
    expect(physics.ray(next, up.clone().negate(), 0.15, Q_WORLD)?.point.y).toBeCloseTo(CAR_ROOF, 2);

    const hatchLip = car.local(HATCH_X + 0.18, ROOF_Y + 0.024, HATCH_Z - 0.56);
    expect(physics.traversalClear(next, aftWalk)).toBe(true);
    expect(physics.traversalClear(aftWalk, hatchLip)).toBe(true);
    climb.reset();
    climb.grab(physics, [roofLadder], hatchLip, roofLadder.out, true);
    expect(climb.active).toBe(true);
    for (let i = 0; i < 70 && climb.active; i++) climb.move(physics, hatchLip, -1, dt);
    expect(climb.active).toBe(false);
    expect(hatchLip.y).toBeCloseTo(STRANDED_Y + 0.024, 2);

    const catchDeck = physics.ray(vec(0.2, CAR_ROOF + 0.1, SPIRE.z - 3.25), up.clone().negate(), 0.5, Q_WORLD);
    expect(catchDeck?.point.y).toBeCloseTo(CAR_ROOF - 0.14, 2);
  });
});

describe('quarantine transfer route', () => {
  it('keeps the trolley lane closed until the hinged leaf swings clear', () => {
    const builder = new LevelBuilder(physics);
    buildHydroponics(builder);
    const material = new THREE.MeshStandardMaterial();
    const scene = new THREE.Scene();
    const gate = buildTrolleyGate({ physics, scene, mats: new Proxy({}, { get: () => material }) } as unknown as Game);
    physics.step();
    const lanes = [-90.98, -90.24, -89.53].map((z) => [
      vec(GATE_X - 1.07, LOBBY_FLOOR + 0.024, z), vec(GATE_X + 0.88, LOBBY_FLOOR + 0.024, z),
    ] as const);
    for (const [a, b] of lanes) expect(physics.traversalClear(a, b)).toBe(false);
    gate.pose(1);
    physics.step();
    for (const [a, b] of lanes) {
      expect(physics.traversalClear(a, b)).toBe(true);
      expect(physics.traversalClear(b, a)).toBe(true);
    }
    // The open leaf has a real collision volume along the side of the intake.
    expect(physics.ray(vec(28.45, LOBBY_FLOOR + 0.8, -90.5), south.clone().negate(), 1.35, Q_WORLD)?.point.z)
      .toBeCloseTo(-91.69, 2);
  });
});

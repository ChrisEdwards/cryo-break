import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Climb } from '../src/game/climb';
import type { Game } from '../src/game/game';
import { LevelBuilder } from '../src/game/level';
import { Physics, Q_FOOTING, Q_WORLD } from '../src/game/physics';
import { buildHydroponics } from '../src/levels/hydroponics/build';
import { CAR_ROOF, GATE_X, inShaft, LOBBY_FLOOR, NURSERY_HATCH, NURSERY_SILL, NURSERY_X, NURSERY_Z, SERVICE_CENTRE_Z, SERVICE_DOOR_X, SHAFT_RUNG_X, SHAFT_RUNG_Z, STRANDED_Y } from '../src/levels/hydroponics/layout';
import { NURSERY, NURSERY_RELEASE } from '../src/levels/hydroponics/nursery';
import { GALLERY, NURSERY_COOLANT, NURSERY_CRAWLERS, nurseryPoint, RAMPS } from '../src/levels/hydroponics/nursery-layout';
import { buildTrolleyGate } from '../src/levels/hydroponics/quarantine-script';
import { BASIN_FLOOR, BASIN_ICE, CHANNEL_Z, EAST_STAIR, HALL_FLOOR, TOWERS, WEST_STAIR, towerFoot } from '../src/levels/hydroponics/tower-layout';
import { towerGrips } from '../src/levels/hydroponics/tower-rails';
import { GATE_UP, HATCH_X, HATCH_Z, LiftCar, ROOF_Y } from '../src/levels/shared/liftcar';
import { SERVICE_SILL, SPIRE } from '../src/levels/shared/spire-shaft';
import { plantModel } from '../src/render/foliage-living/mesh';
import { kindOf, type LivingKind } from '../src/render/foliage-living/species';

const hangs = (kind: LivingKind) => !!kindOf(kind).hangs;
const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const up = vec(0, 1, 0), east = vec(1, 0, 0), south = vec(0, 0, 1);
/** An empty world for each test, and one with the whole level in it. Building the level takes seconds, and longer on a
 * busy machine, so it is built once: a test that puts something of its own in there takes it out again. */
let physics: Physics, deck: Physics, level: LevelBuilder;

beforeAll(async () => {
  deck = new Physics();
  await deck.init();
  level = new LevelBuilder(deck);
  buildHydroponics(level);
  deck.step();
});
afterAll(() => deck.world.free());

beforeEach(async () => {
  physics = new Physics();
  await physics.init();
  const method = () => {};
  vi.stubGlobal('document', {
    createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method, measureText: () => ({ width: 0 }) }) }),
  });
});

afterEach(() => {
  physics.world.free();
  vi.unstubAllGlobals();
});

function makeCar(yaw = 0, world = physics) {
  const material = new THREE.MeshStandardMaterial();
  const g = {
    physics: world, mats: new Proxy({}, { get: () => material }), scene: new THREE.Scene(),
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
  it('tells the shaft from the lobby beside it, where SPARK flies with the player again', () => {
    expect(inShaft(vec(SPIRE.x, STRANDED_Y, SPIRE.z))).toBe(true);
    expect(inShaft(vec(SHAFT_RUNG_X - 0.83, CAR_ROOF, SHAFT_RUNG_Z))).toBe(true);
    expect(inShaft(vec(SERVICE_DOOR_X + 1, SERVICE_SILL, SERVICE_CENTRE_Z))).toBe(false);
    expect(inShaft(vec(1.05, LOBBY_FLOOR, -93.93))).toBe(false); // the lobby's checkpoint
    expect(inShaft(vec(0.55, LOBBY_FLOOR, -97.02))).toBe(false); // the foot of the freight ramp
  });

  // The first build creates the full deck and its colliders on a cold CI worker.
  it('tops out from both runs, supports the door approach, and allows a controlled return', () => {
    const car = makeCar(0, deck);
    car.setHatch(1);
    deck.step();
    const roofLadder = car.serviceLadder(), [shaftLadder] = level.data.ladders;
    const climb = new Climb(), dt = 1 / 60;
    const climbRun = (ladder: typeof roofLadder, feet: THREE.Vector3) => {
      climb.reset();
      climb.grab(deck, [ladder], feet, ladder.out.clone().negate(), false);
      expect(climb.active).toBe(true);
      for (let i = 0; i < 100 && climb.active; i++) climb.move(deck, feet, 1, dt);
      expect(climb.active).toBe(false);
      expect(feet.y).toBeCloseTo(ladder.top.y + 0.024, 2);
    };

    // Start off centre and let the controller align as it climbs.
    const roof = car.local(HATCH_X + 0.36, 0.024, HATCH_Z + 0.86);
    climbRun(roofLadder, roof);
    const aftWalk = car.local(0.12, ROOF_Y + 0.024, HATCH_Z - 0.67);
    const next = vec(SHAFT_RUNG_X - 0.83, CAR_ROOF + 0.024, SHAFT_RUNG_Z + 0.19);
    expect(deck.traversalClear(roof, aftWalk)).toBe(true);
    expect(deck.traversalClear(aftWalk, next)).toBe(true);
    climbRun(shaftLadder, next);
    expect(deck.traversalClear(next, vec(SERVICE_DOOR_X + 1, next.y, SERVICE_CENTRE_Z))).toBe(true);
    expect(deck.ray(vec(SERVICE_DOOR_X + 1, SERVICE_SILL + 0.1, SERVICE_CENTRE_Z), up.clone().negate(), 0.3, Q_WORLD)?.point.y).toBeCloseTo(SERVICE_SILL, 2);

    climb.reset();
    climb.grab(deck, [shaftLadder], next, shaftLadder.out, true);
    expect(climb.active).toBe(true);
    for (let i = 0; i < 100 && climb.active; i++) climb.move(deck, next, -1, dt);
    expect(climb.active).toBe(false);
    expect(next.y).toBeCloseTo(CAR_ROOF + 0.024, 2);
    expect(deck.ray(next, up.clone().negate(), 0.15, Q_WORLD)?.point.y).toBeCloseTo(CAR_ROOF, 2);

    const hatchLip = car.local(HATCH_X + 0.18, ROOF_Y + 0.024, HATCH_Z - 0.56);
    expect(deck.traversalClear(next, aftWalk)).toBe(true);
    expect(deck.traversalClear(aftWalk, hatchLip)).toBe(true);
    climb.reset();
    climb.grab(deck, [roofLadder], hatchLip, roofLadder.out, true);
    expect(climb.active).toBe(true);
    for (let i = 0; i < 70 && climb.active; i++) climb.move(deck, hatchLip, -1, dt);
    expect(climb.active).toBe(false);
    expect(hatchLip.y).toBeCloseTo(STRANDED_Y + 0.024, 2);

    const catchDeck = deck.ray(vec(0.2, CAR_ROOF + 0.1, SPIRE.z - 3.25), up.clone().negate(), 0.5, Q_WORLD);
    expect(catchDeck?.point.y).toBeCloseTo(CAR_ROOF - 0.14, 2);
    deck.world.removeRigidBody(car.deck);
  });
});

describe('quarantine transfer route', () => {
  it('leaves both faces of the sealed lift shutter exposed', () => {

    const shaft = vec(SPIRE.x, SPIRE.landing + 1.75, SPIRE.south - 1.5);
    const lobby = vec(SPIRE.x, shaft.y, SPIRE.south + 2.1);
    expect(deck.ray(shaft, south, 4, Q_WORLD)?.point.z).toBeCloseTo(SPIRE.south + 0.41, 2);
    expect(deck.ray(lobby, south.clone().negate(), 4, Q_WORLD)?.point.z).toBeCloseTo(SPIRE.south + 0.63, 2);
  });

  it('keeps the trolley lane closed until the hinged leaf swings clear', () => {
    const material = new THREE.MeshStandardMaterial();
    const scene = new THREE.Scene();
    const gate = buildTrolleyGate({ physics: deck, scene, mats: new Proxy({}, { get: () => material }) } as unknown as Game);
    deck.step();
    const lanes = [-90.98, -90.24, -89.53].map((z) => [
      vec(GATE_X - 1.07, LOBBY_FLOOR + 0.024, z), vec(GATE_X + 0.88, LOBBY_FLOOR + 0.024, z),
    ] as const);
    for (const [a, b] of lanes) expect(deck.traversalClear(a, b)).toBe(false);
    gate.pose(1);
    deck.step();
    for (const [a, b] of lanes) {
      expect(deck.traversalClear(a, b)).toBe(true);
      expect(deck.traversalClear(b, a)).toBe(true);
    }
    // The open leaf has a real collision volume along the side of the intake.
    expect(deck.ray(vec(28.45, LOBBY_FLOOR + 0.8, -90.5), south.clone().negate(), 1.35, Q_WORLD)?.point.z)
      .toBeCloseTo(-91.69, 2);
  });
});

describe('propagation nursery connection', () => {
  it('joins the intake and nursery floors with supported, clear paths off centre', () => {
    const entry = level.data.doors.find((door) => door.id === NURSERY_HATCH);
    expect(entry?.openOn).toBe(NURSERY_RELEASE);
    const room = level.data.zones.find((z) => z.id === NURSERY)!;
    expect(room.sees).toContain(`nursery-intake@${NURSERY_HATCH}`);
    expect(level.data.zones.find((z) => z.id === 'nursery-intake')?.sees).toContain(`${NURSERY}@${NURSERY_HATCH}`);
    const down = up.clone().negate();
    for (const offset of [-0.8, 0, 0.8]) {
      const z = NURSERY_Z + offset;
      const threshold = [vec(NURSERY_X - 1, NURSERY_SILL + 0.042, z), vec(NURSERY_X + 1.56, NURSERY_SILL + 0.042, z)] as const;
      const ramps = Object.values(RAMPS).map(({ low, high }) => {
        const a = vec(...low), b = vec(...high), across = b.clone().sub(a).setY(0).normalize().cross(up).multiplyScalar(offset);
        return [a.clone().lerp(b, 0.03), b.clone().lerp(a, 0.03)].map((p) => p.add(across).addScaledVector(up, 0.06)) as [THREE.Vector3, THREE.Vector3];
      });
      for (const [a, b] of [threshold, ...ramps]) {
        expect(deck.traversalClear(a, b)).toBe(true);
        expect(deck.traversalClear(b, a)).toBe(true);
        expect(deck.ray(a, down, 0.14, Q_WORLD)).not.toBeNull();
        expect(deck.ray(b, down, 0.14, Q_WORLD)).not.toBeNull();
      }
    }
  });

  it('shows the first coolant stand and crawler from the loading landing, and hides the pair', () => {
    const first = vec(...NURSERY_COOLANT[0]!).addScaledVector(up, 0.60);
    const crawler = vec(...NURSERY_CRAWLERS[0]!).addScaledVector(up, 0.36);
    const eye = vec(...nurseryPoint(1.45, GALLERY + 1.62, 0));
    const wrenchApproach = vec(...nurseryPoint(11.6, 0.12, -0.5));
    expect(deck.los(eye, first)).toBe(true);
    expect(deck.los(eye, crawler)).toBe(true);
    // Nothing on the gallery, the ramp or the near end of the bay sees the second lesson.
    const [, second] = NURSERY_COOLANT.map((p) => vec(...p).addScaledVector(up, 0.60));
    for (const berth of NURSERY_CRAWLERS.slice(1)) {
      const body = vec(...berth).addScaledVector(up, 0.36);
      expect(body.distanceTo(second!)).toBeLessThan(3.2);
      for (const [x, y, z] of [[1.45, GALLERY, 0], [4, GALLERY, 0], [2.3, GALLERY, -6], [2.3, GALLERY, -11.5], [8, -0.4, 0], [12, -1.5, 2.5]] as const) {
        expect(deck.los(vec(...nurseryPoint(x, y + 1.62, z)), body), `${x}, ${z} sees ${berth}`).toBe(false);
      }
    }
    expect(deck.los(wrenchApproach, first)).toBe(true);
    expect(wrenchApproach.distanceTo(first)).toBeLessThan(2.3);
    expect(crawler.distanceTo(first)).toBeLessThan(3.2);
  });
});

describe('Tower Hall grow towers', () => {
  it('leaves space at every tower’s harvest cleats and keeps hanging crops above both floor heights', () => {
    const gardens = level.data.foliage.flatMap((def) => 'garden' in def && def.frozen ? [def.garden] : []);
    expect(gardens).toHaveLength(1);
    const plants = gardens[0]!, at = new THREE.Vector3();
    expect(plants.length).toBeGreaterThan(2_000);
    for (const [i, [x, z]] of TOWERS.entries()) {
      const stock = plants.filter(({ pos }) => Math.hypot(pos[0] - x, pos[2] - z) < 2);
      expect(stock.length, `tower ${i + 1}`).toBeGreaterThan(80);
      const gripRadius = Math.min(...towerGrips.grips.map(([gx, , gz]) => Math.hypot(gx - x, gz - z)));
      let canopyRadius = 0, vineTip = Infinity;
      for (const { kind, pos, yaw, scale } of stock) {
        // Whichever of its shapes the garden's dice give it, so all of them.
        for (let variant = 0; variant < 3; variant++) {
          const leaves = plantModel(kind, variant).levels[0]!.getAttribute('position');
          for (let k = 0; k < leaves.count; k += 7) {
            at.fromBufferAttribute(leaves, k).multiplyScalar(scale).applyAxisAngle(up, yaw);
            canopyRadius = Math.max(canopyRadius, Math.hypot(pos[0] + at.x - x, pos[2] + at.z - z));
            if (hangs(kind)) vineTip = Math.min(vineTip, pos[1] + at.y);
          }
        }
      }
      expect(gripRadius - canopyRadius, `tower ${i + 1} grip clearance`).toBeGreaterThan(0.19);
      const ground = towerFoot(i) === BASIN_FLOOR ? BASIN_ICE : towerFoot(i);
      expect(vineTip, `tower ${i + 1} vine clearance`).toBeGreaterThan(ground + 1.85);
    }
  });
});

describe('Tower Hall stair landings', () => {
  it('supports a full-width floor approach before the return-channel guardrail', () => {
    const down = vec(0, -1, 0), towardChannel = vec(0, 0, -1);
    for (const [bottom, top] of [WEST_STAIR, EAST_STAIR]) {
      const across = vec(top[2] - bottom[2], 0, bottom[0] - top[0]).normalize();
      for (const offset of [-1.8, 0, 1.8]) {
        const edge = vec(...bottom).addScaledVector(across, offset);
        for (const depth of [0.5, 2, 3.5]) {
          const probe = edge.clone().addScaledVector(towardChannel, depth).addScaledVector(up, 0.2);
          expect(deck.ray(probe, down, 0.3, Q_WORLD)?.point.y, `landing at ${probe.toArray()}`).toBeCloseTo(HALL_FLOOR, 2);
        }
        const guard = deck.ray(edge.addScaledVector(up, 0.72), towardChannel, 8, Q_FOOTING);
        expect(guard?.point.z).toBeGreaterThan(CHANNEL_Z + 2);
        expect(guard?.point.z).toBeLessThan(edge.z - 3.5);
      }
    }
  });
});

import { Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { LevelBuilder, zoneFor, type V3 } from '../src/game/level';
import { Physics, Q_WORLD } from '../src/game/physics';
import { buildHydroponics } from '../src/levels/hydroponics/build';
import { HEART, MAIN, MAIN_FOOT } from '../src/levels/hydroponics/heart-layout';
import {
  around, DECK_ARCS, DECKS, domeHeight, FINS, FIN_TIP, GANGWAY, HATCH_POST, HATCH_WHEEL, HIGH_SHELF, LADDERS, ladderFoot, LAST_CHECKPOINT, LAST_CLIMB, LAST_RUNGS_TOP,
  LAST_TOP, MOUTHS, onGangway, RISER, RISER_CHECKPOINT, RUNGS_AT, SIDE_HATCH, TANK, TANK_CHECKPOINT, TANK_DOOR, TANK_FLOOR, TANK_R, TOP_HATCH_OPEN, WAY_UP,
} from '../src/levels/hydroponics/riser-layout';
import { T } from '../src/tuning';

const DOWN = new Vector3(0, -1, 0);
const at = (p: V3, up = 0) => new Vector3(p[0], p[1] + up, p[2]);

describe('the riser and the water tank', () => {
  let physics: Physics, b: LevelBuilder;
  const sees = (from: Vector3, to: Vector3) => physics.los(from, to);
  beforeAll(async () => {
    physics = new Physics();
    await physics.init();
    const method = () => {};
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method, measureText: () => ({ width: 0 }) }) }) });
    b = new LevelBuilder(physics);
    buildHydroponics(b);
    physics.step();
    vi.unstubAllGlobals();
  });

  it('climbs from the garden to the Foundry without a gap: each ladder starts on the deck the last one reached', () => {
    const rungs = (y: number) => b.data.ladders.filter((l) => Math.hypot(l.base.x - MAIN.x, l.base.z - MAIN.z) < 4 && Math.abs(l.base.y - y) < 0.01);
    for (const { from, to } of [...LADDERS, { from: SIDE_HATCH.floor, to: TANK_FLOOR }, { from: HIGH_SHELF, to: LAST_RUNGS_TOP }]) {
      expect(rungs(from), `from ${from}`).toHaveLength(1);
      expect(rungs(from)[0].top.y).toBeCloseTo(to);
    }
  });

  it('gives a climber a clear lane up every ladder, and a landing at its head', () => {
    const outside = b.data.ladders.filter((l) => l.base.y < LAST_TOP && l.top.y < LAST_RUNGS_TOP && Math.hypot(l.base.x - MAIN.x, l.base.z - MAIN.z) < 4);
    expect(outside).toHaveLength(LADDERS.length + 1);
    for (const ladder of outside) {
      const lane = ladder.base.clone().addScaledVector(ladder.out, T.climb.standOff);
      expect(physics.traversalClear(lane.clone().setY(ladder.base.y + 0.05), lane.clone().setY(ladder.top.y + 0.03)), `lane from ${ladder.base.y}`).toBe(true);
      const head = ladder.top.clone().addScaledVector(ladder.out, -T.climb.stepIn);
      expect(physics.ray(head.clone().setY(ladder.top.y + 0.5), DOWN, 1, Q_WORLD)!.point.y).toBeCloseTo(ladder.top.y, 1);
      expect(physics.traversalClear(lane.clone().setY(ladder.top.y + 0.03), head.clone().setY(ladder.top.y + 0.03)), `over the lip at ${ladder.top.y}`).toBe(true);
    }
  });

  it('starts where the walk from the dock ends, and turns the same way all the way up', () => {
    expect(at(ladderFoot(LADDERS[0])).distanceTo(at(MAIN_FOOT))).toBeLessThan(3.2);
    DECK_ARCS.forEach(({ from, to }, i) => {
      expect(from).toBe(LADDERS[i].angle);
      expect(to).toBeLessThan(i < 2 ? LADDERS[i + 1].angle : SIDE_HATCH.angle);
      for (let deg = from - 12; deg > to + 8; deg -= 8) {
        const p = around(RUNGS_AT, deg, DECKS[i]);
        expect(physics.ray(at(p, 1), DOWN, 2, Q_WORLD)!.point.y, `deck ${i} at ${deg}`).toBeCloseTo(DECKS[i], 1);
        if (i < 2 && deg < LADDERS[i + 1].angle + 4) continue; // the next ladder rises here
        expect(physics.ray(at(p, 0.2), new Vector3(0, 1, 0), 2, Q_WORLD), `headroom on deck ${i} at ${deg}`).toBeNull();
      }
    });
  });

  it('puts each place in its own zone, inside the garden’s box and the tank’s', () => {
    const zone = ([x, y, z]: V3) => zoneFor(b.data.zones, x, y + 0.5, z);
    expect(zone(around(RUNGS_AT, 20, DECKS[2]))).toBe(HEART);
    expect(zone(RISER_CHECKPOINT)).toBe(RISER);
    expect(zone(TANK_CHECKPOINT)).toBe(TANK);
    for (const p of WAY_UP) expect(zone(p), String(p)).toBe(TANK);
    expect(zone(LAST_CHECKPOINT)).toBe(LAST_CLIMB);
  });

  it('shows the way out, over the player’s head, from the door', () => {
    const out = at(around(3.4, TANK_DOOR.angle, TANK_FLOOR), T.player.eye);
    // The gangway's far end, and the light that falls along it.
    expect(sees(out, at(onGangway(9.8, 1.4, HIGH_SHELF), 1.1))).toBe(true);
    const way = at(onGangway(8, 0, HIGH_SHELF)).sub(out), ahead = at(around(10, TANK_DOOR.angle, TANK_FLOOR), T.player.eye).sub(out);
    expect(way.setY(0).angleTo(ahead.setY(0)) * 180 / Math.PI).toBeLessThan(T.player.fov / 2);
  });

  it('leaves a ring to circle, clear of every fin, with a pipe ahead of the door and one behind the main', () => {
    const eye = (deg: number) => at(around(5, deg, TANK_FLOOR + 0.2), 1);
    for (let deg = 0; deg < 360; deg += 10) expect(sees(eye(deg), eye(deg + 10)), `the ring at ${deg}`).toBe(true);
    expect(FIN_TIP).toBeGreaterThan(MAIN.r + 5);
    expect(FINS.length).toBeLessThan(4);
    const door = at(around(3, TANK_DOOR.angle, TANK_FLOOR), T.player.eye);
    expect(sees(door, at(around(TANK_R - 0.8, MOUTHS[0], TANK_FLOOR), 1.2))).toBe(true);
    expect(sees(door, at(around(TANK_R - 0.8, MOUTHS[1], TANK_FLOOR), 1.2))).toBe(false);
  });

  it('has floor, headroom and no step all the way up to the hatch, and its wheel in reach at the end of the lane', () => {
    const line = WAY_UP.map((p) => at(p));
    let length = 0;
    for (let i = 1; i < line.length; i++) for (let t = 0; t < 1; t += 0.25) {
      const p = line[i - 1].clone().lerp(line[i], t), floor = physics.ray(p.clone().setY(p.y + 0.6), DOWN, 1.4, Q_WORLD);
      expect(Math.abs((floor?.point.y ?? -99) - p.y), `floor at ${p.toArray().map((n) => n.toFixed(1))}`).toBeLessThan(0.12);
      expect(physics.ray(p.clone().setY(p.y + 0.3), new Vector3(0, 1, 0), 1.9, Q_WORLD), `headroom at ${p.toArray().map((n) => n.toFixed(1))}`).toBeNull();
      length += line[i].distanceTo(line[i - 1]) / 4;
    }
    expect(length).toBeGreaterThan(55);
    expect(length).toBeLessThan(75);
    expect(domeHeight(TANK_R - 1.4) - HIGH_SHELF).toBeGreaterThan(2);
    const gear = b.data.handGear.find(({ signal }) => signal === TOP_HATCH_OPEN)!;
    expect(gear.ratchet).toBe(true);
    // Whoever runs the lane to its end has the wheel in front of them, and nothing beside it to catch on.
    const stand = at(WAY_UP[WAY_UP.length - 1], T.player.eye);
    expect(stand.distanceTo(at(HATCH_WHEEL))).toBeLessThan(T.climb.workRange);
    for (const side of [-0.5, 0, 0.5]) expect(physics.traversalClear(at(onGangway(6, side, HIGH_SHELF), 0.05), at(onGangway(2.8, side, HIGH_SHELF), 0.05)), `the lane at ${side}`).toBe(true);
    // SPARK waits in sight, out of the way of the hands.
    expect(sees(stand, at(HATCH_POST))).toBe(true);
    expect(at(HATCH_POST).distanceTo(at(HATCH_WHEEL))).toBeGreaterThan(1.2);
    expect(GANGWAY.width).toBeGreaterThanOrEqual(1.8);
  });
});

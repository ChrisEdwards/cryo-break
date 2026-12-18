import { Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Game } from '../src/game/game';
import { insidePoly, LevelBuilder, zoneFor, type V3 } from '../src/game/level';
import { Physics, Q_WORLD } from '../src/game/physics';
import { buildHydroponics } from '../src/levels/hydroponics/build';
import { heartRoof } from '../src/levels/hydroponics/heart';
import {
  AIRLOCK_ZONE, ARRIVAL, CONFESSION_DONE, CORRIDOR, CRADLE, DOCK_APPROACH, DOCK_DECK, DOCK_LAMP, DOCK_MARK, DOCK_TO_MAIN, GARDEN_LINE_HEARD,
  GARDEN_WELCOMED, GROUND, HEART, HEART_ARRIVAL, HEART_PASSAGE, HEART_PLAN, HEART_SECRET, MAIN, MAIN_FOOT, MAIN_RUNGS, MAIN_RUNGS_TOP, NOOK,
  PASSAGE_FROM, WALK_DOWN, WAY_IN,
} from '../src/levels/hydroponics/heart-layout';
import { heartBeats } from '../src/levels/hydroponics/heart-script';
import { JACKET_LANE, LANE_ROUTE } from '../src/levels/hydroponics/jacket-layout';
import { GARDEN_PORTAL, TENDING_DECK, TOWER_HALL } from '../src/levels/hydroponics/tower-layout';
import { T } from '../src/tuning';

const length = (line: V3[]) => line.slice(1).reduce((sum, [x, , z], i) => sum + Math.hypot(x - line[i][0], z - line[i][2]), 0);

describe('the Heart', () => {
  let physics: Physics, b: LevelBuilder;
  const eye = ([x, y, z]: V3) => new Vector3(x, y + T.player.eye, z);
  const sees = (from: Vector3, to: Vector3) => {
    const way = to.clone().sub(from), far = way.length();
    const hit = physics.ray(from, way.normalize(), far, Q_WORLD);
    return !hit || hit.point.distanceTo(from) > far - 0.05;
  };
  beforeAll(async () => {
    physics = new Physics();
    await physics.init();
    const method = () => {};
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method }) }) });
    b = new LevelBuilder(physics);
    buildHydroponics(b);
    physics.step();
    vi.unstubAllGlobals();
  }, 60_000);

  it('keeps every sightline from the hall out of the garden, with the hatch open', () => {
    const { x, w, sill } = GARDEN_PORTAL, hidden: V3[] = [];
    // Everything in the garden, and the passage past the airlock's own zone.
    for (let px = PASSAGE_FROM + 0.1; px < CORRIDOR.x1; px += 0.9) for (const pz of [CORRIDOR.north + 0.1, CORRIDOR.south - 0.1]) hidden.push([px, ARRIVAL + 1, pz]);
    hidden.push(HEART_ARRIVAL, [MAIN.x, ARRIVAL + 8, MAIN.z - MAIN.r - 0.1], [CRADLE[0], ARRIVAL + 2, CRADLE[2]]);
    for (let dx = -w / 2 + 0.15; dx < w / 2; dx += 0.4) for (const z of [-83.6, -86, -92, -105]) {
      const from = new Vector3(x + dx, (z > -84 ? sill : TENDING_DECK) + T.player.eye, z);
      for (const to of hidden) expect(sees(from, new Vector3(...to)), `${from.toArray()} sees ${to}`).toBe(false);
    }
  });

  it('shows no garden from the airlock, and the main and the dock from the top terrace', () => {
    for (const [x, y, z] of [[100, ARRIVAL, -80.6], [102, ARRIVAL, -77], [PASSAGE_FROM - 0.1, ARRIVAL, -77.9]] as V3[]) {
      for (let tx = 109.8; tx < 113.5; tx += 0.6) expect(sees(eye([x, y, z]), new Vector3(tx, ARRIVAL + 1.6, -73.2)), `${x} sees out at ${tx}`).toBe(false);
    }
    const out = eye(HEART_ARRIVAL);
    for (const y of [GROUND + 5, GROUND + 12, GROUND + 18]) expect(sees(out, new Vector3(MAIN.x + 0.5, y, MAIN.z - MAIN.r - 0.4)), `the main at ${y}`).toBe(true);
    expect(sees(eye([111.4, ARRIVAL, -69.6]), new Vector3(...DOCK_LAMP).setY(DOCK_LAMP[1] + 0.6))).toBe(true);
    expect(sees(eye(HEART_ARRIVAL), new Vector3(...DOCK_LAMP).setY(DOCK_LAMP[1] + 0.6)), 'the dock lamp from the door').toBe(true);
  });

  it('puts each place in the right zone, beside the rooms its box overlaps', () => {
    const zone = ([x, y, z]: V3) => zoneFor(b.data.zones, x, y + 0.5, z);
    expect(zone([100, ARRIVAL, -80.6])).toBe(AIRLOCK_ZONE);
    expect(zone([109, ARRIVAL, -77.9])).toBe(HEART_PASSAGE);
    for (const at of [...WALK_DOWN.slice(1), ...DOCK_TO_MAIN]) expect(zone(at), String(at)).toBe(HEART);
    for (const at of LANE_ROUTE.filter(([, y, z]) => y > 19 && z > -88 && z < -38)) expect([JACKET_LANE, TOWER_HALL], String(at)).toContain(zone(at));
  });

  it('keeps the walk at the length the scene is timed for, with floor under it and headroom over it', () => {
    expect(length(WALK_DOWN)).toBeGreaterThan(100);
    expect(length(WALK_DOWN)).toBeLessThan(118);
    expect(length(DOCK_TO_MAIN)).toBeCloseTo(46, -1);
    for (const [x, y, z] of [...WAY_IN, ...WALK_DOWN, ...DOCK_TO_MAIN]) {
      const floor = physics.ray(new Vector3(x, y + 1, z), new Vector3(0, -1, 0), 3, Q_WORLD);
      expect(Math.abs(floor!.point.y - y), `floor at ${x}, ${z}`).toBeLessThan(0.16);
      expect(physics.ray(new Vector3(x, y + 0.3, z), new Vector3(0, 1, 0), 2.3, Q_WORLD), `headroom at ${x}, ${z}`).toBeNull();
      if (z > -73) expect(heartRoof(x, z) - y).toBeGreaterThan(5);
    }
  });

  it('leaves the rungs clear above their guard, for the climb', () => {
    const [x, y, z] = MAIN_RUNGS;
    for (let up = 3.6; up < MAIN_RUNGS_TOP - y; up += 1.5) {
      expect(physics.ray(new Vector3(x, y + up, z - 3), new Vector3(0, 0, 1), 2.9, Q_WORLD), `rungs at ${up}`).toBeNull();
    }
    expect(physics.ray(new Vector3(x, y + 1.4, z - 3), new Vector3(0, 0, 1), 2.9, Q_WORLD), 'the guard').not.toBeNull();
    expect(Math.hypot(MAIN_FOOT[0] - x, MAIN_FOOT[2] - z)).toBeLessThan(4);
  });

  it('hides a store under the lookout that can be walked into', () => {
    const secret = b.data.triggers.find(({ id }) => id === HEART_SECRET)!;
    expect(secret.once).toBe(true);
    const x = (NOOK.door[0] + NOOK.door[1]) / 2;
    expect(physics.ray(new Vector3(x, GROUND + 1, NOOK.front + 3), new Vector3(0, 0, -1), 5, Q_WORLD)).toBeNull();
    expect(insidePoly(HEART_PLAN, x, NOOK.back)).toBe(true);
  });
});

describe('the scene in the Heart', () => {
  /** The beats with the world faked: where the player is, what has been said, and the guided moment. */
  function scene() {
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: vi.fn(), strokeRect: vi.fn(), fillText: vi.fn() }) }) });
    const flags = new Set<string>(), lines: { text: string; opts: { group: string; onStart?: () => void } }[] = [];
    let moment: { opts: { valid(): boolean; onStart(): void; onEnd(reason: string): void }; handle: { state: string; cancel: () => void } } | undefined;
    let talking: string | undefined;
    const told = vi.fn();
    const g = {
      flags, enemies: [] as unknown[], fx: { sparkBurst: vi.fn() }, zone: { id: HEART } as { id: string }, time: { now: 0 },
      projectiles: { clearEnemy: vi.fn() },
      player: { pos: new Vector3(...HEART_ARRIVAL), dead: false, grounded: true, shove: new Vector3(), teleport: vi.fn() },
      spark: { position: new Vector3(...HEART_ARRIVAL), lookAt: vi.fn(), rotateY: vi.fn() }, sparkEye: { emissiveIntensity: 3 },
      hud: { visorFog: vi.fn() }, guide: { busy: false }, checkpoint: { pos: new Vector3(), yaw: 0 },
      scene: { add: vi.fn() }, tagZone: vi.fn(), lamps: [], addLamp: () => ({ gain: 1 }),
      emit: (id: string) => flags.add(id),
      say: (_who: string, text: string, opts: { group: string; onStart?: () => void }) => {
        if (lines.some((line) => line.text === text)) return;
        lines.push({ text, opts });
        talking = opts.group;
        opts.onStart?.();
      },
      dialogue: { current: null, queue: [] as unknown[], pending: (group: string) => Number(talking === group), readTime: () => 4 },
      guided: (_aim: unknown, script: unknown[], opts: NonNullable<typeof moment>['opts']) => {
        told(script.length);
        const handle = { state: 'active', cancel: () => end('cancelled') };
        moment = { opts, handle };
        opts.onStart();
        return handle;
      },
    };
    const end = (reason: string) => { const was = moment!; moment = undefined; was.handle.state = 'ended'; was.opts.onEnd(reason); };
    const beats = heartBeats(g as unknown as Game);
    const wait = (seconds: number) => { for (let t = 0; t < seconds; t += 0.05) { g.time.now += 0.05; beats.update(0.05); beats.placeSpark(0.05); } };
    const stand = ([x, y, z]: V3) => g.player.pos.set(x, y, z);
    return { g, beats, lines, told, wait, stand, end, hush: () => { talking = undefined; }, confessing: () => moment !== undefined };
  }

  it('waits for both lines and a beat, even for a player who is already on the dock', () => {
    const s = scene();
    s.stand(DOCK_MARK);
    s.wait(T.heart.welcomeAfter + 0.2);
    expect(s.lines).toHaveLength(1);
    s.wait(10); // SPARK is still talking
    expect(s.lines).toHaveLength(1);
    s.hush(); s.wait(T.heart.lineGap - 0.3);
    expect(s.lines).toHaveLength(1);
    s.wait(0.6);
    expect(s.lines).toHaveLength(2);
    s.wait(10); // and now HALCYON
    expect(s.told).not.toHaveBeenCalled();
    s.hush(); s.wait(T.heart.confessAfter - 0.3);
    expect(s.told).not.toHaveBeenCalled();
    s.wait(0.6);
    expect(s.confessing()).toBe(true);
    expect(s.told).toHaveBeenCalledWith(11);
  });

  it('holds HALCYON’s line for the beds, but not for ever', () => {
    const s = scene();
    s.wait(2); s.hush();
    s.wait(T.heart.lineBy - 1);
    expect(s.lines).toHaveLength(1);
    s.wait(1.5);
    expect(s.lines).toHaveLength(2);
  });

  it('is still told to a player who steps out after the welcome and comes back', () => {
    const s = scene();
    s.wait(2); s.hush(); s.wait(1);
    s.g.zone = { id: AIRLOCK_ZONE }; s.wait(1);
    s.g.zone = { id: HEART }; s.stand(DOCK_MARK); s.wait(T.heart.flight + 3);
    s.hush(); s.wait(T.heart.confessAfter + 0.5);
    expect(s.confessing()).toBe(true);
  });

  for (const [reason, told] of [['done', true], ['skipped', true], ['died', false], ['cancelled', false]] as const) {
    it(`${told ? 'is over once' : 'can be told again after being'} ${reason}`, () => {
      const s = scene();
      for (const flag of [GARDEN_WELCOMED, GARDEN_LINE_HEARD]) s.g.flags.add(flag);
      s.wait(T.heart.flight + 3); // SPARK flies home
      s.stand(DOCK_MARK); s.wait(T.heart.confessAfter + 0.3);
      expect(s.confessing()).toBe(true);
      expect(s.g.checkpoint.pos.toArray()).toEqual(DOCK_APPROACH);
      expect(insidePoly(DOCK_DECK, DOCK_APPROACH[0], DOCK_APPROACH[2])).toBe(false);
      s.end(reason);
      expect(s.g.flags.has(CONFESSION_DONE)).toBe(told);
      expect(s.g.checkpoint.pos.toArray()).toEqual(told ? DOCK_MARK : DOCK_APPROACH);
      s.wait(T.heart.flight + 4);
      expect(s.told).toHaveBeenCalledTimes(told ? 1 : 2);
      s.g.sparkEye.emissiveIntensity = 3; s.beats.update(0.05);
      expect(s.g.sparkEye.emissiveIntensity).toBeGreaterThan(2.9);
    });
  }

  it('puts a robot that rode in on the player back outside, and makes it let go', () => {
    const s = scene();
    const robot = (z: number) => ({ dead: false, alerted: true, pos: new Vector3(100, TENDING_DECK, z), chest: new Vector3(), standDown: vi.fn(), warp: vi.fn() });
    const [inside, outside] = [robot(-81), robot(-90)];
    s.g.enemies.push(inside, outside);
    s.g.zone = { id: AIRLOCK_ZONE };
    s.beats.update(0.05);
    for (const e of [inside, outside]) { expect(e.standDown).toHaveBeenCalledOnce(); expect(e.alerted).toBe(false); }
    expect(inside.warp.mock.calls[0][0].z).toBeLessThan(-86);
    expect(outside.warp).not.toHaveBeenCalled();
  });

  it('holds fire only past the hatch', () => {
    const s = scene();
    expect(s.beats.sheltered()).toBe(true);
    s.g.zone = { id: AIRLOCK_ZONE };
    expect(s.beats.sheltered()).toBe(true);
    s.g.zone = { id: TOWER_HALL };
    expect(s.beats.sheltered()).toBe(false);
  });
});

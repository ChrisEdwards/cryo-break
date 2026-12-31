import { Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Game } from '../src/game/game';
import type { GuideLine } from '../src/game/guided';
import { insidePoly, LevelBuilder, zoneFor, type V3 } from '../src/game/level';
import { Physics, Q_MOVE_ENEMY, Q_MOVE_PLAYER, Q_SHOT_ENEMY, Q_SHOT_PLAYER, Q_WORLD } from '../src/game/physics';
import { HANDRAILS, HEART_WAYS, WALKS } from '../src/levels/hydroponics/heart-ground';
import { inTheWay, specimen } from '../src/levels/shared/garden-planter';
import { buildHydroponics } from '../src/levels/hydroponics/build';
import {
  AIRLOCK_ZONE, ARRIVAL, CONFESSION_DONE, CORRIDOR, CRADLE, DOCK_APPROACH, DOCK_DECK, DOCK_LAMP, DOCK_MARK, DOCK_TO_MAIN, GARDEN_INVITED, GARDEN_LINE_HEARD,
  GARDEN_WELCOMED, GROUND, HEART, HEART_ARRIVAL, HEART_PASSAGE, HEART_PLAN, heartRoof, HEART_SECRET, MAIN, MAIN_FOOT, NOOK, PATHS,
  PASSAGE_FROM, toDock, WALK_DOWN, WALK_LENGTH, walked, WAY_IN,
} from '../src/levels/hydroponics/heart-layout';
import { heartBeats } from '../src/levels/hydroponics/heart-script';
import { JACKET_LANE, LANE_ROUTE } from '../src/levels/hydroponics/jacket-layout';
import { GARDEN_DOOR, GARDEN_OPEN, GARDEN_PORTAL, TENDING_DECK, TOWER_HALL } from '../src/levels/hydroponics/tower-layout';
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
  /** The ways again, 4 cm narrower all round. */
  const HEART_WAYS_INSIDE = HEART_WAYS.map((way) => {
    const signed = way.plan.reduce((s, [x, z], i) => { const [u, w] = way.plan[(i + 1) % way.plan.length]!; return s + x * w - u * z; }, 0);
    return { floor: way.floor, plan: way.plan.map(([x, z], i): [number, number] => {
      const [ax, az] = way.plan.at(i - 1)!, [cx, cz] = way.plan[(i + 1) % way.plan.length]!, dx = cx - ax, dz = cz - az, run = Math.hypot(dx, dz) || 1, k = 0.04 * Math.sign(signed);
      return [x - dz / run * k, z + dx / run * k];
    }) };
  });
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

  // The ramps were once drawn inside out: solid underfoot, and a hole to look at.
  it('stops bodies at every handrail and lets shots through', () => {
    for (const line of HANDRAILS) for (let i = 1; i < line.length; i++) for (const up of [0.45, 0.8]) {
      const [a, c] = [new Vector3(...line[i - 1]!), new Vector3(...line[i]!)], across = new Vector3(a.z - c.z, 0, c.x - a.x).normalize();
      for (const side of [across, across.clone().negate()]) {
        const from = a.clone().lerp(c, 0.5).addScaledVector(side, -0.35).setY((a.y + c.y) / 2 + up), hit = (query: number) => physics.ray(from, side, 0.7, query);
        for (const body of [Q_MOVE_PLAYER, Q_MOVE_ENEMY]) expect(hit(body), `body at ${from.toArray()}`).toBeTruthy();
        for (const shot of [Q_SHOT_PLAYER, Q_SHOT_ENEMY]) expect(hit(shot), `shot at ${from.toArray()}`).toBeNull();
      }
    }
  });

  it('draws the floor wherever the walk is solid, facing up and level with it', () => {
    const cells = new Map<string, number[][]>(), key = (x: number, z: number) => `${Math.floor(x)} ${Math.floor(z)}`;
    for (const [mat, list] of b.geometry()) if (!/^(decal|emi_)|lens|leaf/.test(mat)) for (const g of list) {
      const p = g.getAttribute('position'), index = g.index, n = index ? index.count : p.count, v = (i: number) => { const k = index ? index.getX(i) : i; return [p.getX(k), p.getY(k), p.getZ(k)] as V3; };
      for (let i = 0; i < n; i += 3) {
        const [a, c, d] = [v(i), v(i + 1), v(i + 2)], up = (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]);
        if (up < 1e-6 || Math.max(a[1], c[1], d[1]) < GROUND - 0.2 || Math.min(a[1], c[1], d[1]) > ARRIVAL + 0.6) continue;
        const xs = [a[0], c[0], d[0]], zs = [a[2], c[2], d[2]], tri = [...a, ...c, ...d];
        if (Math.max(...xs) < 62 || Math.min(...xs) > 138 || Math.max(...zs) < -80 || Math.min(...zs) > -28) continue;
        for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) for (let z = Math.floor(Math.min(...zs)); z <= Math.max(...zs); z++) {
          const cell = key(x, z); if (!cells.has(cell)) cells.set(cell, []); cells.get(cell)!.push(tri);
        }
      }
    }
    const drawn = (x: number, z: number) => (cells.get(key(x, z)) ?? []).flatMap(([ax, ay, az, cx, cy, cz, dx, dy, dz]) => {
      const den = (cz - dz) * (ax - dx) + (dx - cx) * (az - dz), u = ((cz - dz) * (x - dx) + (dx - cx) * (z - dz)) / den, w = ((dz - az) * (x - dx) + (ax - dx) * (z - dz)) / den;
      return u >= -1e-6 && w >= -1e-6 && u + w <= 1 + 1e-6 ? [u * ay + w * cy + (1 - u - w) * dy] : [];
    });
    const holes: string[] = []; let looked = 0;
    for (const route of [WALK_DOWN, DOCK_TO_MAIN]) for (let i = 1; i < route.length; i++) {
      const [ax, ay, az] = route[i - 1]!, [cx, cy, cz] = route[i]!, run = Math.hypot(cx - ax, cz - az);
      for (let s = 0; s < run; s += 0.3) for (let off = -2; off <= 2; off += 0.4) {
        const t = s / run, x = ax + (cx - ax) * t + (cz - az) / run * off + 0.013, z = az + (cz - az) * t - (cx - ax) / run * off + 0.017, y = ay + (cy - ay) * t;
        const floor = physics.ray(new Vector3(x, y + 0.7, z), new Vector3(0, -1, 0), 1.6, Q_WORLD)?.point.y;
        // Not off the walk's own level, not wading, and not nearer a wall than a body can stand.
        if (floor === undefined || Math.abs(floor - y) > 0.3 || floor < GROUND - 0.05) continue;
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, w]) => physics.ray(new Vector3(x, floor + 0.9, z), new Vector3(u, 0, w), 0.3, Q_WORLD))) continue;
        looked++;
        if (!drawn(x, z).some((h) => h > floor - 0.05 && h < floor + 0.09)) holes.push(`${x.toFixed(1)}, ${floor.toFixed(2)}, ${z.toFixed(1)}`);
      }
    }
    expect(looked).toBeGreaterThan(4000);
    expect(holes).toEqual([]);
  });

  it('grows nothing in the way down to the dock, from its floor to over your head', () => {
    const garden = b.data.foliage.map((f) => 'garden' in f ? f.garden : []).find((g) => g.some((p) => p.kind === 'lotus'))!;
    expect(garden.length).toBeGreaterThan(2000);
    // A leaf's tip may brush the edge.
    const deep = garden.filter((p) => inTheWay(p, specimen(p).levels[0]!.getAttribute('position').array, HEART_WAYS_INSIDE));
    expect(deep.map((p) => `${p.kind} at ${p.pos.map((n) => n.toFixed(1)).join(', ')}`)).toEqual([]);
    // And it still grows right up beside it.
    const beside = garden.filter((p) => !HEART_WAYS.some(({ plan }) => insidePoly(plan, p.pos[0], p.pos[2])) && HEART_WAYS.some(({ plan }) => plan.some(([x, z]) => Math.hypot(x - p.pos[0], z - p.pos[2]) < 0.9)));
    expect(beside.length).toBeGreaterThan(150);
  }, 60_000);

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
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: vi.fn(), strokeRect: vi.fn(), fillText: vi.fn(), measureText: () => ({ width: 0 }) }) }) });
    const flags = new Set<string>(), lines: { text: string; opts: { group: string; onStart?: () => void } }[] = [];
    let moment: { target: () => Vector3; lines: GuideLine[]; opts: { valid(): boolean; onStart(): void; onEnd(reason: string): void }; handle: { state: string; cancel: () => void } } | undefined;
    let talking: string | undefined;
    const told = vi.fn(), door = { def: { id: GARDEN_DOOR }, open: 1, base: new Vector3(100, TENDING_DECK + 2.11, -83.95) };
    const g = {
      flags, enemies: [] as unknown[], fx: { sparkBurst: vi.fn() }, zone: { id: HEART } as { id: string }, time: { now: 0 },
      projectiles: { clearEnemy: vi.fn() },
      player: { pos: new Vector3(...HEART_ARRIVAL), dead: false, grounded: true, shove: new Vector3(), teleport: vi.fn() },
      spark: { position: new Vector3(...HEART_ARRIVAL), lookAt: vi.fn(), rotateY: vi.fn() }, sparkEye: { emissiveIntensity: 3 },
      hud: { visorFog: vi.fn(), objective: vi.fn() }, guide: { busy: false }, checkpoint: { pos: new Vector3(), yaw: 0 },
      doors: [door], doorShuts: new Set<string>(),
      scene: { add: vi.fn() }, tagZone: vi.fn(), lamps: [], addLamp: () => ({ gain: 1 }),
      emit: (id: string) => flags.add(id),
      say: (_who: string, text: string, opts: { group: string; onStart?: () => void }) => {
        if (lines.some((line) => line.text === text)) return;
        lines.push({ text, opts });
        talking = opts.group;
        opts.onStart?.();
      },
      dialogue: { current: null, queue: [] as unknown[], pending: (group: string) => Number(talking === group), readTime: () => 4 },
      guided: (target: () => Vector3, script: GuideLine[], opts: NonNullable<typeof moment>['opts']) => {
        told(script.length);
        const handle = { state: 'active', cancel: () => end('cancelled') };
        moment = { target, lines: script, opts, handle };
        opts.onStart();
        return handle;
      },
    };
    const end = (reason: string) => { const was = moment!; moment = undefined; was.handle.state = 'ended'; was.opts.onEnd(reason); };
    const beats = heartBeats(g as unknown as Game);
    const wait = (seconds: number) => { for (let t = 0; t < seconds; t += 0.05) { g.time.now += 0.05; beats.update(0.05); beats.placeSpark(0.05); } };
    const stand = ([x, y, z]: V3) => g.player.pos.set(x, y, z);
    return { g, door, beats, lines, told, wait, stand, end, hush: () => { talking = undefined; }, moment: () => moment, confessing: () => moment !== undefined };
  }

  it('waits for every line and a beat, even for a player who is already on the dock', () => {
    const s = scene();
    s.stand(DOCK_MARK);
    s.wait(T.heart.welcomeAfter + 0.2);
    expect(s.lines).toHaveLength(1);
    s.wait(10); // SPARK is still talking
    expect(s.lines).toHaveLength(1);
    s.hush(); s.wait(T.heart.inviteAfter + 0.3);
    expect(s.lines).toHaveLength(2);
    s.wait(10); // and inviting
    expect(s.lines).toHaveLength(2);
    s.hush(); s.wait(T.heart.lineGap - 0.3);
    expect(s.lines).toHaveLength(2);
    s.wait(0.6);
    expect(s.lines).toHaveLength(3);
    s.wait(10); // and now HALCYON
    expect(s.told).not.toHaveBeenCalled();
    s.hush(); s.wait(T.heart.confessAfter - 0.3);
    expect(s.told).not.toHaveBeenCalled();
    s.wait(0.6);
    expect(s.confessing()).toBe(true);
    expect(s.told).toHaveBeenCalledWith(12);
  });

  /** On the ground under the balcony, where a player who jumps it lands. */
  const JUMPED: V3 = [112, GROUND, -65];
  /** Everything said, SPARK waiting at his dock, and the player where they jumped down. */
  const invited = () => {
    const s = scene();
    s.stand(JUMPED);
    s.wait(2); s.hush(); s.wait(T.heart.inviteAfter + 0.1); s.hush();
    s.wait(T.heart.flight + 1); s.hush(); s.wait(0.2);
    expect(s.lines).toHaveLength(3);
    return s;
  };
  const marker = (s: ReturnType<typeof scene>) => s.g.hud.objective.mock.lastCall?.[0] as Vector3 | null | undefined;

  /** Invited on the top terrace, with SPARK leading the way down. */
  const led = () => {
    const s = scene();
    s.wait(2); s.hush(); s.wait(T.heart.inviteAfter + 0.1); s.hush();
    return s;
  };
  const stroll = (s: ReturnType<typeof scene>, speed: number, each = () => {}, points = WALK_DOWN) => {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!, c = points[i]!, n = Math.ceil(length([a, c]) / speed / 0.05);
      for (let k = 0; k < n; k++) { s.stand(a.map((v, axis) => v + (c[axis]! - v) * k / n) as unknown as V3); s.wait(0.05); each(); }
    }
  };
  const along = (s: ReturnType<typeof scene>) => walked(s.g.spark.position.clone().setY(s.g.spark.position.y - T.heart.leadHeight).toArray());

  it('says HALCYON’s line to a player who never leaves the top terrace', () => {
    const s = led();
    s.wait(T.heart.lineGap + 0.5);
    expect(s.lines[2]!.text).toContain('the day they wake');
  });

  it('leads the player down the walk: off to their right, waiting when they stop, ahead of a run', () => {
    const s = led();
    s.wait(4); s.hush(); s.wait(20);
    const start = walked(HEART_ARRIVAL)!, ahead = along(s)!;
    expect(ahead - start).toBeGreaterThan(T.heart.lead - 1);
    expect(ahead - start).toBeLessThan(T.heart.lead + 1);
    expect(s.g.spark.position.x).toBeLessThan(HEART_ARRIVAL[0] - 7); // west, on the right of the view from the door
    for (const speed of [4, 11]) {
      const run = led(); let least = Infinity;
      run.wait(3); run.hush();
      stroll(run, speed, () => { const p = run.g.player.pos.toArray(), at = walked(p)!; if (at > 4 && at < WALK_LENGTH - T.heart.lead - 4) least = Math.min(least, along(run)! - at); });
      expect(least, `at ${speed} m/s`).toBeGreaterThan(3.5);
      run.stand(DOCK_MARK); run.wait(3); run.hush(); run.wait(T.heart.confessAfter + 0.5);
      expect(run.confessing(), `at ${speed} m/s`).toBe(true);
      expect(run.lines).toHaveLength(3); // never called, never nagged
    }
  });

  it('flies smoothly down the walk, over the head of a player who passes him, and onto his dock', () => {
    const s = led(), last = s.g.spark.position.clone(); let fastest = 0;
    stroll(s, 11, () => { fastest = Math.max(fastest, s.g.spark.position.distanceTo(last) / 0.05); last.copy(s.g.spark.position); });
    for (let t = 0; t < 4; t += 0.05) { s.wait(0.05); fastest = Math.max(fastest, s.g.spark.position.distanceTo(last) / 0.05); last.copy(s.g.spark.position); }
    expect(fastest).toBeLessThan(26);
    expect(last.distanceTo(new Vector3(...CRADLE))).toBeLessThan(1);
  });

  it('gives up leading a player who jumps down, and goes straight to his dock', () => {
    const s = led();
    s.wait(3); s.stand(JUMPED); s.wait(T.heart.flight + 0.5);
    expect(s.g.spark.position.distanceTo(new Vector3(...CRADLE))).toBeLessThan(5);
  });

  it('comes back for a player who died on the way down', () => {
    const s = led();
    stroll(s, 8, undefined, WALK_DOWN.slice(0, 8));
    s.stand(HEART_ARRIVAL); s.beats.onRespawn(); s.wait(3);
    expect(along(s)! - walked(HEART_ARRIVAL)!).toBeLessThan(T.heart.lead + 1);
  });

  it('marks SPARK from the moment he leaves until the player joins him', () => {
    const s = scene();
    s.wait(2);
    expect(marker(s)).toBeUndefined();
    s.stand(JUMPED); s.hush(); s.wait(T.heart.inviteAfter + 1);
    const flying = marker(s)!, height = flying.y - s.g.spark.position.y;
    expect(Math.hypot(flying.x - s.g.spark.position.x, flying.z - s.g.spark.position.z)).toBeLessThan(0.6);
    expect(height).toBeGreaterThan(0.5);
    s.wait(T.heart.flight);
    expect(marker(s)!.distanceTo(new Vector3(...CRADLE))).toBeLessThan(5);
    s.stand(DOCK_MARK); s.wait(0.1);
    expect(marker(s)).toBeNull();
  });

  it('waits up in sight, and comes down to a player who is near', () => {
    const s = invited();
    expect(s.g.spark.position.y).toBeGreaterThan(GROUND + 3);
    s.stand(DOCK_APPROACH); s.wait(0.2);
    s.stand([DOCK_MARK[0], GROUND, DOCK_MARK[2] + 3]); s.wait(T.heart.lower + 0.2);
    expect(s.g.spark.position.y).toBeLessThan(CRADLE[1] + 0.8);
  });

  it('calls a player who gets no nearer, once', () => {
    const lost = invited(), before = lost.lines.length;
    lost.wait(T.heart.callAfter - 1);
    expect(lost.lines).toHaveLength(before);
    lost.wait(2);
    expect(lost.lines.at(-1)!.text).toBe('Over here, Engineer. Across the pond.');
    lost.hush(); lost.wait(60);
    expect(lost.lines).toHaveLength(before + 1);
  });

  it('turns back a player who tries the main first', () => {
    const s = invited();
    s.stand(MAIN_FOOT); s.wait(T.heart.atMainFor + 0.2);
    expect(s.lines.at(-1)!.text).toBe('Not yet. Come see me first.');
    s.hush(); s.wait(5);
    expect(s.lines).toHaveLength(4);
  });

  it('counts the way left along the terraces, and straight across the ground', () => {
    const left = WALK_DOWN.map(toDock);
    left.slice(1).forEach((far, i) => expect(far, `point ${i + 1}`).toBeLessThan(left[i]!));
    expect(left.at(-1)).toBeCloseTo(0);
    expect(toDock([100, GROUND, -42])).toBeLessThan(21);
    expect(toDock([100, ARRIVAL + 6, -50])).toBe(Infinity);
    WALK_DOWN.map((at) => walked(at)!).forEach((at, i, all) => { if (i) expect(at, `point ${i}`).toBeGreaterThan(all[i - 1]!); });
    expect(walked(DOCK_MARK)).toBeCloseTo(WALK_LENGTH);
    expect(walked(JUMPED)).toBeUndefined();
  });

  it('carries every joint of the walk on from one piece to the next', () => {
    const ends = ([l, r]: [number, number][]) => [0, 1 / 3, 2 / 3, 1].map((k) => [l![0] + (r![0] - l![0]) * k, l![1] + (r![1] - l![1]) * k]);
    WALKS.forEach(({ left, right }, i) => {
      const { from, to } = PATHS[i]!;
      for (const [seam, k] of [[from, 0], [to, left.length - 1]] as const) if (seam) expect(ends([left[k]!, right[k]!])).toEqual(ends(seam));
      // No panel is a wedge, and the walk never pinches between two stations.
      for (let k = 1; i && k < left.length; k++) {
        const wide = Math.hypot(left[k]![0] - right[k]![0], left[k]![1] - right[k]![1]), was = Math.hypot(left[k - 1]![0] - right[k - 1]![0], left[k - 1]![1] - right[k - 1]![1]);
        expect(Math.abs(wide - was), `walk ${i}, station ${k}`).toBeLessThan(1);
        expect(wide).toBeGreaterThan(2.6);
        for (const edge of [left, right]) expect(Math.hypot(edge[k]![0] - edge[k - 1]![0], edge[k]![1] - edge[k - 1]![1]), `walk ${i}, station ${k}`).toBeGreaterThan(0.25);
      }
    });
  });

  it('is still told to a player who steps out after the welcome and comes back', () => {
    const s = scene();
    s.wait(2); s.hush(); s.wait(1); s.hush();
    s.g.zone = { id: AIRLOCK_ZONE }; s.wait(1);
    expect(marker(s)).toBeNull();
    s.g.zone = { id: HEART }; s.stand(DOCK_MARK); s.wait(T.heart.flight + 3);
    s.hush(); s.wait(T.heart.confessAfter + 0.5);
    expect(s.confessing()).toBe(true);
  });

  for (const [reason, told] of [['done', true], ['skipped', true], ['died', false], ['cancelled', false]] as const) {
    it(`${told ? 'is over once' : 'can be told again after being'} ${reason}`, () => {
      const s = scene();
      for (const flag of [GARDEN_WELCOMED, GARDEN_INVITED, GARDEN_LINE_HEARD]) s.g.flags.add(flag);
      s.stand(JUMPED); s.wait(T.heart.flight + 3); // SPARK flies home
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

  it('sends the player on with his last words: told from there, even if they die before control comes back', () => {
    const s = scene();
    for (const flag of [GARDEN_WELCOMED, GARDEN_INVITED, GARDEN_LINE_HEARD]) s.g.flags.add(flag);
    s.stand(JUMPED); s.wait(T.heart.flight + 3);
    s.stand(DOCK_MARK); s.wait(T.heart.confessAfter + 0.3);
    const { target, lines } = s.moment()!, last = lines.at(-1)!;
    expect(last.text).toContain("The pipe's empty.");
    const offMain = () => target().distanceTo(new Vector3(MAIN.x, GROUND, MAIN.z));
    last.onStart!(); s.wait(0.5);
    expect(s.g.flags.has(CONFESSION_DONE)).toBe(false);
    expect(target().distanceTo(s.g.spark.position)).toBeLessThan(0.01);
    s.wait(4 + T.heart.turnAway);
    expect(s.g.flags.has(CONFESSION_DONE)).toBe(true);
    expect(offMain()).toBeLessThan(5);
    s.end('died'); s.stand(DOCK_MARK); s.wait(8);
    expect(s.told).toHaveBeenCalledTimes(1);
    s.stand(MAIN_FOOT); s.wait(4); // and he still leaves his dock to follow
    expect(s.beats.placeSpark(0.05)).toBe(false);
  });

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

  it('shuts the garden hatch behind the player and never on them, and never locks them out', () => {
    const s = scene(), shut = () => s.g.doorShuts.has(GARDEN_DOOR);
    const at = (zone: string, z: number, spark = z) => { s.g.zone = { id: zone }; s.stand([100, TENDING_DECK, z]); s.g.spark.position.set(100, TENDING_DECK + 2, spark); s.beats.update(0.05); };
    s.g.flags.add(GARDEN_OPEN);
    at(TOWER_HALL, -90); expect(shut()).toBe(false);
    at(AIRLOCK_ZONE, -82.3); expect(shut(), 'under the hatch').toBe(false);
    at(AIRLOCK_ZONE, -80, -84); expect(shut(), 'with SPARK still outside').toBe(false);
    s.wait(T.heart.hatchWaits + 0.2); expect(shut(), 'it waits for him, but not for ever').toBe(true);
    at(AIRLOCK_ZONE, -80); expect(shut()).toBe(true);
    at(AIRLOCK_ZONE, -80, -83); expect(shut(), 'SPARK floating back over the line').toBe(true);
    s.door.open = 0.4;
    at(AIRLOCK_ZONE, -82.3); expect(shut(), 'back under it on its way down').toBe(false);
    at(AIRLOCK_ZONE, -80); s.door.open = 0;
    at(AIRLOCK_ZONE, -82.3); expect(shut(), 'walking up to it once it is down').toBe(true);
    at(TOWER_HALL, -83.4); expect(shut(), 'right up against it, where the zone is already the hall').toBe(true);
    for (const zone of [HEART_PASSAGE, HEART]) { at(zone, -70); expect(shut(), zone).toBe(true); }
    at(TOWER_HALL, -90); expect(shut(), 'put back in the hall').toBe(false);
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

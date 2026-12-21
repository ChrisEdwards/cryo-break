import { describe, expect, it } from 'vitest';
import { offsetRoute, passes, vault, walk, yawFor, OFF_CENTRE, STEP, type Key, type Point, type Walker } from '../src/dev/playtest';

/** where `key` takes you at `yaw`: the same forward and right as Player.update */
function wish(key: Key, yaw: number): [number, number] {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  if (key === 'KeyW') return [fx, fz];
  if (key === 'KeyD') return [-fz, fx];
  if (key === 'KeyA') return [fz, -fx];
  return [0, 0];
}

/** a flat floor, a body at 10 m/s, and whatever `blocked` says is solid */
function body(start: Point, opts: { blocked?: (x: number, z: number) => boolean; floor?: (x: number, z: number) => number; heldFrames?: number } = {}) {
  const pos = { x: start[0], y: start[1], z: start[2] }, pressed: Key[] = [];
  let held = opts.heldFrames ?? 0;
  const walker: Walker = {
    pos,
    grounded: true,
    held: () => (held > 0 ? 'guide' : null),
    frame(yaw, keys) {
      pressed.push(...keys);
      if (held > 0) { held--; return; }
      for (const k of keys) {
        const [dx, dz] = wish(k, yaw), x = pos.x + dx * 10 * STEP, z = pos.z + dz * 10 * STEP;
        if (!opts.blocked?.(x, z)) { pos.x = x; pos.z = z; pos.y = opts.floor?.(x, z) ?? pos.y; }
      }
    },
  };
  return { walker, pressed };
}

const corner: Point[] = [[0, 0, 0], [0, 0, -10], [8, 0, -10]];

describe('playtest walking', () => {
  it('faces so that each key heads for the target', () => {
    for (const key of ['KeyW', 'KeyA', 'KeyD'] as const) {
      for (const angle of [0, 0.7, 1.9, 3.1, -2.2]) {
        const dx = Math.cos(angle), dz = Math.sin(angle), [wx, wz] = wish(key, yawFor(key, dx, dz));
        expect(wx).toBeCloseTo(dx);
        expect(wz).toBeCloseTo(dz);
      }
    }
  });

  it('walks a route round a corner, forwards or strafing', () => {
    for (const strafe of [undefined, 'KeyA', 'KeyD'] as const) {
      const { walker, pressed } = body(corner[0]!);
      const r = walk(walker, corner, strafe);
      expect(r.ok).toBe(true);
      expect(r.metres).toBeGreaterThanOrEqual(16);
      expect(new Set(pressed)).toEqual(new Set([strafe ?? 'KeyW']));
    }
  });

  it('says where it snagged and what it was heading for', () => {
    const r = walk(body(corner[0]!, { blocked: (x) => x > 3 }).walker, corner);
    expect(r).toMatchObject({ ok: false, problem: 'snag', waypoint: 2, to: corner[2] });
    expect(r.at![0]).toBeCloseTo(3, 0);
  });

  it('notices a fall through the floor', () => {
    const r = walk(body(corner[0]!, { floor: (_x, z) => (z < -4 ? -9 : 0) }).walker, corner);
    expect(r).toMatchObject({ ok: false, problem: 'fell' });
  });

  it('holds Space through a guided moment without counting the time, and gives up on one that never ends', () => {
    const free = walk(body(corner[0]!).walker, corner);
    const { walker, pressed } = body(corner[0]!, { heldFrames: 120 });
    const r = walk(walker, corner);
    expect(r.ok).toBe(true);
    expect(r.seconds).toBe(free.seconds);
    expect(pressed).toContain('Space');
    expect(walk(body(corner[0]!, { heldFrames: 1e9 }).walker, corner).problem).toBe('held');
  });

  it('runs every route both ways, off-centre on both sides and strafing', () => {
    expect(passes(corner).map((p) => p.name)).toEqual(['there', 'back', 'left', 'right', 'strafe', 'strafe-back']);
    expect(passes(corner)[1]!.points).toEqual([...corner].reverse());
    const [a, b] = [offsetRoute(corner, OFF_CENTRE), offsetRoute(corner, -OFF_CENTRE)];
    for (let i = 0; i < corner.length; i++) {
      expect(Math.hypot(a[i]![0] - corner[i]![0], a[i]![2] - corner[i]![2])).toBeCloseTo(OFF_CENTRE);
      expect(Math.hypot(a[i]![0] - b[i]![0], a[i]![2] - b[i]![2])).toBeCloseTo(OFF_CENTRE * 2);
    }
  });

  it('has well-formed spots and routes in every level', () => {
    const files = import.meta.glob('../src/levels/*/playtest.json', { import: 'default', eager: true }) as Record<string, { spots?: Record<string, { from: number[] }>; routes?: Record<string, number[][]> }>;
    expect(Object.keys(files).length).toBeGreaterThan(0);
    for (const [file, { spots, routes }] of Object.entries(files)) {
      for (const s of Object.values(spots ?? {})) expect(s.from, file).toHaveLength(3);
      for (const [name, points] of Object.entries(routes ?? {})) {
        expect(points.length, `${file} ${name}`).toBeGreaterThan(1);
        for (const p of points) expect(p, `${file} ${name}`).toHaveLength(3);
      }
    }
  });
});

/** a jumping body: gravity, a full jump, an optional ceiling over the deck and a guard rail at x = 2 */
function jumper(o: { ceiling?: number; guard?: number; perch?: boolean }) {
  const pos = { x: 0, y: 0, z: 0 }, G = 26, JUMP = 1.35, H = 1.8;
  let vy = 0, grounded = true;
  const floorAt = (x: number) => (x < 2.1 ? 0 : o.perch && x > 3 ? 0 : -5);
  const walker: Walker = {
    pos, get grounded() { return grounded; }, held: () => null,
    frame(yaw, keys, press = []) {
      if (press.includes('Space') && grounded) { vy = Math.sqrt(2 * G * JUMP); grounded = false; }
      vy -= G * STEP;
      let y = pos.y + vy * STEP;
      if (o.ceiling !== undefined && y + H > o.ceiling) { y = o.ceiling - H; vy = Math.min(vy, 0); }
      const x = keys.includes('KeyW') ? pos.x + 10 * STEP : pos.x;
      const guarded = (o.guard ?? 1.05) > y && pos.x <= 1.6 && x > 1.6; // the body's front meets the rail
      if (!guarded) pos.x = x;
      const f = floorAt(pos.x);
      if (y <= f) { y = f; vy = 0; grounded = true; } else grounded = false;
      pos.y = y;
    },
  };
  return walker;
}

describe('playtest vaulting', () => {
  const over: Point = [2, 1, 0];
  it('passes when there is headroom to clear the rail', () => {
    const r = vault(jumper({}), over, 1.35);
    expect(r.ok).toBe(true); expect(r.rise).toBeGreaterThan(1.2);
  });
  it('blames the ceiling when the jump is cut short', () => {
    const r = vault(jumper({ ceiling: 2.7 }), over, 1.35);
    expect(r.problem).toBe('ceiling');
  });
  it('blames the guard when a full jump still cannot clear it', () => {
    expect(vault(jumper({ guard: 1.6 }), over, 1.35).problem).toBe('blocked');
  });
  it('calls out a ledge at deck height beyond the rail', () => {
    expect(vault(jumper({ perch: true }), [2, 1, 0], 1.35).problem).toBe('perched');
  });
});

import { describe, it, expect, beforeAll, vi } from 'vitest';
import * as THREE from 'three';
import { Physics, Q_WORLD, RAPIER } from '../src/game/physics';
import { Wasp } from '../src/game/enemies';
import { LevelBuilder, type LevelData, type V3 } from '../src/game/level';
import { EVERY_LEVEL as LEVELS } from '../src/dev/every-level';
import { T } from '../src/tuning';
import { SPIRE } from '../src/levels/wake-cycle/build';
import { createCraneCabBody } from '../src/levels/wake-cycle/coldstorage';
import { makeSpireCar } from '../src/levels/shared/spire-shaft';
import { STRANDED_Y } from '../src/levels/hydroponics/layout';
import { LAST_CLIMB } from '../src/levels/hydroponics/riser-layout';
import type { Game } from '../src/game/game';

const v = (a: V3) => new THREE.Vector3(...a);
const inBox = (p: THREE.Vector3, min: V3, max: V3) => p.x >= min[0] && p.x <= max[0] && p.y >= min[1] - 0.5 && p.y <= max[1] && p.z >= min[2] && p.z <= max[2];

/** build a level into its own physics world */
async function build(id: string) {
  const physics = new Physics();
  await physics.init();
  const b = new LevelBuilder(physics);
  LEVELS.find((l) => l.id === id)!.build(b);
  // build() needs materials for every bucket; a placeholder proves all geometry merges
  const mats = new Proxy({}, { get: () => new THREE.MeshBasicMaterial() }) as Record<string, THREE.Material>;
  expect(b.build(mats).children.length).toBeGreaterThan(5);
  if (id === 'wake-cycle') createCraneCabBody(physics);
  // Hydroponics starts inside the stranded lift car, which its script builds
  if (id === 'hydroponics') {
    const method = () => {};
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method, measureText: () => ({ width: 0 }) }) }) });
    makeSpireCar({
      physics, mats, scene: new THREE.Scene(), addLamp: (d: { pos: V3 }) => ({ def: d, pos: v(d.pos) }),
    } as unknown as Game, STRANDED_Y, false);
    vi.unstubAllGlobals();
  }
  physics.world.step(); // flush collider broad-phase
  return { physics, level: b.data };
}

describe('campaign', () => {
  it('level ids are unique and numbered in order', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    LEVELS.forEach((l, i) => expect(l.number).toBe(i + 1));
  });
  it('the first level is playable (a blockout can never be the only way in)', () => expect(LEVELS[0]!.status).toBe('playable'));
});

for (const def of LEVELS) describe(`Level ${def.number} (${def.id}) integrity`, () => {
  let physics: Physics, level: LevelData;
  // Full geometry and collider builds take ten seconds alone, and several times that on a busy machine or a CI runner.
  beforeAll(async () => { ({ physics, level } = await build(def.id)); });
  const floorBelow = (p: THREE.Vector3, max = 3) => { const h = physics.ray(p, new THREE.Vector3(0, -1, 0), max, Q_WORLD); return h ? h.dist : Infinity; };
  const insideSolid = (p: THREE.Vector3) => { let hit = false; physics.world.intersectionsWithPoint(p, () => { hit = true; return false; }, undefined, Q_WORLD); return hit; };

  it('has zones, and each checkpoint lies inside its own zone, or at its door in a room it sees', () => {
    expect(level.zones.length).toBeGreaterThan(0);
    for (const z of level.zones) {
      const seen = (z.sees ?? []).filter((s) => s.includes('@')).map((s) => s.split('@')[0]);
      const homes = level.zones.filter((o) => o === z || seen.includes(o.id));
      expect(homes.some((o) => inBox(v(z.checkpoint), o.min, o.max)), `checkpoint of ${z.id}`).toBe(true);
    }
  });
  it('every checkpoint and the start stand on a floor in open space', () => {
    for (const p of [...level.zones.map((z) => z.checkpoint), level.start]) {
      expect(floorBelow(v(p).add(new THREE.Vector3(0, 0.5, 0))), `floor under ${p}`).toBeLessThan(0.7);
      expect(insideSolid(v(p).add(new THREE.Vector3(0, 1.0, 0))), `chest clear at ${p}`).toBe(false);
    }
  });
  it('no pickup is buried in geometry, and each has a floor beneath it', () => {
    for (const pk of level.pickups) {
      expect(insideSolid(v(pk.pos)), `${pk.kind} at ${pk.pos} inside solid`).toBe(false);
      expect(floorBelow(v(pk.pos), 4), `${pk.kind} at ${pk.pos} floating`).toBeLessThan(4);
    }
  });
  it('every spawn point is in open space; walkers have a floor', () => {
    for (const s of [...level.waves.flatMap((w) => w.waves.flat()), ...level.dormant]) {
      expect(insideSolid(v(s.pos).add(new THREE.Vector3(0, s.type === 'wasp' ? 0 : 1.1, 0))), `${s.type} at ${s.pos} inside solid`).toBe(false);
      // hanging robots (on a hook, in a vent) drop when released: they need a floor somewhere under them, not at their feet
      if (s.hang || s.type === 'attendant') expect(floorBelow(v(s.pos), 30), `${s.type} hanging at ${s.pos} over nothing`).toBeLessThan(30);
      else if (s.type !== 'wasp') expect(floorBelow(v(s.pos).add(new THREE.Vector3(0, 0.5, 0))), `${s.type} at ${s.pos} no floor`).toBeLessThan(0.8);
    }
  });
  it('leaves room for Wasp rotors when placed or recovered at a spawn point', () => {
    const shape = new RAPIER.Ball(Wasp.clearanceRadius);
    const rotation = new THREE.Quaternion();
    for (const s of [...level.waves.flatMap((w) => w.waves.flat()), ...level.dormant]) {
      if (s.type !== 'wasp') continue;
      const origin = v(s.pos);
      for (const y of [origin.y, origin.y + 0.06]) {
        origin.y = y;
        const hit = physics.world.intersectionWithShape(origin, rotation, shape, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, Q_WORLD);
        expect(hit, `rotor clearance at ${origin.toArray()}`).toBeNull();
      }
    }
  });
  it('every grav-lift lands on a floor', () => {
    for (const l of level.lifts) expect(floorBelow(v(l.to).add(new THREE.Vector3(0, 0.6, 0)), 1.5), `lift to ${l.to}`).toBeLessThan(1.2);
  });
  it('wave and unlock references resolve', () => {
    // a wave starts from a trigger volume, a scripted event, or another wave finishing
    const ids = new Set([...(def.events ?? []), ...level.triggers.map((t) => t.id), ...level.waves.filter((w) => w.arrive).map((w) => w.trigger), ...level.handGear.map((h) => h.signal), ...level.waves.map((w) => w.onDone).filter((x): x is string => !!x)]);
    for (const w of level.waves) expect(ids.has(w.trigger), `trigger ${w.trigger}`).toBe(true);
    for (const k of [...level.pickups.map((p) => p.lockedUntil), ...level.doors.map((d) => d.lockedUntil)]) if (k) expect(ids.has(k), `unlock ${k}`).toBe(true);
    for (const d of level.doors) if (d.openOn) expect(ids.has(d.openOn), `open ${d.id} on ${d.openOn}`).toBe(true);
  });
  // Hydroponics ends by script at the top of the last climb; the others end at the button that starts their lift, or an exit trigger
  it('has an exit', () => expect(level.handGear.some((h) => h.signal === 'exit' || h.signal === 'freight_go') || level.triggers.some((t) => t.id === 'exit') || level.zones.some((z) => z.id === LAST_CLIMB)).toBe(true));
  it('sound emitters that follow a lamp point at a real lamp', () => {
    for (const s of level.sounds) if (s.lamp !== undefined) expect(level.lamps[s.lamp]).toBeDefined();
  });
});

let level: LevelData;
beforeAll(async () => { ({ level } = await build('wake-cycle')); });

describe('Level 1 specifics', () => {
  it('has all zones A-G', () => {
    expect(level.zones.map((z) => z.id).sort().join('')).toBe('ABCDEG');
  });

  it('no softlock: each keycard is reachable without needing itself', () => {
    const zoneOf = (p: V3) => level.zones.find((z) => inBox(v(p), z.min, z.max))?.id;
    // doors into each zone and the card they need
    const needs: Record<string, string | undefined> = { D: undefined, E: 'cyan', G: 'amber' };
    const cyan = level.pickups.find((p) => p.kind === 'card_cyan')!;
    const amber = level.pickups.find((p) => p.kind === 'card_amber')!;
    expect(needs[zoneOf(cyan.pos)!]).toBeUndefined();
    expect(needs[zoneOf(amber.pos)!]).toBe('cyan');
    expect(amber.lockedUntil).toBe('crane_docked');
    expect(level.lifts.some((l) => zoneOf(l.from) === 'E')).toBe(false);
    expect(level.doors.find((d) => d.card === 'cyan')).toBeTruthy();
    expect(level.doors.find((d) => d.card === 'amber')?.lockedUntil).toBe('purge_done');
  });

  it('every room you fight in has a live HULL ΔT panel reading DECK 2, so the hidden heat shows as you fight (todo 4.b)', () => {
    const hull = level.screens.filter((s) => s.kind === 'hullDT');
    for (const s of hull) expect(s.deck).toBe('DECK 2');
    const zoneOf = (p: V3) => level.zones.find((z) => inBox(v(p), z.min, z.max))?.id;
    const rooms = new Set(hull.map((s) => zoneOf(s.pos)));
    for (const z of ['A', 'B', 'C', 'E']) expect(rooms.has(z), `a panel in zone ${z}`).toBe(true);
  });

  it('the atrium\'s first fight ends in an event (HALCYON\'s first warning hangs off it, todo 4.c)', () => {
    expect(level.waves.find((w) => w.id === 'atriumIntro')?.onDone).toBe('atrium_clear');
  });

  it('releases the crane objective after the Cold Storage fight', () => {
    expect(level.waves.find((w) => w.id === 'coldA')?.onDone).toBe('cold_clear');
  });

  it('replaces the Cold Storage Scatter-Blaster with cells and preserves the ice secret', () => {
    expect(level.pickups.some((p) => p.kind === 'scatter')).toBe(false);
    expect(level.fracts.some((f) => f.id === 'scatterIce')).toBe(false);
    expect(level.pickups.some((p) => p.kind === 'cells' && p.pos[0] === 24.2 && p.amount === 40)).toBe(true);
    expect(level.fracts.find((f) => f.id === 'S3ice')?.secret).toBe('S3');
  });

  it('the thaw-corridor pit is too wide to walk but crossable with jump + dash', () => {
    const pit = level.pits.find((p) => p.min[2] < -30 && p.max[2] > -50)!; // the thaw corridor's (the pod bay's stacks have their own)
    const gap = pit.max[2] - pit.min[2];
    expect(gap).toBeGreaterThan(5);
    expect(gap).toBeLessThan(12);
  });

  it('keeps docked Wasps and usable coolant behind the post-trench shutter', () => {
    const shutter = level.doors.find((d) => d.id === 'corridor_shutter')!;
    const landing = level.triggers.find((t) => t.id === shutter.openOn)!;
    const trench = level.pits.find((p) => p.max[2] === -36)!;
    const reserve = level.waves.find((w) => w.id === 'corridorReserve')!;
    const coolant = level.canisters.filter((p) => p[2] < shutter.pos[2] && p[2] > -60);
    expect(landing.max[2]).toBeLessThan(trench.min[2]);
    expect(reserve.arrive).toBeFalsy();
    expect(reserve.trigger).toBe('corridor_release');
    expect(reserve.waves.flat()).toHaveLength(2);
    expect(coolant).toHaveLength(2);
    for (const wasp of reserve.waves.flat()) {
      expect(wasp.hang).toBe(true);
      expect(wasp.pos[2]).toBeLessThan(shutter.pos[2]);
      expect(coolant.some((p) => v(p).add(new THREE.Vector3(0, 0.6, 0)).distanceTo(v(wasp.pos)) < 3.2)).toBe(true);
    }
  });

  it('knows what you are standing on (footstep sounds)', () => {
    const at = (x: number, y: number, z: number) => LevelBuilder.surfaceAt(level, x, y, z);
    expect(at(2.5, 0, -10)).toBe('slate');       // pod bay: tiles down the nave
    expect(at(3, 0, -13)).toBe('rubberTile');    // the mat at the bench
    expect(at(1.2, 0, -10)).toBe('checker');     // plate beside the grating
    expect(at(0, 0.02, -10)).toBe('grate');      // the coolant trench's grating down the middle of the bay
    expect(at(0, 0, -74)).toBe('grate');         // atrium bridge
    expect(at(-27, 0, -81)).toBe('lino');        // med-deck
    expect(at(35, 0.06, -80)).toBe('ice');       // cold storage ice sheet
    expect(at(-15.25, 3, -70.5)).toBe('grate');  // halfway up the catwalk ramp
    expect(level.sounds.length).toBeGreaterThan(40);
    for (const s of level.sounds) if (s.lamp !== undefined) expect(level.lamps[s.lamp]).toBeDefined();
  });
});

describe('spire lift start button', () => {
  it('waits for the button: walking aboard starts nothing', () => {
    expect(level.triggers.some((t) => t.id === 'exit')).toBe(false);
    const { pos: [x, y, z], yaw } = level.handGear.find((h) => h.signal === 'exit')!;
    // It stands inside the car, and its face looks back toward the gate, so you see it as you board.
    expect(Math.abs(x - SPIRE.x)).toBeLessThan(2.4);
    expect(z).toBeGreaterThan(-107.4); expect(z).toBeLessThan(-104.5);
    expect(Math.cos(yaw)).toBeGreaterThan(0.7);
    // A glove reaches it: the hand counts as on it within contactRange of the eye.
    expect(T.player.eye - (y - SPIRE.y0 + 0.08)).toBeLessThan(T.suit.contactRange - 0.05);
  });
});

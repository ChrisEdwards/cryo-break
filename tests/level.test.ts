import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { Physics, Q_WORLD } from '../src/game/physics';
import { LevelBuilder, buildLevel1, type LevelData, type V3 } from '../src/game/level';

let physics: Physics;
let level: LevelData;
const v = (a: V3) => new THREE.Vector3(...a);
const inBox = (p: THREE.Vector3, min: V3, max: V3) => p.x >= min[0] && p.x <= max[0] && p.y >= min[1] - 0.5 && p.y <= max[1] && p.z >= min[2] && p.z <= max[2];

function floorBelow(p: THREE.Vector3, max = 3) {
  const h = physics.ray(p, new THREE.Vector3(0, -1, 0), max, Q_WORLD);
  return h ? h.dist : Infinity;
}
function insideSolid(p: THREE.Vector3) {
  let hit = false;
  physics.world.intersectionsWithPoint(p, () => { hit = true; return false; }, undefined, Q_WORLD);
  return hit;
}

beforeAll(async () => {
  physics = new Physics();
  await physics.init();
  const b = new LevelBuilder(physics);
  buildLevel1(b);
  level = b.data;
  // build() needs materials for every bucket; a placeholder proves all geometry merges
  const mats = new Proxy({}, { get: () => new THREE.MeshBasicMaterial() }) as Record<string, THREE.Material>;
  expect(b.build(mats).children.length).toBeGreaterThan(5);
  physics.world.step(); // flush collider broad-phase
});

describe('Level 1 integrity', () => {
  it('has all zones A-G', () => {
    expect(level.zones.map((z) => z.id).sort().join('')).toBe('ABCDEG');
  });

  it('every checkpoint and the start stand on a floor in open space', () => {
    for (const p of [...level.zones.map((z) => z.checkpoint), level.start]) {
      const feet = v(p).add(new THREE.Vector3(0, 0.5, 0));
      expect(floorBelow(feet), `floor under ${p}`).toBeLessThan(0.7);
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
    const spawns = [...level.waves.flatMap((w) => w.waves.flat()), ...level.dormant];
    for (const s of spawns) {
      const center = v(s.pos).add(new THREE.Vector3(0, s.type === 'wasp' ? 0 : 1.1, 0));
      expect(insideSolid(center), `${s.type} at ${s.pos} inside solid`).toBe(false);
      if (s.type !== 'wasp') expect(floorBelow(v(s.pos).add(new THREE.Vector3(0, 0.5, 0))), `${s.type} at ${s.pos} no floor`).toBeLessThan(0.8);
    }
  });

  it('every grav-lift lands on a floor', () => {
    for (const l of level.lifts) expect(floorBelow(v(l.to).add(new THREE.Vector3(0, 0.6, 0)), 1.5), `lift to ${l.to}`).toBeLessThan(1.2);
  });

  it('no softlock: each keycard is reachable without needing itself', () => {
    const zoneOf = (p: V3) => level.zones.find((z) => inBox(v(p), z.min, z.max))?.id;
    // doors into each zone and the card they need
    const needs: Record<string, string | undefined> = { D: undefined, E: 'cyan', G: 'amber' };
    const cyan = level.pickups.find((p) => p.kind === 'card_cyan')!;
    const amber = level.pickups.find((p) => p.kind === 'card_amber')!;
    expect(needs[zoneOf(cyan.pos)!]).toBeUndefined();
    expect(needs[zoneOf(amber.pos)!]).toBe('cyan');
    expect(level.doors.find((d) => d.card === 'cyan')).toBeTruthy();
    expect(level.doors.find((d) => d.card === 'amber')?.lockedUntil).toBe('purge_done');
  });

  it('the thaw-corridor pit is too wide to walk but crossable with jump + dash', () => {
    const pit = level.pits[0];
    const gap = pit.max[2] - pit.min[2];
    expect(gap).toBeGreaterThan(5);
    expect(gap).toBeLessThan(12);
  });

  it('wave and trigger references resolve', () => {
    // a wave starts from a trigger volume, the scripted lockdown, or another wave finishing
    const ids = new Set([...level.triggers.map((t) => t.id), 'lockdown_go', ...level.waves.map((w) => w.onDone).filter((x): x is string => !!x)]);
    for (const w of level.waves) expect(ids.has(w.trigger), `trigger ${w.trigger}`).toBe(true);
    // locked pickups and doors are released by some wave
    for (const k of [...level.pickups.map((p) => p.lockedUntil), ...level.doors.map((d) => d.lockedUntil)]) if (k) expect(ids.has(k), `unlock ${k}`).toBe(true);
  });
  it('knows what you are standing on (footstep sounds)', () => {
    const at = (x: number, y: number, z: number) => LevelBuilder.surfaceAt(level, x, y, z);
    expect(at(0, 0.05, -10)).toBe('rubberTile'); // pod bay walkway
    expect(at(0, 0, -74)).toBe('grate');         // atrium bridge
    expect(at(-27, 0, -81)).toBe('lino');        // med-deck
    expect(at(35, 0.06, -80)).toBe('ice');       // cold storage ice sheet
    expect(at(-15.25, 3, -70.5)).toBe('grate');  // halfway up the catwalk ramp
    expect(level.sounds.length).toBeGreaterThan(40);
    for (const s of level.sounds) if (s.lamp !== undefined) expect(level.lamps[s.lamp]).toBeDefined();
  });
});

describe('spire lift start trigger', () => {
  it('covers the whole car floor inside the gate, so stepping just aboard starts the lift', async () => {
    const { SPIRE } = await import('../src/game/level');
    const t = level.triggers.find((x) => x.id === 'exit')!;
    const exact = (p: THREE.Vector3) => p.x >= t.min[0] && p.x <= t.max[0] && p.y >= t.min[1] && p.y <= t.max[1] && p.z >= t.min[2] && p.z <= t.max[2];
    // a player (0.4 m radius) standing anywhere on the 5 x 5 m deck, feet a hair below or above the deck surface
    for (const x of [-2.1, 0, 2.1]) for (const z of [-107.1, -105, -103.0]) for (const dy of [-0.05, 0.02]) {
      expect(exact(new THREE.Vector3(x, SPIRE.y0 + dy, z))).toBe(true);
    }
    // ...but not out on the dais before the gate
    expect(exact(new THREE.Vector3(0, SPIRE.y0, -102.2))).toBe(false);
  });
});

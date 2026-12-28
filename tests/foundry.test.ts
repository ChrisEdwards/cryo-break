// Level 3 (the Foundry): the checks its set pieces need on top of the generic level integrity tests.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { Physics, Q_WORLD } from '../src/game/physics';
import { LevelBuilder, type LevelData, type V3, type Zone } from '../src/game/level';
import { LEVELS } from '../src/levels';
import { strikeDue, STRIKE_TIMING, inPoly } from '../src/game/strike';
import { titanArmour, titanHp, TITAN_PHASE } from '../src/game/titan';
import { BREAKERS, HALL, FURNACE, BREACH, inHall } from '../src/levels/foundry/layout';
import type { Game } from '../src/game/game';
import { FreightLift } from '../src/levels/foundry/freight';
import { castShadows } from '../src/render/lampshadows';
import { PIT } from '../src/levels/foundry/hall';

const v = (a: V3) => new THREE.Vector3(...a);

describe('the strike: when it fires', () => {
  const T = STRIKE_TIMING;
  it('never before the minimum time after ignition, however hurt the Titan is', () => {
    expect(strikeDue({ since: T.minS - 1, engaged: 100, bossFrac: 0.1 })).toBe(false);
  });
  it('never before the Titan fight is well under way', () => {
    expect(strikeDue({ since: T.maxS + 60, engaged: T.minEngaged - 1, bossFrac: 0.5 })).toBe(false);
  });
  it('as soon as the Titan is worn down, once both gates are open', () => {
    expect(strikeDue({ since: T.minS, engaged: T.minEngaged, bossFrac: T.frac })).toBe(true);
    expect(strikeDue({ since: T.minS, engaged: T.minEngaged, bossFrac: T.frac + 0.05 })).toBe(false);
  });
  it('at the latest by maxS, even if the Titan is untouched', () => {
    expect(strikeDue({ since: T.maxS, engaged: T.minEngaged, bossFrac: 1 })).toBe(true);
  });
  it('lands 2-3 minutes after ignition', () => { expect(T.minS).toBe(120); expect(T.maxS).toBe(180); });
  it('fires before the Titan reaches its armour floor (so the floor never stalls the fight)', () => expect(T.frac).toBeGreaterThan(TITAN_PHASE.armourFloor));
});

describe('the Foundry Titan', () => {
  it('has ~2400 health, ~1700 on Operator', () => {
    expect(titanHp('veteran')).toBe(2400); expect(titanHp('ironclad')).toBe(2400);
    expect(Math.abs(titanHp('operator') - 1700)).toBeLessThan(25);
  });
  it('its armour holds at half health until the strike', () => {
    const max = 2400;
    let hp = max;
    for (let i = 0; i < 200; i++) hp -= titanArmour(hp, max, 120, false);
    // only a trickle gets under the floor: 200 big hits leave it well above a quarter
    expect(hp).toBeGreaterThan(max * 0.25);
    expect(titanArmour(max, max, 100, false)).toBe(100); // above the floor, every hit lands in full
    expect(titanArmour(max * 0.51, max, 100, false)).toBeLessThan(100);
  });
  it('after the strike every hit lands', () => expect(titanArmour(300, 2400, 500, true)).toBe(500));
});

it('keeps the freight ropes out of shadow maps when the scene is rescanned', async () => {
  const physics = new Physics(); await physics.init();
  const scene = new THREE.Scene(), steel = new THREE.MeshStandardMaterial();
  const lift = new FreightLift({
    scene, physics, mats: new Proxy({}, { get: () => steel }), tagZone() {},
    addLamp: () => ({ pos: new THREE.Vector3() }), handGear: { carry() {} },
  } as unknown as Game);
  castShadows(scene);
  const ropes = scene.children.filter((o) => o !== lift.root);
  expect(ropes).toHaveLength(8);
  expect(ropes.every((o) => !o.castShadow && o.receiveShadow)).toBe(true);
  expect(lift.root.getObjectByName('steel')!.castShadow).toBe(true);
  physics.world.free();
});

describe('Level 3 (foundry): the set pieces', () => {
  let physics: Physics, level: LevelData;
  beforeAll(async () => {
    physics = new Physics(); await physics.init();
    const b = new LevelBuilder(physics);
    LEVELS.find((l) => l.id === 'foundry')!.build(b);
    b.build(new Proxy({}, { get: () => new THREE.MeshBasicMaterial() }) as Record<string, THREE.Material>);
    physics.world.step();
    level = b.data;
  });
  const floorBelow = (p: THREE.Vector3, max = 3) => { const h = physics.ray(p, new THREE.Vector3(0, -1, 0), max, Q_WORLD); return h ? h.dist : Infinity; };
  const insideSolid = (p: THREE.Vector3) => { let hit = false; physics.world.intersectionsWithPoint(p, () => { hit = true; return false; }, undefined, Q_WORLD); return hit; };
  const zoneAt = (p: THREE.Vector3) => level.zones.find((z) => p.x >= z.min[0] && p.x <= z.max[0] && p.y >= z.min[1] - 0.5 && p.y <= z.max[1] && p.z >= z.min[2] && p.z <= z.max[2]);

  /** zones joined by an open gap (their boxes touch) or by a door (passable with `cards`; event-locked doors count:
   *  every event fires in the course of the level) */
  function links(cards: Set<string>) {
    const touch = (a: Zone, b: Zone, pad = 0.6) => [0, 1, 2].every((i) => a.min[i]! - pad <= b.max[i]! && b.min[i]! - pad <= a.max[i]!);
    const adj = new Map<string, Set<string>>(level.zones.map((z) => [z.id, new Set<string>()]));
    const join = (a: string, b: string) => { if (a !== b) { adj.get(a)!.add(b); adj.get(b)!.add(a); } };
    const doorAt = new Set<string>();
    for (const d of level.doors) {
      // a door spans `axis`: you pass through it along the other one; look for the zone on each side
      const n = d.axis === 'x' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0), c = v(d.pos);
      const side = (s: number) => { for (let k = 1; k <= 8; k += 0.5) { const z = zoneAt(c.clone().addScaledVector(n, s * k)); if (z) return z; } return undefined; };
      const a = side(1), b = side(-1);
      if (!a || !b) continue;
      doorAt.add([a.id, b.id].sort().join());
      if (!d.card || cards.has(d.card)) join(a.id, b.id);
    }
    for (const a of level.zones) for (const b of level.zones) if (a.id < b.id && touch(a, b) && !doorAt.has([a.id, b.id].sort().join())) join(a.id, b.id);
    return adj;
  }
  function reach(from: string, cards: Set<string>) {
    const adj = links(cards), seen = new Set([from]), q = [from];
    while (q.length) for (const n of adj.get(q.shift()!)!) if (!seen.has(n)) { seen.add(n); q.push(n); }
    return seen;
  }

  it('every zone is reachable, and no keycard is locked behind its own door', () => {
    for (const pk of level.pickups) if (pk.kind.startsWith('card')) expect(zoneAt(v(pk.pos)), `${pk.kind} at ${pk.pos} lies in a zone`).toBeTruthy();
    const start = zoneAt(v(level.start).add(new THREE.Vector3(0, 0.5, 0)))!;
    expect(start, 'start zone').toBeTruthy();
    const cards = new Set<string>();
    let seen = reach(start.id, cards);
    for (;;) {
      // pick up every card lying in a zone you can reach, then see what opens
      const got = level.pickups.filter((p) => p.kind.startsWith('card') || p.kind === 'keycard').map((p) => ({ p, z: zoneAt(v(p.pos)) }))
        .filter(({ z }) => z && seen.has(z.id)).map(({ p }) => (p as { card?: string }).card ?? p.kind.replace(/^card_?/, ''));
      const before = cards.size; for (const c of got) cards.add(c);
      seen = reach(start.id, cards);
      if (cards.size === before) break;
    }
    for (const d of level.doors) if (d.card) expect(cards.has(d.card), `card ${d.card} for door ${d.id} is reachable`).toBe(true);
    for (const z of level.zones) expect(seen.has(z.id), `zone ${z.id} reachable`).toBe(true);
  });

  it('the boss arena has floor everywhere you can stand', () => {
    const holes: string[] = [];
    for (let x = HALL.cx - HALL.a; x <= HALL.cx + HALL.a; x += 2) for (let z = HALL.cz - HALL.b; z <= HALL.cz + HALL.b; z += 2) {
      if (!inHall(x, z, 2.5) || Math.hypot(x - FURNACE.x, z - FURNACE.z) < FURNACE.r + 2) continue;
      const pit = x > PIT.x0 - 0.5 && x < PIT.x1 + 0.5 && z > PIT.z0 - 0.5 && z < PIT.z1 + 0.5;
      const p = new THREE.Vector3(x, 2.5, z);
      if (insideSolid(p)) continue; // standing in a prop: not floor you can be on
      if (floorBelow(p, pit ? 5 : 4.5) === Infinity) holes.push(`${x},${z}`);
    }
    expect(holes).toEqual([]);
  });

  it('the breach is over the hall and its hull pieces exist', () => {
    const n = BREACH.poly.length, cx = BREACH.poly.reduce((a, p) => a + p[0], 0) / n, cz = BREACH.poly.reduce((a, p) => a + p[1], 0) / n;
    expect(inHall(cx, cz)).toBe(true);
    expect(inPoly(BREACH.poly, cx, cz)).toBe(true);
  });

  it('each ignition breaker can be reached: a floor in front of it, clear headroom, and in the hall', () => {
    for (const k of BREAKERS) {
      const p = v(k.pos), front = p.clone().add(new THREE.Vector3(Math.sin(k.yaw), 0, Math.cos(k.yaw)).multiplyScalar(1.3));
      expect(floorBelow(front.clone().add(new THREE.Vector3(0, 0.5, 0))), `floor before ${k.id}`).toBeLessThan(0.7);
      expect(insideSolid(front.clone().add(new THREE.Vector3(0, 1.0, 0))), `${k.id} headroom`).toBe(false);
      expect(zoneAt(front.clone().add(new THREE.Vector3(0, 0.5, 0)))?.id, `${k.id} zone`).toBe('G');
    }
    // the +14 breaker needs a way up: a Grav-Lift in the hall that tops out at the upper ring
    expect(level.lifts.some((l) => inHall(l.from[0], l.from[2]) && l.to[1] >= HALL.ring2 - 0.5)).toBe(true);
  });

  it('has a trigger for the ignition console, and a button that starts the freight lift', () => {
    expect(level.triggers.some((t) => t.id === 'ignite')).toBe(true);
    expect(level.triggers.some((t) => t.id === 'exit')).toBe(false);
    expect(level.handGear.some((h) => h.signal === 'exit')).toBe(true);
    expect(level.doors.find((d) => d.id === 'dGH')?.lockedUntil).toBe('titan_dead');
  });
});

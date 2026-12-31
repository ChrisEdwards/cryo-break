import { Enemy } from '../src/game/enemies';
import { T } from '../src/tuning';
import { it, expect, vi } from 'vitest';
import { Vector3, Group, Scene } from 'three';
import { Physics } from '../src/game/physics';
import type { Game } from '../src/game/game';
import { LoaderDock } from '../src/levels/foundry-refit/titan-dock';
import { Casting, approach } from '../src/levels/foundry-refit/script';
import { Titan } from '../src/game/titan';
import { ring } from '../src/levels/foundry-refit/pursuit';
import { arch } from '../src/levels/foundry-refit/layout';

vi.mock('../src/levels/foundry-refit/story', () => ({
  story: () => ({ doorHeld: () => false, tick: vi.fn(), notice: vi.fn(), reset: vi.fn() }),
}));
vi.mock('../src/audio', () => ({ audio: { play: vi.fn(), setMusicCue: vi.fn() } }));

it('breaks the plate exactly once on the crossing hit, even when the hit skips past half', () => {
  const flash = vi.fn();
  const loader = Object.assign(Object.create(Titan.prototype), {
    casting: ring,
    hp: 510,
    maxHp: 1000,
    pos: new Vector3(),
    yaw: 0,
    lines: [0, 0, 0, 0],
    rig: { core: new Group() },
    flash,
    plateGone: false,
    g: { onBossPhase: vi.fn() },
  }) as Titan;
  flash.mockImplementation(() => (loader.plateGone = true));
  const shot = { amount: 100, point: new Vector3(3, 0, 0), dir: new Vector3(0, 0, -1), kind: 'bolt' as const };
  expect(loader.modifyDamage(shot)).toBeCloseTo(70);
  expect(loader.phase).toBe(3);
  expect(loader.modifyDamage({ ...shot, point: new Vector3() })).toBe(250);
  expect(flash).toHaveBeenCalledTimes(1);
});

it('accepts cold immediately after a break, and another canister prolongs the freeze', () => {
  const loader = Object.assign(Object.create(Titan.prototype), {
    casting: ring, mode: 'enter', pos: new Vector3(), centerY: 4, frost: 0, frozen: 0,
    g: { onFrozen: vi.fn(), fx: { frostCloud: vi.fn() } },
  }) as Titan;
  loader.quenchHit(110);
  expect(loader.frost).toBe(0);
  for (let i = 0; i < 20; i++) {
    loader.mode = 'staggered';
    loader.quenchHit(110);
    loader.quenchHit(55); // at the edge of the burst it counts the same
    expect(loader.frozen).toBe(0);
    expect(loader.frost).toBe(2 * T.quench.loader);
    loader.quenchHit(110);
    expect(loader.frozen).toBe(4.5);
    loader.quenchHit(110);
    expect(loader.frozen).toBeGreaterThan(4.5);
    loader.frozen = 0;
    loader.freeze();
    expect(loader.frozen).toBe(4.5);
    loader.frozen = 0;
  }
});

const shutters = () => ({
  dock: { closed: false, pose: vi.fn() },
  ...Object.fromEntries(['gate', 'issued', 'steps', 'blue', 'amber', 'mouth', 'dispatch', 'bayLeaf'].map(name =>
    [name, { set: vi.fn(), near: () => false, refuse: vi.fn(), tick: vi.fn() }])),
});

it.each([
  ['under the arch', 'crib', arch[2]],
  ['on the casting floor, if you got there without it', 'cast', -5],
])('hands you the quench gun once, %s', (_, id, z) => {
  const pos = new Vector3(arch[0], 2, 14),
    zone = { id: 'gallery' },
    owned = new Set<string>(),
    crawlers = Array.from({length: 3}, () => ({dead: false, stowed: true, readiness: 0, release: vi.fn(), alert: vi.fn()}));
  const collectPickup = vi.fn(() => owned.add('quench'));
  const script = new Casting({
    director: { inbound: null },
    player: { pos },
    cards: new Set(),
    zone,
    flags: new Set(),
    weapons: { owned },
    pickups: [],
    addPickup(this: { pickups: unknown[] }) {
      this.pickups.push({ mesh: new Group() });
    },
    collectPickup,
    emit: vi.fn(),
    hud: { toast: vi.fn() },
  } as unknown as Game);
  Object.assign(script, { scenes: { tick: vi.fn() }, crawlers, ...shutters() });
  script.update();
  expect(collectPickup).not.toHaveBeenCalled();
  zone.id = id;
  pos.z = z;
  for (let i = 0; i < 3; i++) script.update();
  expect(collectPickup).toHaveBeenCalledTimes(1);
  script.update(2);
  expect(crawlers[0].readiness).toBe(0.5);
  expect(crawlers[1].stowed).toBe(true);
  crawlers[0].dead = true;
  for (let i = 0; i < 3; i++) script.update();
  expect(crawlers.slice(1).every(e => !e.stowed)).toBe(true);
});

it('keeps the lift shut on the first visit and on restart, then remembers the kill', async () => {
  const physics = new Physics();
  await physics.init();
  try {
    const pos = new Vector3(-70, 0, -51),
      flags = new Set<string>(),
      zone = { id: 'cast' };
    const spawnEnemy = vi.fn(() => ({ maxHp: 2400, rig: { lights: [] }, root: new Group(), motor: { settle: vi.fn() } }));
    const checkpoint = { pos: new Vector3() };
    const pickups: unknown[] = [];
    const script = new Casting({
      physics,
      director: { inbound: null, ports: [{ def: { zones: ['cast'] } }] },
      guide: { active: null },
      scene: new Scene(),
      mats: {},
      player: { pos },
      cards: new Set(['amber']),
      flags,
      zone,
      checkpoint,
      spawnEnemy,
      removeEnemy: vi.fn(),
      weapons: { owned: new Set(['quench']), quench: { clear: vi.fn() } },
      pickups,
      addPickup(this: { pickups: unknown[] }) {
        this.pickups.push({ mesh: new Group() });
      },
      refreshLights: vi.fn(),
      level: { lifts: [], live: [{ object: new LoaderDock() }] },
      emit: (id: string) => flags.add(id),
      fx: { addTrauma: vi.fn(), explosion: vi.fn(), sparkBurst: vi.fn(), flash: vi.fn() },
      after: vi.fn(),
      hud: { boss: vi.fn(), toast: vi.fn(), objective: vi.fn() },
    } as unknown as Game);
    script.init();
    expect(script.squadsHeld()).toBe(true);
    flags.add('quench_issued');
    expect(script.squadsHeld()).toBe(true);
    flags.add('casting_live');
    expect(script.squadsHeld()).toBe(false);
    flags.add('casting_clear'); // the lift fixture has no combat waves
    const open = () => {
      physics.step();
      return physics.los(new Vector3(-40, 2, -54), new Vector3(-32, 2, -68));
    };
    script.update();
    expect(spawnEnemy).not.toHaveBeenCalled();
    expect(open()).toBe(false);
    zone.id = 'tunnel';
    pos.copy(approach);
    script.update();
    expect(checkpoint.pos).toEqual(approach);
    const arrive = () => {
      zone.id = 'cast';
      pos.set(-73, 0, -54);
      script.update();
      expect(script.titan).toBeDefined();
      expect(script.squadsHeld()).toBe(!T.foundry.titanSquads);
      expect(open()).toBe(false);
    };
    arrive();
    script.onRespawn();
    expect(script.titan).toBeUndefined();
    expect(script.checkpointAllowed()).toBe(false);
    arrive();
    script.onEnemyDeath(script.titan!);
    script.onRespawn();
    script.update(T.foundry.gateOpen);
    expect(open()).toBe(true);
    expect(flags.has('titan_dead')).toBe(true);
    expect(script.squadsHeld()).toBe(true);
    expect(spawnEnemy).toHaveBeenCalledTimes(2);
  } finally {
    physics.world.free();
  }
});

it('recoils along a clear lane away from the player, including when backed against the pit or decks', () => {
  for (const radius of [16.2, 21, 25.5]) for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18;
    const pos = ring.centre.clone().add(new Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(radius));
    for (let j = 0; j < 8; j++) {
      const player = pos.clone().add(new Vector3(Math.cos(j * Math.PI / 4), 0, Math.sin(j * Math.PI / 4)).multiplyScalar(2));
      const step = ring.retreat(pos, player);
      expect(step.dot(pos.clone().sub(player))).toBeGreaterThanOrEqual(0);
      expect(step.length()).toBeLessThanOrEqual(ring.lane(pos, step.clone().normalize(), 9).length + 1e-6);
    }
  }
});

it.each(['damage','close','frozen','kill'])('wakes the whole waiting crew on %s', cue => {
  const player = { pos: new Vector3(0,0,0) };
  const script = new Casting({player} as unknown as Game);
  const crew = [1,2,3].map(i => ({
    hp: 110, maxHp: 110, frozen: 0, dead: false, pos: new Vector3(12+i,0,0), canSee: () => true,
    stowed: true, hold: true, alert: vi.fn(), release: vi.fn(),
  }));
  const opening = [{ dead: false }];
  Object.assign(script, { waiting: [crew], guards: new Map([[crew, opening]]) });
  player.pos.x = 6;
  script['checkCrews']();
  expect(crew.every(e => e.stowed)).toBe(true);
  if (cue === 'damage') crew[0].hp -= 30;
  if (cue === 'close') opening[0].dead = true;
  if (cue === 'frozen') crew[0].frozen = 3;
  if (cue === 'kill') crew[0].dead = true;
  script['checkCrews']();
  script['checkCrews']();
  for (const e of crew.filter(e=>!e.dead)) {
    expect(e.stowed).toBe(false);
    expect(e.alert).toHaveBeenCalledOnce();
  }
});

it('opens freight only from the cab, keeps it open until jammed and leaves amber proximity controlled', () => {
  const cards = new Set<string>(), flags = new Set<string>();
  const door = () => ({ here: true, shut: true, set(closed: boolean) { this.shut = closed; }, near() { return this.here; }, refuse: vi.fn() });
  const blue = door(), amber = door(), mouth = door(), dispatch = door();
  const crew = [{ dead: true }, { dead: false }];
  const script = new Casting({ cards, flags, waves: [{ def: { id: 'casting' }, stages: [crew] }] } as unknown as Game);
  let held = true;
  Object.assign(script, { ...shutters(), blue, amber, mouth, dispatch, scenes: { doorHeld: () => held } });
  const shut = () => { script['gates'](); return [blue, amber, dispatch, mouth].map(d => d.shut); };
  expect(shut()).toEqual([true, true, true, true]);
  expect(blue.refuse.mock.lastCall![0]()).toContain('1 ROBOT LEFT');
  flags.add('casting_clear');
  expect(shut()).toEqual([true,true,true,true]);
  flags.add('freight_open');
  expect(shut()).toEqual([true, true, true, true]); // not before the view has gone down to it
  held = false;
  expect(shut()).toEqual([false, true, true, true]);
  blue.here = false;
  expect(shut()).toEqual([false,true,true,true]);
  flags.add('freight_jammed');
  expect(shut()).toEqual([true, true, true, true]); // it shuts behind you
  cards.add('amber');
  expect(shut()).toEqual([true, false, true, true]); // whoever is still on the line
  amber.here = false;
  flags.add('bay_clear');
  expect(shut()).toEqual([true, true, false, true]);
  Object.assign(script, { inbound: true });
  expect(shut()).toEqual([true, true, false, false]);
  blue.here = true;
  Object.assign(script, { inside: true });
  expect(shut()).toEqual([true, true, false, true]); // the Titan's fight locks you in
});

it('spaces the first tells of overlapping shifts while retaining both attack slots', () => {
  const time = { now: 1 };
  const cadence = { next: 0, gap: T.foundry.crewGap };
  const g = { time, tokensInUse: () => crew.filter(e => e.token).length, maxTokens: () => 2 };
  const crew: Enemy[] = Array.from({ length: 3 }, () =>
    Object.assign(Object.create(Enemy.prototype), { g, cadence, tellGap: cadence.gap, token: false, attackInterval: T.foundry.attackInterval }));
  const [first, second, third] = crew;
  expect(first.wantToken()).toBe(true);
  expect(second.wantToken()).toBe(false);
  time.now += cadence.gap;
  expect(second.wantToken()).toBe(true);
  expect(first.token).toBe(true);
  time.now += cadence.gap;
  expect(third.wantToken()).toBe(false);
  first.releaseToken();
  expect(first.wantToken()).toBe(false);
  expect(third.wantToken()).toBe(true);
});

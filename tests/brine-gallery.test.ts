import { type InstancedMesh, type Mesh, type ShaderMaterial, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { Game } from '../src/game/game';
import type { GuideOpts } from '../src/game/guided';
import {
  BAY_CRAWLERS, BRINE_JOINT, COIL_GALLERY_CHECKPOINT, GALLERY, GALLERY_COUNT_SEEN, GALLERY_FIGHT_CLEAR,
  GALLERY_SCREENS, JOINT, PUMP_GALLERY_CHECKPOINT, TRENCH,
} from '../src/levels/hydroponics/gallery-layout';
import { BrineFall, SET } from '../src/levels/hydroponics/gallery-brinefall';
import { galleryBeats } from '../src/levels/hydroponics/gallery-script';
import { GALLERY_OPEN } from '../src/levels/hydroponics/pump-layout';
import { T } from '../src/tuning';

function encounter() {
  const flags = new Set<string>();
  const timers: (() => void)[] = [];
  const pos = new Vector3(...PUMP_GALLERY_CHECKPOINT);
  const player = { pos, eye: () => pos.clone().add(new Vector3(0, 1.62, 0)), dead: false, frostSlow: 0 };
  const joint = { def: { id: BRINE_JOINT }, broken: false };
  const g = {
    flags, player, zone: { id: GALLERY }, checkpoint: { pos: new Vector3(), yaw: 0 },
    fracts: [joint], physics: { los: vi.fn(() => true) },
    spawnEnemy: vi.fn((_kind: string, home: Vector3) => {
      const unit = { hold: false, dead: false, home, pos: home.clone(), chest: home.clone(),
        applyFrost: vi.fn(), warp: vi.fn((to: Vector3) => unit.pos.copy(to)) };
      return unit;
    }),
    addLamp: vi.fn(() => ({ on: false })),
    after: vi.fn((_time: number, run: () => void) => { timers.push(run); }),
    fx: { flash: vi.fn(), smoke: { spawn: vi.fn() }, glow: { spawn: vi.fn() } },
    spark: { position: new Vector3(), lookAt: vi.fn() },
    emit: vi.fn((id: string) => flags.add(id)), say: vi.fn(),
    guided: vi.fn((_target: Vector3, _lines: unknown, opts: GuideOpts) => ({ cancel: () => opts.onEnd?.('cancelled') })),
  };
  const gallery = galleryBeats(g as unknown as Game);
  const robots = g.spawnEnemy.mock.results.map(({ value }) => value);
  const lamps = g.addLamp.mock.results.map(({ value }) => value);

  function approach(screen: number) {
    const { pos: [x, , z], yaw } = GALLERY_SCREENS[screen];
    pos.set(x + Math.sin(yaw) * 2.1, PUMP_GALLERY_CHECKPOINT[1], z + Math.cos(yaw) * 2.1);
    gallery.update(0.05);
  }
  return { g, gallery, joint, robots, lamps, timers, approach };
}

describe('Brine Gallery progression', () => {
  it('releases a preplaced pair, freezes only where brine falls and waits for both kills', () => {
    const { g, gallery, robots, timers, joint, approach } = encounter();
    expect(g.flags.has(GALLERY_OPEN)).toBe(true);
    expect(robots.map((unit) => unit.home.toArray())).toEqual(BAY_CRAWLERS);
    expect(robots.every((unit) => unit.hold)).toBe(true);
    gallery.update(0);
    expect(robots.every((unit) => unit.hold)).toBe(true);

    g.player.pos.set(...BAY_CRAWLERS[0]);
    gallery.update(0.05);
    expect(robots.every((unit) => !unit.hold)).toBe(true);
    expect(g.say).toHaveBeenCalledOnce();

    robots[1].pos.z -= 8;
    joint.broken = true;
    gallery.update(0.05);
    gallery.update(0.05);
    expect(timers).toHaveLength(1);
    timers[0]();
    expect(robots[0].applyFrost).toHaveBeenCalledExactlyOnceWith(T.combat.frostThreshold);
    expect(robots[1].applyFrost).not.toHaveBeenCalled();
    expect(g.player.frostSlow).toBe(T.brineGallery.spraySlow);

    robots[0].dead = true;
    approach(0);
    expect(g.flags.has(GALLERY_FIGHT_CLEAR)).toBe(false);
    expect(g.guided).not.toHaveBeenCalled();
    robots[1].dead = true;
    approach(0);
    expect(g.flags.has(GALLERY_FIGHT_CLEAR)).toBe(true);
    expect(g.guided).toHaveBeenCalledOnce();
  });

  it.each([0, 1])('stages the count once in passage %i and restores an interrupted count', (side) => {
    const { g, gallery, robots, joint, lamps, timers, approach } = encounter();
    const checkpoint = side === 0 ? PUMP_GALLERY_CHECKPOINT : COIL_GALLERY_CHECKPOINT;
    g.player.pos.set(...checkpoint);
    gallery.update(0.05);
    expect(g.checkpoint.pos.toArray()).toEqual(checkpoint);

    joint.broken = true;
    robots.forEach((unit) => { unit.dead = true; });
    approach(side);
    const scene = g.guided.mock.calls[0];
    const lines = [{ who: 'spark', text: 'Fourteen seventy-two.' }, { who: 'spark', text: 'My last idea was fire.' },
      { who: 'player', text: "This one's water." }];
    expect(scene[0].toArray()).toEqual(GALLERY_SCREENS[side].pos);
    expect(scene[1]).toEqual(lines);
    expect(scene[2].valid?.()).toBe(true);
    scene[2].onStart?.();
    expect(lamps[side].on).toBe(true);
    expect(lamps[1 - side].on).toBe(false);
    expect(gallery.stagingSpark()).toBe(true);

    g.player.pos.copy(g.checkpoint.pos);
    gallery.onRespawn();
    expect(g.flags.has(GALLERY_COUNT_SEEN)).toBe(false);
    expect(g.flags.has(GALLERY_FIGHT_CLEAR)).toBe(true);
    expect(joint.broken).toBe(true);
    expect(gallery.stagingSpark()).toBe(false);
    expect(lamps[side].on).toBe(false);

    approach(side);
    expect(g.guided).toHaveBeenCalledTimes(2);
    g.guided.mock.calls[1][2].onEnd?.(side === 0 ? 'done' : 'skipped');
    expect(g.flags.has(GALLERY_COUNT_SEEN)).toBe(true);
    gallery.onRespawn();
    approach(1 - side);
    expect(g.guided).toHaveBeenCalledTimes(2);
    expect(timers).toHaveLength(1);
    expect(robots.every((unit) => unit.dead)).toBe(true);
  });
});

describe('the brine on the floor', () => {
  /** Everything still drawn after the fall, and every number that can move or recolour it. */
  const drawn = (fall: BrineFall) => fall.object.children.filter((m) => m.visible).map((o) => {
    const m = o as Mesh, material = m.material as ShaderMaterial;
    const clocks = Object.entries(material.uniforms).filter(([name]) => name === 'age' && `${material.vertexShader}${material.fragmentShader}`.includes('age')).map(([, u]) => u.value as number);
    return { clocks, moves: material.vertexShader.includes('age'), pieces: 'instanceMatrix' in m ? [...(m as InstancedMesh).instanceMatrix.array] : [] };
  });
  it('spreads once, freezes and never moves again', () => {
    const fall = new BrineFall(JOINT, TRENCH);
    fall.burst();
    let last = 0;
    for (let t = 0; t < SET + 0.5; t += 1 / 30) {
      fall.update(1 / 30);
      const now = Math.max(...drawn(fall).flatMap((m) => m.clocks));
      expect(now).toBeGreaterThanOrEqual(Math.min(last, SET)); last = now;
    }
    const settled = drawn(fall);
    expect(settled.length).toBe(2); // the frost and the ice in it
    expect(settled.some((m) => m.moves), 'frost must not billow').toBe(false);
    for (let i = 0; i < 40; i++) fall.update(0.37);
    expect(drawn(fall)).toEqual(settled);
  });
});

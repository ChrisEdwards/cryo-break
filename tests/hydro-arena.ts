// A bare floor and just enough of a game to run one of Hydroponics' robots on it, through the real physics.
import * as THREE from 'three';
import { vi } from 'vitest';
import { audio } from '../src/audio';
import { RobotKit, type DamageInfo, type Enemy } from '../src/game/enemies';
import type { Game } from '../src/game/game';
import { Physics } from '../src/game/physics';

export const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export async function arena() {
  vi.spyOn(audio, 'play').mockImplementation(() => undefined as never);
  const physics = new Physics();
  await physics.init();
  physics.addStaticBox(v(0, -0.25, 0), v(40, 0.25, 40));
  const mat = new THREE.MeshStandardMaterial(), pos = v(0, 0, 0), vel = v(0, 0, 0);
  const enemyCC = physics.world.createCharacterController(0.03), flightCC = physics.world.createCharacterController(0.045);
  enemyCC.enableAutostep(0.5, 0.2, false); enemyCC.enableSnapToGround(0.4);
  const damage = vi.fn(), impulse = vi.fn(), killed: Enemy[] = [], shattered: Enemy[] = [], broke: number[] = [], systems = new Map<string, unknown>();
  let timers: { at: number; fn: () => void }[] = [];
  const down = (list: Enemy[], cryo: boolean) => (e: Enemy, d: DamageInfo) => { if (e.dead) return; e.destroy(); list.push(e); e.shatter(d, cryo); };
  const none = () => {};
  const g = {
    physics, scene: new THREE.Scene(), enemyCC, flightCC, time: { now: 0 }, enemies: [] as Enemy[], doors: [], lamps: [], script: {}, weapons: { jolt: () => {} }, canisters: [], canisterArea: null, shade: 0,
    kit: new RobotKit({ robotArmor: mat, robotDark: mat, steel: mat, rubber: mat }), def: {}, stats: { cryo: 9 }, diff: { projSpeed: 1, hitPad: 0.28 },
    player: { pos, vel, eye: () => pos.clone().setY(pos.y + 1.62), forward: () => v(0, 0, -1), damage, impulse, throwOver: vi.fn(), nodVel: 0, landVel: 0, rollKick: 0 },
    tokensInUse: () => g.enemies.filter((e) => e.token).length, maxTokens: () => 2, onFrozen: none, say: none, hud: { hitmarker: none },
    fx: new Proxy({ debris: [], glow: { spawn: none }, smoke: { spawn: none }, breakApart: (root: THREE.Object3D, _o: unknown, _f: unknown, _m: unknown, only: (b: THREE.Object3D) => boolean) => {
      root.traverse((b) => { if (b.name.startsWith('eel-link') && only(b)) broke.push(b.userData.link as number); });
    } } as Record<string, unknown>, { get: (o, k: string) => o[k] ?? none }),
    projectiles: { enemyOrb: vi.fn() },
    after: (s: number, fn: () => void) => { timers.push({ at: g.time.now + s, fn }); },
    system: (key: string, make: () => unknown) => { if (!systems.has(key)) systems.set(key, make()); return systems.get(key); },
    killEnemy: down(killed, false), cryoBreak: down(shattered, true),
  };
  return {
    g: g as unknown as Game, physics, damage, impulse, killed, shattered, broke, orbs: g.projectiles.enemyOrb,
    add<E extends Enemy>(e: E, at: THREE.Vector3) { e.spawn(at); g.enemies.push(e); physics.step(); return e; },
    run(seconds: number, each?: () => void | boolean, dt = 1 / 60) {
      for (let t = 0; t < seconds; t += dt) {
        g.time.now += dt;
        for (const e of g.enemies) if (!e.dead) e.update(dt);
        physics.step();
        const due = timers.filter((x) => x.at <= g.time.now); timers = timers.filter((x) => x.at > g.time.now);
        for (const x of due) x.fn();
        if (each?.() === true) return true;
      }
      return false;
    },
  };
}

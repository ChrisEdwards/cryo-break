import * as THREE from 'three';
import type { Body } from '../src/dev/stuck';
import { STEP } from '../src/dev/playtest';
import type { Physics } from '../src/game/physics';
import { Player, type Input } from '../src/game/player';
import { T } from '../src/tuning';

/** the real player on its own, with only what Player touches around it */
export function lone(physics: Physics): { body: Body; player: Player } {
  const time = { now: 0, real: 0 }, none = () => {};
  const player = new Player({
    physics, time, settings: { sensitivity: 0.002, fov: 100, shake: 1 }, diff: T.difficulty.veteran, stats: { damageTaken: 0 },
    fx: { addTrauma: none, smoke: { spawn: none }, trauma: 0, fovPunch: 0 }, post: { aberration: none, setCritical: none },
    hud: { damageFrom: none }, overclockMove: () => 1, playerDied: none, doorFunnel: () => new THREE.Vector3(), stepSound: () => 'step_plate',
  } as never);
  player.init(new THREE.Vector3(), 0);
  const body: Body = {
    get pos() { return player.pos; }, get grounded() { return player.grounded; }, held: () => null,
    place(feet) { player.teleport(feet, 0); physics.step(); },
    frame(yaw, keys, press = []) {
      time.now += STEP; player.yaw = yaw;
      player.update(STEP, { mouseDX: 0, mouseDY: 0, down: (c: string) => (keys as string[]).includes(c), hit: (c: string) => (press as string[]).includes(c) } as unknown as Input);
      physics.step();
    },
  };
  return { body, player };
}

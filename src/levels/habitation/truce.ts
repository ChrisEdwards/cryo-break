// "You may go home." From the lit shutter to the yellow line, HALCYON's robots stand with their lamps pale blue, step out of
// your way and never follow. Shoot one and the ones beside it defend themselves. Cross the line and it is over.
import { Vector3 } from 'three';
import type { Enemy, EnemyType } from '../../game/enemies';
import type { Game } from '../../game/game';
import type { V3 } from '../../game/level';

const ROOM = 3.6, PACE = 1.5, TOGETHER = 9;

export class Truce {
  private calm: { e: Enemy; home: Vector3; aside: Vector3 }[] = [];
  constructor(private g: Game) {}
  /** One of them, standing at `at`. It steps aside to `aside` and back again. */
  stand(type: EnemyType, at: V3, aside: V3) {
    const e = this.g.spawnEnemy(type, new Vector3(...at), false, undefined, false);
    e.hold = e.stowed = true;
    e.yaw = Math.atan2(at[0] - aside[0], at[2] - aside[2]) + Math.PI / 2;
    this.calm.push({ e, home: new Vector3(...at), aside: new Vector3(...aside) });
    return e;
  }
  get standing() { return this.calm.length; }
  private wake(near: Vector3, reach: number) {
    this.calm = this.calm.filter(({ e }) => {
      if (e.dead) return false;
      if (e.pos.distanceTo(near) > reach) return true;
      e.hold = e.stowed = false;
      e.alert();
      return false;
    });
  }
  /** She has given up on you: every one of them turns. */
  end() { this.wake(this.g.player.pos, Infinity); }
  /** Take them away, calm or not, where you can't see it. */
  clear(where: (e: Enemy) => boolean) {
    for (const { e } of this.calm) if (!e.dead && where(e)) this.g.removeEnemy(e);
    this.calm = this.calm.filter(({ e }) => !e.dead && !where(e));
  }
  update(dt: number) {
    const p = this.g.player.pos;
    // A shielded hit alerts the Bulwark without costing it health. Held, stowed
    // robots ignore nearby gunfire, so an alert here is a direct hit.
    const hit = this.calm.find(({ e }) => e.dead || e.alerted || e.hp < e.maxHp || e.frozen > 0 || e.frost > 0);
    if (hit) { this.wake(hit.e.pos, TOGETHER); return; }
    for (const { e, home, aside } of this.calm) {
      const d = e.pos.distanceTo(p), to = (d < ROOM + 1.4 ? aside : d > ROOM + 4 ? home : e.pos).clone().sub(e.pos).setY(0), left = to.length();
      if (d < 14) e.faceToward(p, 1.6, dt);
      if (left > 0.05) { e.move(to.setLength(Math.min(left, PACE * dt)).setY(-0.02)); e.stride(dt, PACE); }
    }
  }
}

import type { Vector3 } from 'three';
import { T } from '../tuning';

/** Is the player trying to walk through this door: up against its leaf, facing it, and pushing toward it? Being near a shut door,
 *  or backing or strafing into it in a fight, isn't asking. `wish` is the unit direction the player is steering in (zero if none). */
export function walkingInto(
  door: { pos: Vector3; size: readonly number[]; axis: 'x' | 'z' },
  player: { feet: Vector3; eye: Vector3; wish: Vector3; facing: Vector3 },
) {
  const K = T.doorIntent, across = door.axis === 'x' ? 'x' : 'z', through = door.axis === 'x' ? 'z' : 'x';
  const [w, t] = door.axis === 'x' ? [door.size[0]!, door.size[2]!] : [door.size[2]!, door.size[0]!];
  if (player.eye.y < door.pos.y - door.size[1]! / 2 || player.feet.y > door.pos.y + door.size[1]! / 2) return false;
  if (Math.abs(player.feet[across] - door.pos[across]) > w / 2) return false;
  const away = door.pos[through] - player.feet[through];
  if (Math.abs(away) - t / 2 - T.player.radius > K.gap) return false;
  const side = Math.sign(away), flat = Math.hypot(player.facing.x, player.facing.z);
  return player.wish[through] * side >= K.push && flat > 1e-4 && player.facing[through] * side / flat >= K.facing;
}

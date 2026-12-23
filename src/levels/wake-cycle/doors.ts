import { KEYS } from '../../game/keys';
import type { Card, LevelBuilder, V3 } from '../../game/level';
import { at, cbox } from '../../render/models';

/**
 * One of the deck's sliding doors, on the floor at `pos`. Only some have vision panels: the ones you'd want to see through.
 * The room beyond is drawn only while a line of sight reaches the door, so nothing may show round a shut one: hence the
 * sill.
 */
export function door(b: LevelBuilder, id: string, pos: V3, axis: 'x' | 'z', { card, lockedUntil, window }: { card?: Card; lockedUntil?: string; window?: boolean } = {}) {
  const [x, y, z] = pos, turn = axis === 'x' ? 0 : Math.PI / 2;
  b.data.doors.push({ id, pos: [x, y + 1.75, z], size: axis === 'x' ? [3, 3.5, 0.3] : [0.3, 3.5, 3], axis, card, lockedUntil, window, sight: true });
  b.doorFrame(pos, axis, 3, 3.5, card ? KEYS[card].color : 0x9fb0c0, card ? 1.3 : 2.5);
  b.geo('gunmetal', at(cbox(3.1, 0.06, 1.3, 0.005), x, y - 0.042, z, 0, turn));
}

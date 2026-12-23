import { KEYS } from '../../game/keys';
import type { Card, LevelBuilder, V3 } from '../../game/level';
import { deckDoor } from '../kit/deck-door';

/**
 * One of the deck's sliding doors, on the floor at `pos`. Only some have vision panels: the ones you'd want to see through.
 * The room beyond is drawn only while a line of sight reaches the door, so nothing may show round a shut one: hence the
 * sill.
 */
export function door(b: LevelBuilder, id: string, pos: V3, axis: 'x' | 'z', { card, lockedUntil, window, dark }: { card?: Card; lockedUntil?: string; window?: boolean; dark?: boolean } = {}) {
  const [x, y, z] = pos, leaf = deckDoor(b, pos, axis, 3, 3.5, { color: card ? KEYS[card].color : 0xdce6f6, strength: card ? 1.5 : 1.1, window: window ?? false, dark });
  b.data.doors.push({ id, pos: [x, y + 1.75, z], size: axis === 'x' ? [3, 3.5, 0.3] : [0.3, 3.5, 3], axis, card, lockedUntil, window, sight: true, leaf });
}

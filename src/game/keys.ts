// Keycard identity: one place for name, colour and glyph, used by doors, pickups, HUD and dialogue.
// Colours are saturated and kept at modest emissive levels so tone mapping can't bleach them to white.
import type { Card } from './level';

export const KEYS: Record<Card, { name: string; color: number; css: string; glyph: string }> = {
  cyan: { name: 'BLUE', color: 0x2f74ff, css: '#4a8cff', glyph: '●' },
  amber: { name: 'AMBER', color: 0xff9a00, css: '#ffaa1a', glyph: '▲' },
};
export const keyLabel = (c: Card) => `${KEYS[c].name} KEYCARD ${KEYS[c].glyph}`;

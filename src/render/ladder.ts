import type { BufferGeometry } from 'three';
import { T } from '../tuning';
import type { MatName } from './materials';
import { at, cbox, rod } from './models';

/** A run starts at the origin, with +Z facing the climber. */
export function ladderGeometry(h: number, iced: boolean, piece: (mat: MatName, geo: BufferGeometry) => void) {
  const { rungSpacing: spacing, rungRadius, rungGrip } = T.climb;
  for (const side of [-1, 1]) {
    const x = side * 0.52;
    piece('hullDark', at(cbox(0.11, h + 0.44, 0.125, 0.028), x, h / 2 + 0.17, -0.035));
    piece('steel', at(cbox(0.043, h + 0.37, 0.04, 0.012), x, h / 2 + 0.17, 0.028));
    for (let y = 0.29; y <= h; y += spacing * 3) {
      piece('steel', rod([x, y, -0.15], [x, y, 0.018], 0.062, 8));
      piece('hazard', at(cbox(0.098, 0.12, 0.05, 0.014), x, y + 0.035, 0.037));
    }
  }
  for (let y = T.climb.rungStart, i = 0; y < h + 0.22; y += spacing, i++) {
    piece('steel', rod([-0.51, y, 0], [0.51, y, 0], rungRadius, 14));
    for (const x of [-0.33, 0.33]) piece('rubber', rod([x - 0.11, y, 0], [x + 0.11, y, 0], rungGrip, 14));
    if (iced) {
      const x = Math.sin(i * 2.39) * 0.34;
      piece('ice', rod([x - 0.12, y + 0.015, 0.009], [x + 0.16, y + 0.011, 0.013], 0.029, 9));
      piece('ice', rod([x + 0.08, y + 0.02, 0.02], [x + 0.056, y - 0.083 - (i % 3) * 0.044, 0.024], 0.014, 7));
    }
  }
}

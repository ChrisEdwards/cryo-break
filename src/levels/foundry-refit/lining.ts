import { line } from './layout';
import { shopRoof } from './shop-roof';
import type { LevelBuilder } from '../../game/level';
import { backing, casting, shadowShell } from '../kit/casting';
import { walls } from '../kit/walls';
import { foundryWall, type Heat } from '../kit/foundry';
import type { Outline } from '../shared/blockout';
import type { Opening } from '../kit/run';

// Use the actual cutouts from the collision shell, including full-height open edges.
export function lining(
  b: LevelBuilder,
  id: string,
  outline: Outline,
  floor: number,
  roof: number,
  openings: Opening[],
  heat: Heat,
  amb: number,
  tileRecesses: Opening[] = [],
) {
  Object.assign(
    b.data.zones.find((z) => z.id === id)!,
    { amb, exposure: 1.08, sky: 0xf3efeb, ground: 0x998679, fog: 0x25242b, fogDensity: 0.002, cold: 0.04 },
  );
  const shell = { outline, floor, roof, openings };
  shadowShell(b, shell);
  casting(b, false, () => {
    backing(b, shell);
    if (id !== 'control' && id !== 'crib' && id !== 'gallery') shopRoof(b, id, outline, roof);
    const style = foundryWall(heat, { frames: roof - floor > 5 && id !== 'lift' && id !== 'crib' });
    if (id === 'repair') {
      const regular = style.buildRun!,
        drum = foundryWall(heat, { frames: false, block: 1.2 }).buildRun!;
      style.buildRun = (builder, run, paint, options) => {
        const inner = run.edge >= 2 && run.edge < line.length + 1;
        (inner ? drum : regular)(builder, run, paint, options);
      };
    }
    walls(b, {
      ...shell,
      openings: [...openings, ...tileRecesses],
      style: { ...style, haunch: Math.min(1.3, (roof - floor) * 0.18) },
    });
  });
}

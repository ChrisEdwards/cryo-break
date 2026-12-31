import { line } from './layout';
import { shopRoof } from './shop-roof';
import type { LevelBuilder } from '../../game/level';
import { backing, casting, shadowShell } from '../kit/casting';
import { walls } from '../kit/walls';
import { foundryWall, type Heat } from '../kit/foundry';
import { Part } from '../kit/paint';
import { crossings } from '../kit/ceiling';
import { box, rod } from '../kit/shape';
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
export function paddedRoof(b: LevelBuilder, outline: Outline, y: number) {
  const p = new Part();
  for (let z = Math.min(...outline.map((a) => a[1])) + 0.62; z < Math.max(...outline.map((a) => a[1])); z += 1.24) {
    for (const [lo, hi] of crossings(outline, 'x', z)) {
      const n = Math.ceil((hi - lo) / 1.46),
        w = (hi - lo) / n;
      for (let j = 0; j < n; j++) {
        const x = lo + (j + 0.5) * w;
        p.add('dispatchSteel', box(w - 0.022, 0.104, 1.22, 0.045).translate(x, y - 0.072, z), {
          shade: 0.42 + 0.016 * (j % 3),
          wear: 0,
          slide: true,
        });
        if (j % 12 === 2) {
          p.add('steel', rod(0.135, 0.05, 16).translate(x, y - 0.162, z));
          p.add('black', rod(0.108, 0.02, 16).translate(x, y - 0.18, z));
          p.lens(rod(0.091, 0.013, 16).translate(x, y - 0.192, z), 0xffebce, 1.83);
        }
      }
    }
  }
  p.place(b, [0, 0, 0], 0, { shadow: false });
}

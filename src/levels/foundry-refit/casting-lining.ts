// The three linings share the collision outline and the service girder.
// All heights are cut from the same opening spans, including the window.
import type { LevelBuilder } from '../../game/level';
import { Part, hash } from '../kit/paint';
import { runs, spans, type Opening } from '../kit/run';
import { box, Faces, rod } from '../kit/shape';
import { shell } from './layout';

// Joints on the south-east, south-west and north-west frames.
const seams = [10, 35, 56];
const belt = 9.1;

export function castingLining(b: LevelBuilder, openings: Opening[], skip: number[]) {
  for (const run of runs(shell, { openings, skip })) {
    const { edge, length, gaps } = run;
    const steel = edge >= seams[0] && edge < seams[1];
    const brick = edge >= seams[1] && edge < seams[2];
    const p = new Part(),
      backing = new Part(),
      panels = new Faces(),
      lining = new Faces();
    for (const { x0, x1, y0, y1 } of spans(length, 0, 28, gaps)) {
      const w = x1 - x0,
        mid = x0 + w / 2;
      const bar = (h: number, d: number, y: number, z: number) => box(w, h, d, 0).translate(mid, y, z);
      backing.add('hullBlack', box(w + 0.024, y1 - y0, 0.05, 0).translate(mid, (y0 + y1) / 2, 0.01));
      // Upper sheets lose contrast into the haunches. Leave the flanges
      // proud so that the crane key can pick out their bottom edges.
      for (const [lo, hi] of [
        [belt, 14],
        [14, 20],
        [20, 24.5],
        [24.5, 28],
      ]) {
        const a = Math.max(lo, y0),
          c = Math.min(hi, y1);
        if (c <= a) continue;
        const u = hash(edge, lo) * 15,
          v = hash(lo, edge) * 17;
        const tone = (y: number) => (steel ? 0.94 : brick ? 0.78 : 0.54) * (1 - (0.74 * (y - belt)) / (28 - belt));
        panels.flat(
          [x0, a, 0.07],
          [x1, a, 0.07],
          [x1, c, 0.07],
          [x0, c, 0.07],
          [
            [u, v],
            [u + w * 2, v],
            [u + w * 2, v + 2 * (c - a)],
            [u, v + 2 * (c - a)],
          ],
          [tone(a), tone(a), tone(c), tone(c)],
        );
        if (lo === a && lo > belt)
          p.add('steelDark', bar(steel ? 0.29 : 0.12, steel ? 0.43 : 0.19, a, 0.12), { shade: 0.6 });
      }
      if (y0 >= belt) continue;
      if (y1 >= belt) {
        p.add('steelDark', bar(0.73, 0.46, 9.43, 0.36));
        for (const y of [9.04, 9.82]) p.add(brick ? 'cutSteel' : 'steel', bar(0.13, 0.91, y, 0.46), { slide: true });
        p.add('railSteel', box(0.13, 0.69, 0.42, 0).translate(mid, 9.45, 0.66));
      }
      const foot = steel ? 0.61 : brick ? 0.32 : 1.16;
      if (y0 === 0) {
        p.add('steelDark', bar(foot, 0.102, foot / 2, 0.062), { slide: true, shade: steel || brick ? 1 : 0.4 }); // dark behind the stations, or the pale things on them vanish
        p.add('railSteel', bar(0.068, 0.15, foot, 0.081), { shade: steel || brick ? 1 : 0.6 });
      }
      const top = Math.min(y1, belt);
      if (steel) {
        for (let k = 0; k < 3; k++) {
          const a = Math.max(y0, foot, k * 3),
            c = Math.min(top, (k + 1) * 3);
          if (c <= a) continue;
          p.add('steel', bar(c - a - 0.04, 0.064, (a + c) / 2, 0.073), {
            shade: 0.59 + 0.1 * hash(edge, k),
            slide: true,
          });
          p.add('railSteel', bar(0.16, 0.21, c - 0.08, 0.122), { shade: 0.54 });
          for (let x = x0 + 0.2; x < x1; x += 0.42)
            p.add(
              'cutSteel',
              rod(0.041, 0.038, 6)
                .rotateX(Math.PI / 2)
                .translate(x, c - 0.08, 0.233),
            );
        }
        continue;
      }
      const cols = Math.max(1, Math.round(w / (brick ? 0.88 : 1.2))),
        rows = brick ? 18 : 7;
      const pitch = w / cols,
        h = (belt - foot) / rows;
      for (let j = 0; j < rows; j++) {
        const bottom = foot + j * h,
          a = Math.max(y0, bottom),
          c = Math.min(top, bottom + h) - (brick ? 0.019 : 0);
        if (c <= a) continue;
        for (let i = 0; i <= cols; i++) {
          const start = x0 + pitch * (i - (brick ? 0.5 * (j % 2) : 0));
          const l = Math.max(x0, start),
            r = Math.min(x1, start + pitch) - (brick ? 0.023 : 0);
          if (r <= l + 0.001) continue;
          const lot = hash(edge, i, j);
          const repaired = !brick && (edge === 66 || edge === 67 || edge === 57) && j >= 1 && j < 3 + (i % 2);
          const shade = (x: number, y: number) => {
            if (brick) return (0.35 + 0.12 * lot) * (0.68 + 0.32 * Math.min(1, y / 3));
            const [wx, , wz] = run.at(x, y, 0);
            const stain = 3.3 + 1.6 * Math.cos(wx * 0.32 + wz * 0.21) + 0.53 * Math.sin(wz * 1.6 + wx * 0.7);
            return repaired
              ? 0.84
              : (0.68 + 0.045 * lot) * (1 - 0.74 * Math.min(1, Math.max(0, (stain + 1.4 - y) / 3)));
          };
          const u = 1.2 * Math.floor(lot * 90),
            v = 1.2 * Math.floor(hash(j, edge, i) * 80);
          const b0 = v + (1.2 * (a - bottom)) / h,
            b1 = v + (1.2 * (c - bottom)) / h;
          lining.flat(
            [l, a, 0.08],
            [r, a, 0.08],
            [r, c, 0.08],
            [l, c, 0.08],
            [
              [u, b0],
              [u + 1.2, b0],
              [u + 1.2, b1],
              [u, b1],
            ],
            [shade(l, a), shade(r, a), shade(r, c), shade(l, c)],
          );
          if (!brick && c < 4 && c - a > 0.25)
            p.add(
              'cutSteel',
              rod(0.029, 0.025, 6)
                .rotateX(Math.PI / 2)
                .translate((l + r) / 2, (a + c) / 2, 0.083),
            );
        }
      }
    }
    if (!panels.empty) p.add(steel ? 'sageGrey' : brick ? 'aluminiumDark' : 'hallScorched', panels.build());
    if (!lining.empty) p.add(brick ? 'scorchedCeramic' : 'hallScorched', lining.build());
    if (seams.includes(edge)) {
      // The web steps out clear of walking height and carries the gallery.
      p.add('steelDark', box(0.86, 28, 0.21, 0.03).translate(0, 14, 0.04));
      p.add('steel', box(0.34, 23, 0.91, 0).translate(0, 16.5, 0.51));
      p.add('railSteel', box(0.69, 23, 0.15, 0.023).translate(0, 16.5, 0.94));
      for (const y of [5.3, 9.46, 17, 24]) p.add('steelDark', box(0.93, 0.56, 1.12, 0.032).translate(0, y, 0.51));
    }
    backing.place(b, run.matrix);
    p.place(b, run.matrix, 0, { shadow: false });
  }
}

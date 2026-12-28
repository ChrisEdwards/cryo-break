import type { LevelBuilder, V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';
import { crossings } from '../kit/ceiling';
import { Part } from '../kit/paint';
import { box, tube } from '../kit/shape';
import { hullFrame } from '../kit/foundry';
import { line, type Point } from './layout';

type Span = [Point, Point];

// Take the repair line's radial stations from its actual wall facets. The gallery
// and lift have straight roof girders clipped to the shell at each station.
function spans(id: string, outline: Outline): Span[] {
  if (id === 'repair') return line.map(({ left, right }) => [left, right]);
  const alongZ = id === 'gallery';
  const axis = alongZ ? 0 : 1;
  const ends = outline.map((v) => v[axis]);
  const start = id === 'crib' ? 1.6 : Math.min(...ends) + 2;
  const result: Span[] = [];
  for (let s = start; s < Math.max(...ends); s += 4) {
    for (const [a, b] of crossings(outline, alongZ ? 'z' : 'x', s)) {
      if (b - a > 3)
        result.push(
          alongZ
            ? [
                [s, a],
                [s, b],
              ]
            : [
                [a, s],
                [b, s],
              ],
        );
    }
  }
  return result;
}

export function shopRoof(b: LevelBuilder, id: string, outline: Outline, y: number) {
  const p = new Part(),
    low = id === 'crib';
  const ribs = spans(id, outline);
  const depth = low ? 0.28 : 0.46;
  const path = (t: number, drop: number): V3[] => ribs.map(([[x, z], [u, v]]) => [x + t * (u - x), y - drop, z + t * (v - z)]);
  for (const [[x, z], [u, v]] of ribs) {
    const w = Math.hypot(u - x, v - z),
      yaw = -Math.atan2(v - z, u - x);
    const q = new Part();
    q.add('hullBlack', box(w, depth, 0.15, 0).translate(w / 2, -depth / 2, 0));
    q.add('railSteel', box(w, 0.074, 0.37, 0.012).translate(w / 2, -depth, 0), { shade: id === 'repair' ? 0.26 : 0.68 });
    if (id === 'repair') {
      const bays = Math.ceil(w / 3.5),
        span = w / bays;
      q.add('hullBlack', box(w, 0.45, 0.22, 0).translate(w / 2, -1.68, 0), { shade: 0.58 });
      for (const h of [-1.5, -1.86]) q.add('railSteel', box(w, 0.095, 0.46, 0).translate(w / 2, h, 0), { shade: 0.27 });
      for (let j = 0; j < bays; j++) {
        const a = (j + 0.5) * span;
        q.add(
          'hullBlack',
          box(Math.hypot(span, 1.14), 0.26, 0.22, 0.014)
            .rotateZ((j % 2 ? 1 : -1) * Math.atan2(1.14, span))
            .translate(a, -1.05, 0),
        );
        q.add('charcoal', box(0.57, 0.41, 0.21, 0.023).translate(j * span, -1.63, 0));
      }
    }
    if (low) {
      // The short facets round the booth aren't separate structural bays.
      for (const side of [0, w]) {
        const at = x + side;
        if (z > 9 && at > -71.3 && at < -66.7) continue;
        q.merge(hullFrame(y, 1, 1, 1, true), side, -y, 0, side ? -Math.PI / 2 : Math.PI / 2);
      }
    }
    for (let s = 1; s < w - 0.5; s += 2) q.add('steel', box(0.085, depth - 0.06, 0.32, 0).translate(s, -depth / 2, 0));
    p.merge(q, x, y, z, yaw);
  }
  for (const t of [0.19, 0.39, 0.61, 0.81]) {
    const points = path(t, 0.13);
    for (let i = 1; i < points.length; i++) {
      const [x, h, z] = points[i - 1],
        [u, , v] = points[i];
      const length = Math.hypot(u - x, v - z);
      p.add(
        'steel',
        box(length + 0.04, 0.19, 0.13, 0)
          .rotateY(-Math.atan2(v - z, u - x))
          .translate((x + u) / 2, h, (z + v) / 2),
        { shade: 0.55 },
      );
    }
  }
  const r = low ? 0.19 : 0.34;
  const duct = path(0.82, depth + r + 0.06);
  p.add('steel', tube(duct, r, 14), { shade: 0.64 });
  for (let i = 0; i < duct.length; i++) {
    const a = duct[Math.max(0, i - 1)],
      c = duct[Math.min(duct.length - 1, i + 1)];
    const [x, h, z] = duct[i],
      yaw = -Math.atan2(c[2] - a[2], c[0] - a[0]);
    p.add(
      'railSteel',
      box(0.16, 0.17, r)
        .rotateY(yaw)
        .translate(x, h + r, z),
    );
    p.add(
      'hullBlack',
      box(0.15, 0.08, 2 * r + 0.12)
        .rotateY(yaw)
        .translate(x, h - r, z),
    );
    for (const s of [-1, 1])
      p.add(
        'railSteel',
        box(0.1, 2 * r, 0.045)
          .rotateY(yaw)
          .translate(x + s * (r + 0.02) * Math.sin(yaw), h, z + s * (r + 0.02) * Math.cos(yaw)),
      );
  }
  for (let i = 0; i < 4; i++) p.add(i === 1 ? 'rustChip' : 'charcoal', tube(path(0.18 + i * 0.015, depth + 0.09), 0.065, 7));
  p.place(b, [0, 0, 0], 0, { shadow: false });
}

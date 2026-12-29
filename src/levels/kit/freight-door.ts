import { PlaneGeometry } from 'three';
import { Part, hash, toRing } from './paint';
import { box, plate, rod, tube } from './shape';
import { hexBolt } from './panels';

export const lockLevels = [0.825, 0.612, 0.398, 0.185];
export const slotLevel = 0.574;
const slots = 8;

// A shallow buckled sheet over the rear liner. Deform the actual face
// so the bruise changes with the view and the ribs stay straight.
function buckle(width: number, height: number, side: number) {
  const g = new PlaneGeometry(width, height, 28, 14),
    a = g.getAttribute('position');
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i) - side * 0.36,
      y = a.getY(i) + 0.085 * side;
    const r = Math.hypot(x * 1.31, y * 2.18);
    const folds = 0.015 * Math.cos(6 * Math.atan2(y, x) + r * 5) + 0.018 * hash(i, side);
    a.setZ(i, -0.064 + Math.max(0, 1 - r) * (folds - 0.044 * Math.cos(5.7 * r)));
  }
  g.computeVertexNormals();
  return toRing(g);
}

// Back the panels into the 24 cm pocket. From the sill the top flanges
// hide 17 cm of skin. The lift sees the backs of the same panels.
export function freightLeaf(span: number, h: number, side: number) {
  const p = new Part(),
    W = span / 2,
    H = h / 2,
    step = h * 0.133;
  const X = (x: number) => side * (x - W);
  const ySlot = (slotLevel - 0.5) * h;
  for (const s of [-1, 1]) {
    const inner = s === -side,
      x = s * (W - (inner ? 0.26 : 0.13));
    p.add('hullBlack', box(inner ? 0.52 : 0.26, h, 0.224, 0.014).translate(x, 0, -0.008));
    p.add('steel', box(0.084, h - 0.04, 0.036, 0.008).translate(x + s * 0.065, 0, 0.093), { shade: 0.61 });
    for (let i = 0; i < 22; i++) p.add('cutSteel', hexBolt(0.036, 0.019).translate(x - s * 0.065, ((i + 0.5) * h) / 22 - H, 0.101));
  }
  const cx = side * 0.13,
    w = span - 0.78;
  for (let i = -3; i <= 2; i++) {
    const y = ySlot + i * step,
      frost = i === -3 ? 0.18 : 0;
    if (i === 0) {
      for (const s of [-1, 1]) {
        p.add('hullBlack', box(w, (step - 0.79) / 2, 0.06).translate(cx, y + (s * (step + 0.79)) / 4, -0.09));
        p.add('railSteel', box(0.29, 0.81, 0.18, 0.012).translate(cx + s * (w / 2 - 0.145), y, -0.02));
        p.add('steel', box(w, 0.097, 0.186, 0.013).translate(cx, y + s * 0.432, -0.015), { shade: 0.62 });
      }
      for (let j = 1; j < slots; j++)
        p.add('steel', box(0.068, 0.8, 0.202, 0.012).translate(cx + (j / slots - 0.5) * (w - 0.58), y, -0.016));
    } else {
      if (i === -1) p.add('steelDark', buckle(w, step, side).translate(cx, y, 0), { slide: true, shade: 0.86 });
      p.add('hullBlack', box(w, step, i === -1 ? 0.006 : 0.052, 0.002).translate(cx, y, i === -1 ? -0.115 : -0.091), {
        slide: true,
        shade: 1.22 + 0.23 * hash(i, side),
        frost,
      });
      // Folded returns and the dirt line under the lip.
      p.add('rubber', box(w, 0.134, 0.026, 0).translate(cx, y + step / 2 - 0.16, -0.064), { shade: 0.44 });
      for (const s of [-1, 1])
        p.add('steelDark', box(0.072, step - 0.19, 0.11, 0.012).translate(cx + s * (w / 2 - 0.033), y, -0.015), { frost });
    }
  }
  for (let j = -3; j <= 3; j++) {
    const y = ySlot + (j - 0.5) * step;
    p.add('steel', box(w + 0.035, 0.208, 0.216, 0.022).translate(cx, y, -0.011), {
      shade: 0.48,
      wear: 1.5,
      frost: j === -3 ? 0.34 : 0,
    });
    for (let i = 0; i < 6; i++) p.add('cutSteel', hexBolt(0.043, 0.024).translate(cx + (i / 5 - 0.5) * (w - 0.22), y, 0.094));
  }
  // The shaft side exposes the riveted reverse flanges.
  for (let i = -3; i <= 3; i++) {
    const y = ySlot + (i - 0.5) * step;
    p.add('railSteel', box(w, 0.134, 0.02, 0.005).translate(cx, y, -0.11));
  }
  const bottom = ySlot - 3.5 * step + H,
    top = H - ySlot - 2.5 * step;
  for (const s of [-1, 1]) {
    const size = s < 0 ? bottom : top;
    p.add('hullBlack', box(w, size, 0.169, 0.02).translate(cx, s * (H - size / 2), -0.024), { frost: s < 0 ? 0.24 : 0 });
    p.add('steel', box(w - 0.05, 0.153, 0.209, 0.018).translate(cx, s * (H - 0.112), -0.008), { shade: 0.68, frost: s < 0 ? 0.32 : 0 });
  }
  for (let i = 0; i < 6; i++) {
    const x = X(0.85 + (i * (w - 0.69)) / 5) - 0.307;
    p.add(
      'foundryOrange',
      plate(
        [
          [0, 0],
          [0.226, 0],
          [0.614, 0.49],
          [0.388, 0.49],
        ],
        0.026,
        { c: 0.005 },
      ).translate(x, -H + 0.24, 0.082),
      { wear: 2, slide: true, shade: 1.45 },
    );
  }
  for (let i = 0; i < 17; i++) {
    const x = X(span - 0.23 - i * 0.067),
      len = 0.028 + 0.122 * hash(side, i);
    p.add(
      'pearlCool',
      plate(
        [
          [0, 0],
          [0.043, len],
          [0.077, len * 0.24],
          [0.113, 0],
        ],
        0.034,
        { c: 0 },
      ).translate(x, -H + 1.387, 0.092),
      { frost: 0.72 },
    );
  }
  return p;
}

export function freightFrame(w: number, h: number) {
  const p = new Part(),
    W = w / 2;
  for (const s of [-1, 1]) {
    const x = s * (W + 0.72);
    p.decal({ kind: 'scuff', w: 0.43, h: 2.45, seed: s + 3, strength: 0.91 }, s * (W + 1.57), 1.31, 1.316);
    p.decal({ kind: 'frost', w: 0.46, h: 1.23, seed: s + 4, strength: 0.92 }, s * (W + 1.57), 0.626, 1.318);
    p.add('hullBlack', box(1.48, h, 0.32, 0.04).translate(x, h / 2, 0.37));
    for (const dx of [-0.56, 0.56]) {
      p.add('steel', box(0.152, h, 0.58, 0.028).translate(x + dx, h / 2, 0.77));
      p.add('railSteel', box(0.077, h, 0.085, 0.012).translate(x + dx, h / 2, 1.08));
    }
    p.add('foundryOrange', box(0.49, h + 0.58, 0.64, 0.05).translate(s * (W + 1.57), (h + 0.58) / 2, 0.994), {
      wear: 2.1,
      slide: true,
    });
    for (let i = 0; i < 14; i++)
      for (const dx of [-0.126, 0.126]) p.add('railSteel', hexBolt(0.043).translate(s * (W + 1.57) + dx, 0.25 + i * 0.907, 1.31));
    for (const y of [0.63, h - 0.63]) {
      p.add('steelDark', box(1.17, 0.42, 0.46, 0.065).translate(x, y, 0.78));
      p.add(
        'steel',
        rod(0.112, 1.34)
          .rotateZ(-Math.PI / 2)
          .translate(x - 0.67, y, 1.07),
      );
    }
    for (let i = 0; i < 8; i++) {
      const r = 0.036 + hash(i, s) * 0.073;
      p.add(
        'pearlCool',
        tube(
          [
            [x - 0.7 + i * 0.22, 0.02, 1.28],
            [x - 0.59 + i * 0.22, r, 1.38],
            [x - 0.42 + i * 0.22, 0.024, 1.36],
          ],
          r,
          6,
        ),
        { frost: 0.7 },
      );
    }
    p.add('foundryOrange', box(0.41, h, 0.47, 0.033).translate(s * (W + 0.24), h / 2, -0.42), { wear: 1.7 });
  }
  p.add('foundryOrange', box(w + 2.7, 0.58, 0.65, 0.055).translate(0, h + 0.29, 0.994), { wear: 2 });
  p.add('hullBlack', box(w + 2.6, 0.18, 1.45, 0.018).translate(0, h + 0.106, 0.146));
  p.add('steel', box(w + 0.1, 0.064, 1.33, 0.007).translate(0, -0.028, 0));
  for (let i = -9; i <= 9; i++) p.add('steel', hexBolt(0.044).translate(i * 0.55, h + 0.31, 1.315));
  return p;
}

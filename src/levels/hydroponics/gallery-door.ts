// The door to the coils: a wide freezer leaf in two halves, ribbed, gasketed and iced along its foot.
import { icicle } from '../kit/ice';
import { pick, Part } from '../kit/paint';
import { hexBolt } from '../kit/panels';
import { barX, box, plate, turn, type G, type V2 } from '../kit/shape';

/** One face, looking along +z from z = 0. */
function face(w: number, h: number, seed: number): Part {
  const p = new Part(), half = w / 2;
  for (const s of [-1, 1]) {
    const cx = s * half / 2;
    p.add(s < 0 ? 'coldSage' : 'coldSage', box(half - 0.03, h - 0.04, 0.07, 0.016, { open: ['-z'], border: 0.3 }).translate(cx, 0, 0.075), { slide: true, frost: 0.3, shade: pick(0.92, 1.02, seed, s) });
    // Pressed stiffeners, and a kick plate with the knocks of a thousand trolleys.
    for (const y of [-0.28, 0.16, 0.6, 1.04]) p.add('coldSageDeep', barX([[0.108, -0.07], [0.134, -0.045], [0.134, 0.045], [0.108, 0.07]].map(([z, a]): V2 => [z!, a! + y]), half - 0.42, { bevel: 0.004 }).translate(cx - (half - 0.42) / 2, 0, 0), { slide: true, frost: 0.36 });
    p.add('stainless', box(half - 0.1, 0.5, 0.012, 0.004, { open: ['-z'] }).translate(cx, -h / 2 + 0.32, 0.115), { slide: true, frost: 0.55 });
    for (let i = 0; i < 6; i++) for (const y of [0.11, 0.53]) p.add('stainless', hexBolt(0.012).translate(s * (0.12 + (half - 0.24) * i / 5), -h / 2 + y, 0.12), { frost: 0.2 });
    // Hinged clamps up the outer edge.
    for (const y of [-0.5, 0.35, 1.05]) p.add('castDark', box(0.16, 0.11, 0.05, 0.012, { open: ['-z'] }).translate(s * (half - 0.14), y, 0.12), { frost: 0.36 }).add('stainless', turn([[0, 0], [0.026, 0], [0.026, 0.05], [0, 0.055]], 12).rotateX(Math.PI / 2).translate(s * (half - 0.14), y, 0.14), { frost: 0.2 });
    p.add('stainless', plate([[-0.03, -0.3], [0.03, -0.3], [0.03, 0.3], [-0.03, 0.3]], 0.03, { holes: [[[-0.012, -0.24], [0.012, -0.24], [0.012, 0.24], [-0.012, 0.24]]], c: 0.006 }).translate(s * 0.16, -0.06, 0.142), { frost: 0.2 });
  }
  p.add('rubber', box(0.05, h - 0.03, 0.05, 0.008, { open: ['-z'] }).translate(0, 0, 0.09), {});
  // Amber bars on the meeting edge: it opens from the middle.
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.add('amber', box(0.1, 0.045, 0.004, 0.001, { open: ['-z'] }).rotateZ(s * 0.7).translate(s * 0.09, 0.82 + i * 0.1, 0.112), { frost: 0.2 });
  for (let i = 0; i < 26; i++) { const x = pick(-half + 0.1, half - 0.1, seed, i), n = pick(0.04, 0.16, seed, i, 2); p.add('frost', icicle(n, 0.012, i).translate(x, -h / 2 + 0.06 + pick(0, 0.02, i), 0.123), { frost: 0.7 }); }
  return p;
}
export function coilDoorLeaf(w: number, h: number): G {
  const p = new Part();
  p.add('steelDark', box(w, h, 0.13, 0.004), { slide: true, frost: 0.2 });
  p.merge(face(w, h, 1)); p.merge(face(w, h, 2), 0, 0, 0, Math.PI);
  return p.bake();
}

// The Heart's gallery: a ring of planted trough hung under the foot of the dome, all round the far side. From the door it is the
// line that ties wall and dome together; from the foot of the main it is the green you look up into. Nobody can reach it.
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh, slabGeometry, type Outline } from '../shared/blockout';
import { bar, beam, dress, front, round, stud } from './heart-kit';
import { beside, drumAt, eaves, GALLERY, GROUND, HEART_CENTER, heartRoof, inDrum, RIBS, strip } from './heart-layout';
import { collidersOnly, Part, pick, type Paint } from '../kit/paint';
import { ball, box, tube, unit, type V2 } from '../kit/shape';

const { from, to, wide, y } = GALLERY, STEP = 3, N = Math.round((to - from) / STEP);
/** Its edge over the garden, with the drop on its left. */
export const GALLERY_LINE: Outline = Array.from({ length: N + 1 }, (_, i) => drumAt(GALLERY.r, to - i * STEP));
/** The trough inside its walls, and the height of its soil. */
export const GALLERY_BED = strip(GALLERY_LINE, -0.1, -wide + 0.1), GALLERY_SOIL = y + 0.24;
/** How far back in the trough a point is, 0 to 1. */
export const galleryBack = (x: number, z: number) => {
  const { r, degrees } = inDrum(x, z), [a, c] = drumAt(GALLERY.r, degrees), out = Math.hypot(a - HEART_CENTER[0], c - HEART_CENTER[1]);
  return Math.max(0, Math.min(1, out * (r / GALLERY.r - 1) / wide));
};
const LOW = y - 0.42, HIGH = y + 0.34;

export function heartGallery(b: LevelBuilder) {
  collidersOnly(b, () => { for (let i = 0; i < N; i += 4) blockMesh(b, 'cover', slabGeometry(strip(GALLERY_LINE.slice(i, i + 5), 0, -wide), HIGH, HIGH - LOW)); });
  // Thirds, so that what is behind you isn't drawn.
  for (let k = 0; k < 3; k++) dress(b, `gallery-${k}`, () => { const p = new Part(); third(p, Math.round(N * k / 3), Math.round(N * (k + 1) / 3), k); p.place(b, [0, 0, 0]); });
}

function third(p: Part, i0: number, i1: number, k: number) {
  const line = GALLERY_LINE.slice(i0, i1 + 1), at = (by: number, h: number) => beside(GALLERY_LINE, by).slice(i0, i1 + 1).map(([x, z]): V3 => [x, h, z]);
  front(p, line, LOW + 0.1, HIGH, { foot: false, lamps: 2, pitch: 2, row: 2, seed: k + 5 });
  // The channel that carries it: a flange under the panels, the soffit, the back.
  p.add('warmGreyDark', beam(at(0, LOW), [[0.03, 0.12], [0.03, 0], [-wide, 0], [-wide, HIGH - LOW], [-wide + 0.06, HIGH - LOW], [-wide + 0.06, 0.12]], [0, 1, 0], { open: true, wear: 0 }), { slide: true, shade: 0.9 });
  p.add('galvDark', beam(at(0.05, LOW), [[-0.06, -0.03], [0.04, -0.03], [0.04, 0.13], [0.015, 0.13], [0.015, 0], [-0.06, 0]], [0, 1, 0], { wear: 0 }), { slide: true, shade: 1.1 });
  p.add('soil', beam(at(-0.05, GALLERY_SOIL), [[0, 0], [-wide + 0.1, 0]], [0, 1, 0], { open: true }), { slide: true });
  // What feeds it runs under it in the colours of the wall's own pipes.
  for (const [by, r, drop, paint] of [[-0.34, 0.1, 0.16, 'pipeBlue'], [-0.6, 0.06, 0.12, 'pipeRed'], [-0.78, 0.05, 0.11, 'pipeYellow'], [-0.98, 0.075, 0.14, 'pvcWhite']] as [number, number, number, Paint][])
    p.add(paint, tube(at(by, LOW - drop), r, 7, { swap: true }), { slide: true });
  // A yellow rail along the back of the planting, on posts.
  for (const [h, r] of [[1.05, 0.036], [0.62, 0.024]] as const) p.add('railYellow', beam(at(-0.16, HIGH + h - 0.16), round(r, 7), [0, 1, 0], { wear: 0 }), { slide: true, shade: 0.8 });
  for (let i = i0; i <= i1; i++) {
    const [x, z] = GALLERY_LINE[i]!, [ax, az] = GALLERY_LINE[Math.max(0, i - 1)]!, [cx, cz] = GALLERY_LINE[Math.min(N, i + 1)]!, along = unit([cx - ax, 0, cz - az]), inward: V3 = [along[2], 0, -along[0]], yaw = Math.atan2(-along[2], along[0]);
    const spot = (by: number, h: number): V3 => [x + inward[0] * by, h, z + inward[2] * by];
    if (i % 2 === 0) p.add('galv', tube([spot(-0.16, HIGH - 0.1), spot(-0.16, HIGH + 0.89)], 0.02, 6), {});
    // Ribs across the soffit, with the pipes' hangers.
    const [mx, , mz] = spot(-wide / 2, 0);
    p.add('galvDark', box(0.09, 0.09, wide - 0.06, 0.012, { open: ['+y'] }).rotateY(yaw).translate(mx, LOW - 0.035, mz), { slide: true });
    p.add('galvDark', box(0.05, 0.03, 0.86, 0.006).rotateY(yaw).translate(...spot(-0.66, LOW - 0.275)), {});
    for (const by of [-0.21, -1.09]) p.add('stainless', tube([spot(by, LOW - 0.29), spot(by, LOW)], 0.011, 5), {});
    if (i % 2 === 1) for (const by of [0.0, -wide + 0.02]) hanger(p, spot(by, HIGH), i);
    // A lamp under every other bay, turned to the wall.
    if (i % 4 === 2) {
      p.add('aluminiumDark', box(1.25, 0.1, 0.24, 0.015).rotateY(yaw).translate(...spot(-wide - 0.02, LOW - 0.12)), {});
      p.lens(box(1.15, 0.01, 0.17, 0.002).rotateY(yaw).translate(...spot(-wide - 0.02, LOW - 0.176)), 0xffc27a, 3);
    }
  }
  // Every frame of the dome lends it an arm.
  for (const rib of RIBS) { const i = (to - rib) / STEP; if (i >= i0 && i < i1 && i > 0.5) arm(p, rib); }
  if (k === 0) end(p, GALLERY_LINE[0]!, GALLERY_LINE[1]!); if (k === 2) end(p, GALLERY_LINE[N]!, GALLERY_LINE[N - 1]!);
}
/** A rod up to the dome, with a turnbuckle. */
function hanger(p: Part, [x, h, z]: V3, i: number) {
  const top = heartRoof(x, z) + 0.05;
  p.add('galvDark', tube([[x, h - 0.12, z], [x, top, z]], 0.022, 6), {}); p.add('castGrey', box(0.2, 0.05, 0.2, 0.012).translate(x, top - 0.12, z), {});
  p.add('castGrey', tube([[x, h + 0.45, z], [x, h + 0.72, z]], 0.038, 7, { caps: true }), { shade: pick(0.9, 1.1, i) });
}
/** A strut from the wall's frame up to the trough's back, with a foot plate and gussets. */
function arm(p: Part, degrees: number) {
  const [wx, wz] = drumAt(0.985, degrees), [gx, gz] = drumAt(GALLERY.r, degrees), run = Math.hypot(gx - wx, gz - wz), dir = unit([gx - wx, 0, gz - wz]), foot = Math.min(GROUND + eaves(degrees) - 1.1, LOW - 1.2);
  const s = run - wide + 0.3, at = (t: number, h: number): V3 => [wx + dir[0] * t, h, wz + dir[2] * t], up: V3 = [0, 1, 0];
  const I: V2[] = [[-0.13, -0.17], [0.13, -0.17], [0.13, -0.14], [0.025, -0.13], [0.025, 0.13], [0.13, 0.14], [0.13, 0.17], [-0.13, 0.17], [-0.13, 0.14], [-0.025, 0.13], [-0.025, -0.13], [-0.13, -0.14]];
  p.add('galvDark', beam([at(0.3, foot), at(s, LOW - 0.36), at(run + 0.02, LOW - 0.36)], I, up, { wear: 0 }), { slide: true, shade: 0.95 });
  p.add('galvDark', beam([at(s - 0.1, LOW - 0.36), at(s - 0.1, Math.min(LOW + 1.4, GROUND + eaves(degrees) + 1))], bar(0.16, -0.06, 0.06), dir, { wear: 0 }), { slide: true });
  p.add('castGrey', box(0.56, 0.62, 0.8, 0.02).rotateY(Math.atan2(dir[0], dir[2])).translate(...at(0.15, foot)), {});
  for (const v of [-0.2, 0.2]) for (const u of [-0.18, 0.18]) p.add('stainless', ball(0.03, 6, 4).translate(...at(0.56, foot + v)).translate(-dir[2] * u, 0, dir[0] * u), {});
}
/** A plate over each end. */
function end(p: Part, a: Outline[number], c: Outline[number]) {
  const t = unit([c[0] - a[0], 0, c[1] - a[1]]), out = inDrum(...a), [ox, oz] = drumAt(out.r + 0.01, out.degrees), o = unit([ox - a[0], 0, oz - a[1]]);
  p.add('warmGreyDark', box(wide + 0.1, HIGH - LOW + 0.06, 0.05, 0.012).rotateY(Math.atan2(t[0], t[2])).translate(a[0] + o[0] * wide / 2, (HIGH + LOW) / 2, a[1] + o[2] * wide / 2), {});
  p.add('stainless', stud(0.02).translate(a[0], HIGH, a[1]), {});
}

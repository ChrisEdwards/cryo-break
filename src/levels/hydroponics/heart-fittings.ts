// What the Heart's plants hang from and wait in: rails with their misting lines, cables round the wall, and four empty
// beds with a plan for the first harvest after everyone wakes.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockMesh, slabGeometry, type Outline } from '../shared/blockout';
import { bar, beam, dress, stud } from './heart-kit';
import { sheet, sides } from './heart-ground';
import { drumAt, heartRoof, inset, RAILS, TREES, WAKE_BEDS, WAKE_SIGN, WAKE_TERRACE, WIRES } from './heart-layout';
import { collidersOnly, Part, pick } from '../kit/paint';
import { ball, box, plate, rod, tube, turn } from '../kit/shape';

export function heartFittings(b: LevelBuilder) {
  for (const { at: [x, y, z], height } of TREES) b.physics.addStaticTrimesh(new THREE.CylinderGeometry(0.14, 0.24, height * 0.75, 7).translate(x, y + height * 0.375, z));
  collidersOnly(b, () => { for (const plan of WAKE_BEDS) blockMesh(b, 'cover', slabGeometry(plan, WAKE_TERRACE + 0.5, 0.5)); });
  dress(b, 'lines', () => { const p = new Part(); rails(p); wires(p); p.place(b, [0, 0, 0]); });
  dress(b, 'wake', () => { const p = new Part(); WAKE_BEDS.forEach((plan, i) => bed(p, plan, i)); sign(p); p.place(b, [0, 0, 0]); });
  // Two nozzles are open at any time: a breath of mist off the rail.
  for (const [i, at] of [[0, 0.3], [2, 0.6], [7, 0.5]] as const) {
    const [a, c] = RAILS[i]!.line, x = a[0] + (c[0] - a[0]) * at, z = a[2] + (c[2] - a[2]) * at;
    b.waterFlow({ kind: 'mist', from: [x, a[1] - 0.3, z], to: [x + 0.4, a[1] - 2, z + 0.3], width: 1.2, tint: 0xffe2b8, opacity: 0.16, phase: i * 1.3, mistBatch: 'heart' });
  }
}

/** Two-inch pipe on threaded rods, a misting line clipped under it. */
function rails(p: Part) {
  RAILS.forEach(({ line: [a, c] }, i) => {
    const run = Math.hypot(c[0] - a[0], c[2] - a[2]), ux = (c[0] - a[0]) / run, uz = (c[2] - a[2]) / run, at = (s: number, y = 0, side = 0): V3 => [a[0] + ux * s - uz * side, a[1] + y, a[2] + uz * s + ux * side], over = 0.45;
    p.add('galv', tube([at(-over), at(run + over)], 0.085, 14, { swap: true }), { slide: true });
    for (const s of [-over, run + over]) p.add('castGrey', tube([at(s - 0.05), at(s + 0.05)], 0.1, 14, { caps: true }), {});
    for (const s of [run * 0.06, run * 0.5, run * 0.94]) {
      p.add('castGrey', tube([at(s - 0.035), at(s + 0.035)], 0.098, 12, { caps: true }), {});
      if (s === run * 0.5 && run < 6) continue;
      const [x, y, z] = at(s, 0.09), top = heartRoof(x, z) + 0.05;
      p.add('castGrey', tube([[x, y, z], [x, top, z]], 0.022, 7), { shade: 0.8 });
      p.add('castGrey', turn([[0.022, 0], [0.036, 0.01], [0.036, 0.14], [0.022, 0.15]], 8).translate(x, y + 0.02, z), {});
      p.add('castGrey', box(0.22, 0.05, 0.22, 0.012).translate(x, top - 0.12, z), {});
    }
    // Misting line, its nozzles, and the hose that feeds it.
    p.add('rubber', tube([at(-over + 0.1, -0.13, 0.05), at(run / 2, -0.15, 0.05), at(run + over - 0.1, -0.13, 0.05)], 0.018, 7), {});
    for (let s = 0.2; s < run; s += 0.95) p.add('brass', turn([[0.012, 0], [0.016, 0.01], [0.016, 0.04], [0.02, 0.05], [0, 0.052]], 7).translate(...at(s, -0.2, 0.05)), {}).add('stainless', tube([at(s + 0.1, -0.16, 0.05), at(s + 0.1, 0.09, 0.03)], 0.006, 4), {});
    const [ex, ey, ez] = at(run * 0.94 + 0.12, 0, 0.05), top = heartRoof(ex, ez);
    p.add('rubber', tube([[ex, ey - 0.14, ez], [ex + 0.05, ey + 0.4, ez], [ex + 0.03, (ey + top) / 2, ez + 0.05], [ex, top, ez]], 0.022, 7), { shade: pick(0.8, 1, i) });
  });
}
/** Cable on brackets out from the wall. */
function wires(p: Part) {
  for (const { from, to, y, r: hoop } of WIRES) {
    const n = Math.ceil((to - from) / 4), node = (i: number, r = hoop ?? 0.972): V3 => { const [x, z] = drumAt(r, from + (to - from) * i / n); return [x, y, z]; };
    p.add('stainless', tube(Array.from({ length: n + 1 }, (_, i) => node(i)), 0.014, 5), {});
    for (let i = 0; i <= n; i++) {
      const a = node(i), w = node(i, 1);
      // A hoop hangs from the dome on rods; the rest stand off the wall.
      if (hoop) { if (i % 2 === 0) p.add('galvDark', tube([a, [a[0], heartRoof(a[0], a[2]) + 0.05, a[2]]], 0.016, 5), {}); continue; }
      p.add('galvDark', tube([a, [w[0], y + 0.05, w[2]]], 0.02, 5), {}).add('galvDark', tube([[a[0] * 0.75 + w[0] * 0.25, y, a[2] * 0.75 + w[2] * 0.25], [w[0], y - 0.32, w[2]]], 0.014, 5), {}).add('castGrey', ball(0.034, 6, 4).translate(...a), {});
    }
  }
}

/** Raked, watered and marked out: nothing sown. */
function bed(p: Part, plan: Outline, index: number) {
  const y = WAKE_TERRACE, top = y + 0.5, xs = plan.map(([x]) => x), zs = plan.map(([, z]) => z), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)], cx = (x0 + x1) / 2, long = z1 - z0;
  sides(p, plan, y, top, { paint: 'sage', pitch: 1.35, foot: true, seed: index + 3 });
  p.add('soil', sheet(inset(plan, 0.05), top - 0.05), { slide: true, shade: 0.85 });
  for (const dx of [-0.42, 0, 0.42]) {
    const line = Array.from({ length: 9 }, (_, i): V3 => [cx + dx + pick(-0.012, 0.012, i, dx, index), top - 0.05, z0 + 0.14 + (long - 0.28) * i / 8]);
    p.add('soil', beam(line, [[-0.18, -0.01], [-0.09, 0.05], [0, 0.075], [0.09, 0.05], [0.18, -0.01]], [0, 1, 0], { open: true }), { slide: true });
    p.add('rubber', tube([[cx + dx + 0.13, top + 0.012, z0 + 0.1], [cx + dx + 0.12, top + 0.02, z0 + long / 2], [cx + dx + 0.13, top + 0.012, z1 - 0.1]], 0.009, 5), {});
    // A marker at the head of each row, still blank.
    p.add('cream', plate([[-0.022, 0], [0, -0.07], [0.022, 0], [0.022, 0.15], [-0.022, 0.15]], 0.004, { back: true, c: 0.001 }).rotateX(-0.12).translate(cx + dx, top + 0.05, z0 + 0.2), { shade: pick(0.9, 1.05, index, dx) });
  }
  // Header pipe, tap, and the frame with its strings up.
  p.add('stainless', tube([[x0 + 0.12, y + 0.1, z0 - 0.07], [x0 + 0.12, top + 0.05, z0 - 0.07], [x0 + 0.12, top + 0.055, z0 + 0.1], [x1 - 0.12, top + 0.055, z0 + 0.1]], 0.015, 8, { swap: true }), {});
  p.add('castGrey', box(0.06, 0.05, 0.06, 0.012).translate(x0 + 0.12, y + 0.33, z0 - 0.07), {}).add('pipeBlue', box(0.09, 0.018, 0.024, 0.005).translate(x0 + 0.15, y + 0.33, z0 - 0.115), {});
  const h = 1.75;
  for (const z of [z0 + 0.5, z1 - 0.4]) {
    p.add('galv', tube([[x0 + 0.03, y + 0.12, z], [x0 + 0.03, top + h - 0.12, z], [x0 + 0.07, top + h - 0.03, z], [x0 + 0.15, top + h, z], [x1 - 0.15, top + h, z], [x1 - 0.07, top + h - 0.03, z], [x1 - 0.03, top + h - 0.12, z], [x1 - 0.03, y + 0.12, z]], 0.019, 8, { swap: true }), {});
  }
  for (const dx of [-0.42, 0, 0.42]) {
    p.add('galv', tube([[cx + dx, top + h + 0.018, z0 + 0.45], [cx + dx, top + h + 0.018, z1 - 0.35]], 0.009, 5), {});
    for (let z = z0 + 0.75; z < z1 - 0.5; z += 0.6) p.add('cream', tube([[cx + dx, top + h + 0.02, z], [cx + dx + pick(-0.02, 0.02, z, dx), top + 0.9, z], [cx + dx, top + 0.02, z]], 0.0032, 4), { shade: 0.95 });
  }
}
function sign(p: Part) {
  const [x, y, z] = WAKE_SIGN, foot = WAKE_TERRACE;
  // Its face is hung by the script (heart-script.ts). A frame, two posts, and the plan below it.
  p.add('aluminium', beam([[x - 0.78, y - 0.26, z + 0.03], [x + 0.78, y - 0.26, z + 0.03], [x + 0.78, y + 0.26, z + 0.03], [x - 0.78, y + 0.26, z + 0.03]], bar(0.05, -0.02, 0.05, 0.008), (i) => i < 2 ? [0, -1, 0] : [0, 1, 0], { closed: true }), {});
  p.add('aluminiumDark', box(1.54, 0.5, 0.02, 0.004).translate(x, y, z + 0.025), {});
  for (const s of [-1, 1]) {
    p.add('galv', rod(0.032, y + 0.42 - foot, 10).translate(x + s * 0.6, foot, z + 0.09), { slide: true }); p.add('castGrey', turn([[0.1, 0], [0.1, 0.014], [0.05, 0.022], [0.04, 0.06]], 14).translate(x + s * 0.6, foot + 0.02, z + 0.09), {});
    for (const k of [-0.17, 0.17]) p.add('stainless', stud(0.012).rotateX(-Math.PI / 2).translate(x + s * 0.6, y + k, z + 0.014), {});
  }
  const q = new Part();
  q.add('aluminiumDark', plate([[-0.46, -0.3], [0.46, -0.3], [0.46, 0.3], [-0.46, 0.3]], 0.02, { back: true, c: 0.006 }), {});
  q.decal({ kind: 'plate', title: 'PLANTING PLAN', lines: ['BED 1   RADISH   WAKE + 28', 'BED 2   BEANS   WAKE + 60', 'BED 3   TOMATO   WAKE + 75', 'BED 4   WHEAT   WAKE + 110'], w: 0.86, h: 0.54, color: 0xd8d0b4 }, 0, 0, 0.001);
  p.merge(q, x, y - 0.66, z + 0.045, Math.PI, 0.18);
}

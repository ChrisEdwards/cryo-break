// The gantry on Cold Storage's east side and the ramp that climbs to it: dark grating in pearl channel, rails with frost
// on them, and the room's line of light along the edge you see from the ice. Draws only; cold-room.ts has the colliders.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { drift } from '../kit/drift';
import { fringe, rime } from '../kit/ice';
import { Part } from '../kit/paint';
import { pulseLine } from '../kit/pulse';
import { box, plate, tube, type V3 } from '../kit/shape';

/** The ramp climbs the south wall, off the ice, and lands at the gantry's south end. */
export const RAMP = { width: 3.2, z: -70.15, foot: 28, top: 43, rise: 5 };
/** The gantry's edge, its height, and where its rail is broken: for the crane's cab, and for the ramp. */
export const EDGE = 43, DECK = 5;
export const RAILS: [from: number, to: number][] = [[-94, -83.56], [-81.24, RAMP.z - RAMP.width / 2 - 0.09]];
export const POSTS = [-92, -86, -80, -74];
const slope = Math.atan2(RAMP.rise, RAMP.top - RAMP.foot);
export const rampY = (x: number) => RAMP.rise * (x - RAMP.foot) / (RAMP.top - RAMP.foot);

export function buildColdWalk(b: LevelBuilder) {
  gantry(b);
  ramp(b);
}

/** One guard: posts, a kick rail, a mid rail and a cap you could lean on with snow lying along it. */
function guard(p: Part, a: V3, c: V3, seed: number) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), q = new Part(), lean = Math.atan2(c[1] - a[1], Math.hypot(c[0] - a[0], c[2] - a[2])), yaw = -Math.atan2(c[2] - a[2], c[0] - a[0]);
  for (const [y, h, d] of [[0.16, 0.05, 0.045], [0.57, 0.05, 0.045]] as const) q.add('steelDark', box(L, h, d, 0.008).translate(L / 2, y, 0), { slide: true, wear: 0.2 });
  q.add('steelDark', box(L, 0.06, 0.095, 0.014).translate(L / 2, 1.05, 0), { slide: true, wear: 0.3 });
  for (let x = 0; x < L; x += 1.9) { const e = Math.min(L, x + 1.9); rime(q, [x, 1.082, 0], [e, 1.082, 0], { r: 0.02, seed: seed + x, cover: 0.8, step: 0.06, needles: 14 }); fringe(q, [x, 1.02, 0.03], [e, 1.02, 0.03], { max: 0.12, seed: seed * 2 + x, cover: 0.42, density: 8 }); }
  p.merge(q, a[0], a[1], a[2], yaw, 0, lean);
  const n = Math.ceil(L / 1.95);
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t, z = a[2] + (c[2] - a[2]) * t, w = new Part();
    w.add('pearl', box(0.07, 1.03, 0.09, 0.012, { open: ['-y'] }).translate(0, 0.515, 0), { slide: true });
    w.add('pearlCool', box(0.17, 0.03, 0.18, 0.006).translate(0, 0.015, 0), { frost: 0.15 });
    for (const s of [0.16, 0.57]) w.add('pearlCool', box(0.09, 0.075, 0.105, 0.01).translate(0, s, 0), {});
    p.merge(w, x, y, z, yaw);
  }
}

function gantry(b: LevelBuilder) {
  const p = new Part(), z0 = -94, z1 = -68, L = z1 - z0, m = (z0 + z1) / 2, end = RAILS[1]![1];
  b.geo('grate', new THREE.BoxGeometry(3.86, 0.04, L).translate(EDGE + 2.02, DECK - 0.02, m));
  // The edge beam: a pearl channel with the light let into it, facing the ice.
  p.add('pearl', box(0.05, 0.42, L, 0.006).translate(EDGE - 0.02, DECK - 0.21, m), { slide: true });
  p.add('pearl', box(0.12, 0.05, L, 0.012).translate(EDGE - 0.05, DECK - 0.0, m), { slide: true });
  pulseLine(p, [[EDGE - 0.05, DECK - 0.2, z1 - 3.9], [EDGE - 0.05, DECK - 0.2, z0 + 0.15]], [-1, 0, 0], { channel: 'plum', glow: [0.2, 0.1] });
  for (let z = z0 + 0.1; z < end; z += 2.4) { const e = Math.min(end, z + 2.4); fringe(p, [EDGE - 0.03, DECK - 0.42, z], [EDGE - 0.03, DECK - 0.42, e], { max: 0.5, seed: z, cover: 0.6, far: true, density: 7 }); rime(p, [EDGE - 0.08, DECK + 0.02, z], [EDGE - 0.08, DECK + 0.02, e], { r: 0.032, seed: z * 2, cover: 0.7, step: 0.1, needles: 8 }); }
  // Joists under the grating, pale, so that looking up from the stores isn't looking into a hole.
  for (let z = z0 + 0.75; z < z1; z += 1.5) p.add('pearlCool', box(3.9, 0.16, 0.07, 0.008).translate(EDGE + 2, DECK - 0.13, z), { slide: true, shade: 0.9 });
  for (const x of [1.35, 2.7]) p.add('pearlCool', box(0.1, 0.2, L, 0.01).translate(EDGE + x, DECK - 0.3, m), { slide: true, shade: 0.85 });
  // Lamps over the stores: a long hooded tube in each second bay.
  for (const z of [-71.5, -77.3, -83.2, -89.2]) { p.add('pearl', box(0.22, 0.09, 1.7, 0.02).translate(EDGE + 2.02, DECK - 0.46, z), {}); p.lens(box(0.12, 0.03, 1.5, 0.004).translate(EDGE + 2.02, DECK - 0.515, z), 0xcfe2ff, 2.4); }
  for (const [from, to] of RAILS) guard(p, [EDGE, DECK, from], [EDGE, DECK, to], from);
  for (const z of POSTS) {
    p.add('pearl', box(0.38, 4.6, 0.38, 0.05).translate(43.1, 2.3, z), { slide: true });
    p.add('plum', box(0.5, 0.36, 0.5, 0.02).translate(43.1, 0.18, z), {}); p.add('pearlWarm', box(0.46, 0.2, 0.46, 0.02).translate(43.1, 1.9, z), {});
    p.add('pearlCool', plate([[0, 0], [0.95, 0.8], [0.95, 0.95], [0, 0.95]], 0.1, { back: true, c: 0.01 }).translate(43.28, 3.62, z + 0.05), {});
    rime(p, [42.92, 2.01, z - 0.22], [42.92, 2.01, z + 0.22], { r: 0.03, seed: z, cover: 1 });
  }
  p.place(b, [0, 0, 0]);
}

function ramp(b: LevelBuilder) {
  const { width, z, foot, top, rise } = RAMP, L = Math.hypot(top - foot, rise), p = new Part(), q = new Part();
  const m = new THREE.Matrix4().makeRotationZ(slope).setPosition(foot, 0, z);
  b.geo('grate', new THREE.BoxGeometry(L, 0.04, width - 0.1).translate(L / 2, -0.02, 0).applyMatrix4(m));
  for (const s of [-1, 1]) {
    // Deep pearl stringers; the one the ice sees carries a thin plum line to steer by.
    q.add('pearl', box(L, 0.4, 0.07, 0.012).translate(L / 2, -0.17, s * (width / 2 + 0.03)), { slide: true });
    q.add('pearl', box(L, 0.05, 0.15, 0.01).translate(L / 2, -0.36, s * (width / 2 - 0.02)), { slide: true });
    if (s < 0) for (let x = 0.5; x < L; x += 2.4) { const e = Math.min(L, x + 2.4); if (x > 5) fringe(q, [x, -0.38, -width / 2 - 0.03], [e, -0.38, -width / 2 - 0.03], { max: 0.45, seed: x, cover: 0.55, far: true, density: 6 }); rime(q, [x, 0.035, -width / 2 - 0.04], [e, 0.035, -width / 2 - 0.04], { r: 0.028, seed: x * 3, cover: 0.75, step: 0.09, needles: 8 }); }
  }
  for (let x = 1; x < L; x += 1.45) q.add('pearlCool', box(0.08, 0.16, width - 0.05, 0.008).translate(x, -0.13, 0), { shade: 0.9 });
  // Tape at the head and the foot.
  for (const x of [0.16, L - 0.16]) for (let k = 0; k < 3; k++) q.decal({ kind: 'hazard', w: 1, h: 0.12 }, x, 0.004, k - 1, Math.PI / 2, -Math.PI / 2);
  p.mergeAt(q, m);
  for (const s of [-1, 1]) guard(p, [foot + 0.1, rampY(foot + 0.1), z + s * (width / 2 + 0.05)], [top - 0.06, rampY(top - 0.06), z + s * (width / 2 + 0.05)], s * 7);
  // Its low end is boxed in: framed plum panels under the stringer.
  const face = z - width / 2 - 0.01, fill = foot + 2.5 / Math.tan(slope);
  for (let x = foot + 1.3; x < fill; x += 1.55) {
    const e = Math.min(fill, x + 1.5), y0 = rampY(x) - 0.42, y1 = rampY(e) - 0.42; if (y1 < 0.1) continue;
    p.add('plum', plate([[-e, 0.02], [-x, 0.02], [-x, Math.max(0.03, y0)], [-e, y1]], 0.04, { c: 0.012 }).rotateY(Math.PI).translate(0, 0, face), {});
  }
  p.add('pearlCool', box(fill - foot - 0.6, 0.1, 0.08, 0.012).translate((foot + fill) / 2 + 0.3, 0.05, face - 0.01), { frost: 0.2 });
  // Two bollards mark the foot of the way up.
  for (const s of [-1, 1]) {
    const zz = z + s * (width / 2 + 0.06), k = new Part();
    k.add('pearl', box(0.24, 0.62, 0.19, 0.04).translate(0, 0.31, 0), {}); k.add('plum', box(0.3, 0.1, 0.25, 0.015).translate(0, 0.05, 0), {});
    k.lens(box(0.02, 0.2, 0.09, 0.004).translate(-0.122, 0.44, 0), 0xffb673, 4.5); k.wash(0xffb673, 0.22, 0.7, 0.7, -0.4, 0.09, 0, 0, -Math.PI / 2);
    p.merge(k, foot - 0.13, 0, zz);
  }
  const foots = Array.from({ length: 22 }, (_, i): V3 => [foot + 1.2 + i * 0.32, 0, face - 0.02]); drift(p, foots, () => [0, 0, -1], { reach: 0.45, height: 0.06, seed: 21 });
  // Where the fill stops, the ramp hangs: a bracket off the pylon and a rod to the steel above.
  const x = 37.4, deck = rampY(x) - 0.4, outer = z - width / 2 - 0.14;
  p.add('pearlCool', box(0.26, 0.2, -68.35 - outer, 0.02).translate(x, deck - 0.1, (outer - 68.35) / 2), {});
  p.add('steelDark', tube([[x, deck, outer + 0.03], [x, 9.4, outer + 0.03]], 0.026, 8, { swap: true }), {}); p.add('pearlCool', tube([[x, deck - 1.3, -68.36], [x, deck - 0.2, z]], 0.06, 10, { swap: true }), {});
  p.place(b, [0, 0, 0]);
}

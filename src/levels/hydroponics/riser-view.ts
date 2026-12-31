// What stands over the last climb: the foot of the Foundry's quench channel, seen up through the throat of the main. The
// same pieces, from the same functions, in the same places round the ladder, so the Foundry opens on the view this level
// leaves you with: a dark hall, cold work light on the steel, the orange crane rail and the grate thrown open.
import * as THREE from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { channel, datum, feet, MOUTH, plan } from '../foundry-refit/layout';
import { centre, crown, width } from '../foundry-refit/quench-vault';
import { slabGeometry } from '../shared/blockout';
import { boreRim, feedGrate, GRATE, throatIce } from '../shared/main-bore';
import { Part } from '../kit/round';
import { box, Faces } from '../kit/shape';

/** As much of the channel as the throat shows. */
const SEEN = channel.filter((r) => r.left[1] < -58);
/** Its orange and its tiles, in paints this level has already fetched: the Foundry's own would add 1.4 MB for a glimpse. */
const ORANGE = 'craneOrange', TILE = 'cream';
/** Degrees the Foundry's ladder stands at, round its mouth. */
const LADDER_THERE = 90;

/** `axis` is the main's, `y` the channel floor's height here, and `ladder` where this climb's ladder stands. */
export function channelOverhead(b: LevelBuilder, axis: V3, y: number, ladder: number) {
  const yaw = (LADDER_THERE - ladder) * Math.PI / 180;
  const to = new THREE.Matrix4().makeRotationY(yaw).setPosition(axis[0], y, axis[2]).multiply(new THREE.Matrix4().makeTranslation(-MOUTH.x, -MOUTH.y, -MOUTH.z));
  const at = (x: number, h: number, z: number): V3 => new THREE.Vector3(x, h, z).applyMatrix4(to).toArray();
  const hall = new Part(), rail = new Part();
  crown(hall, rail, SEEN, ORANGE);
  const face = (paint: 'hullBlack' | typeof TILE, shade: number, a: V3, c: V3, d: V3, e: V3) => {
    const f = new Faces(), run = Math.hypot(c[0] - a[0], c[2] - a[2]), up = Math.hypot(e[0] - a[0], e[1] - a[1], e[2] - a[2]);
    f.flat(a, e, d, c, [[0, 0], [0, up * 2], [run * 2, up * 2], [run * 2, 0]]);
    hall.add(paint, f.build(), { shade, shadow: false });
  };
  for (let i = 1; i < SEEN.length; i++) {
    const a = SEEN[i - 1]!, r = SEEN[i]!, lift = (v: typeof a, h: number) => datum(v) + h;
    face('hullBlack', 0.27, feet(a.right, lift(a, 8)), feet(a.left, lift(a, 8)), feet(r.left, lift(r, 8)), feet(r.right, lift(r, 8)));
    for (const [u, v, side] of [[a, r, 'left'], [r, a, 'right']] as const) {
      face(TILE, 0.4, feet(u[side], u.y), feet(v[side], v.y), feet(v[side], lift(v, 5.16)), feet(u[side], lift(u, 5.16)));
      face('hullBlack', 0.4, feet(u[side], lift(u, 5.16)), feet(v[side], lift(v, 5.16)), feet(v[side], lift(v, 8)), feet(u[side], lift(u, 8)));
    }
  }
  const [first, last] = [SEEN[0]!, SEEN.at(-1)!];
  for (const [r, s] of [[first, -1], [last, 1]] as const) hall.add('hullBlack', box(width(r) + 0.6, 13, 0.14).translate(centre(r), r.y + 5.6, r.left[1] + s * 0.09), { shade: 0.3 });
  // The work lights on the blind end, which are what lights the mouth.
  for (const s of [-1, 1]) {
    const x = 3 + s * 2.2;
    hall.add('steel', box(1.91, 0.28, 0.28).translate(x, 4.26, -73.77));
    hall.lens(box(1.67, 0.086, 0.05).translate(x, 4.22, -73.62), 0xe2efff, 2.1);
    b.lamp(at(x, 3.75, -72.18), 0xe4eeff, 26, 10);
  }
  b.lamp(at(8.4, 4.6, -68.5), 0xe1edff, 60, 13); // the first of the lamps down the channel
  hall.place(b, to, 0, { shadow: false }); rail.place(b, to, 0, { shadow: false });
  // The channel's floor round the mouth, and the grate standing open on its hinge.
  const deck = slabGeometry(plan(SEEN), MOUTH.y - 0.012, 0.3, [Array.from({ length: 48 }, (_, i): [number, number] => { const a = i / 48 * Math.PI * 2; return [MOUTH.x + Math.cos(a) * 1.7, MOUTH.z + Math.sin(a) * 1.7]; })]);
  b.geo('hullDark', deck.applyMatrix4(to), { castShadow: false });
  const mouth = new Part(), ice = new Part(), ring = new THREE.Matrix4().makeRotationY(yaw).setPosition(axis[0], y, axis[2]);
  boreRim(mouth, 0);
  mouth.mergeAt(feedGrate(ORANGE), new THREE.Matrix4().makeTranslation(-GRATE.r, GRATE.lift, 0).multiply(new THREE.Matrix4().makeRotationZ(GRATE.open)).multiply(new THREE.Matrix4().makeTranslation(GRATE.r, 0, 0)));
  throatIce(ice, 0);
  mouth.place(b, ring); ice.place(b, ring);
}

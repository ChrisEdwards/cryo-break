// What the freight shaft carries on the wall behind the counterweight, the side the ride looks at: height marks, the
// fitters' ladder, a cable tray, one shut landing door half-way up, and the springs the weight comes down on.
import type { V3 } from '../../game/level';
import { hash, Part } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { FREIGHT, lift } from './layout';

const { PI, sin, cos } = Math;
/** A piece standing on the wall's flat facet at x, facing the middle, `off` metres in from the lining's face. */
function onWall(p: Part, q: Part, x: number, y: number, off = 0) {
  for (let i = 0; i < lift.length; i++) {
    const [ax, az] = lift[i], [bx, bz] = lift[(i + 1) % lift.length];
    if (az > -75 || bz > -75 || (ax - x) * (bx - x) > 0) continue;
    const yaw = Math.atan2(bz - az, ax - bx) + (bx > ax ? PI : 0), z = az + ((bz - az) * (x - ax)) / (bx - ax), d = LINING + off;
    return void p.merge(q, x + sin(yaw) * d, y, z + cos(yaw) * d, yaw);
  }
  throw new Error('no wall there');
}
const LINING = 0.2;

export function freightWalls(p: Part) {
  // Height in metres, painted on the tile where the fitters could read it from the deck.
  for (let i = 1; i * 3 < FREIGHT.roof; i++) {
    const q = new Part(), y = i * 3;
    q.decal({ kind: 'stencil', text: String(y), size: 0.62, color: 0xe0d2ae, worn: 0.34 }, 0, 0, 0.02);
    onWall(p, q, -31.62, y, 0.05);
    // A tick on the guide's side, so that the weight can be read against it.
    const t = new Part();
    t.add('yellow', box(0.7, 0.07, 0.012, 0.003), { wear: 0.5, shade: 0.72 });
    onWall(p, t, -32.45, y - 0.47);
  }
  // Ladder on stand-offs, hooped above head height.
  const ladder = new Part();
  for (const s of [-1, 1]) ladder.add('railSteel', box(0.05, FREIGHT.roof - 1.4, 0.024, 0.006).translate(s * 0.23, FREIGHT.roof / 2 - 0.4, 0.24), { shade: 0.62, wear: 1.5 });
  for (let i = 0; 0.5 + i * 0.3 < FREIGHT.roof - 1.2; i++) ladder.add('railSteel', rod(0.0135, 0.45, 8).rotateZ(PI / 2).translate(0.225, 0.5 + i * 0.3, 0.24), { shade: 0.7, wear: 1.7 });
  for (let i = 0; 1 + i * 2.9 < FREIGHT.roof - 1; i++) for (const s of [-1, 1]) ladder.add('steelDark', box(0.045, 0.07, 0.24, 0.006).translate(s * 0.23, 1 + i * 2.9, 0.12));
  const hoop = (y: number): V3[] => Array.from({ length: 13 }, (_, i) => { const a = (-0.12 + (i / 12) * 1.24) * PI; return [0.37 * cos(a), y, 0.33 + 0.36 * sin(a)]; });
  for (let y = 2.7; y < FREIGHT.roof - 1.4; y += 0.95) ladder.add('foundryOrange', tube(hoop(y), 0.017, 6), { wear: 0.7, shade: 0.75 });
  for (const a of [0.1, 0.5, 0.9]) ladder.add('foundryOrange', box(0.03, FREIGHT.roof - 4.1, 0.008, 0.002).rotateY(PI / 2 - a * PI).translate(0.37 * cos(a * PI), FREIGHT.roof / 2 + 0.65, 0.33 + 0.36 * sin(a * PI)), { wear: 0.7, shade: 0.75 });
  onWall(p, ladder, -30.18, 0);
  // Cable tray with its cables, breaking out to a limit switch by the west guide.
  const tray = new Part();
  for (const s of [-1, 1]) tray.add('galvDark', box(0.018, FREIGHT.roof - 1, 0.075, 0.003).translate(s * 0.21, FREIGHT.roof / 2 - 0.4, 0.09));
  for (let i = 0; 0.5 + i * 0.6 < FREIGHT.roof - 1; i++) tray.add('galvDark', box(0.42, 0.03, 0.012, 0.002).translate(0, 0.5 + i * 0.6, 0.062));
  for (let i = 0; i < 6; i++) {
    const x = -0.155 + i * 0.058;
    tray.add(i === 4 ? 'red' : 'rubber', tube(Array.from({ length: FREIGHT.roof }, (_, k): V3 => [x + 0.013 * sin(k * 1.7 + i * 2), 0.2 + k * 0.98, 0.088 + 0.008 * hash(i, k)]), 0.017 + 0.007 * hash(i, 9), 7), { shade: i === 4 ? 0.55 : 0.8 + 0.5 * hash(i, 3) });
  }
  for (const y of [5.4, 11.6, 17.7]) {
    tray.add('coldSageDeep', box(0.4, 0.54, 0.17, 0.014).translate(0.56, y, 0.09), { wear: 1.5 });
    tray.add('dispatchSteel', box(0.33, 0.46, 0.014, 0.006).translate(0.56, y, 0.182), { wear: 1.6 });
    tray.add('castSteel', box(0.018, 0.09, 0.02, 0.005).translate(0.68, y, 0.198));
    tray.add('rubber', tube([[0.135, y + 0.62, 0.09], [0.24, y + 0.5, 0.1], [0.44, y + 0.44, 0.1], [0.47, y + 0.26, 0.09]], 0.016, 8));
    tray.add('steelDark', tube([[0.76, y - 0.12, 0.1], [0.98, y - 0.12, 0.1], [1.05, y - 0.05, 0.3], [1.05, y + 0.06, 0.9]], 0.017, 8));
  }
  onWall(p, tray, -34.55, 0);
  // A landing nobody opens: its door chained across, a sill of grating, a dead lamp over it.
  const door = new Part();
  door.add('hullBlack', box(2.26, 2.72, 0.14, 0.02).translate(0, 1.36, 0.02));
  for (const s of [-1, 1]) {
    door.add('coldSage', box(0.96, 2.36, 0.07, 0.012).translate(s * 0.49, 1.24, 0.09), { wear: 1.6, shade: 0.72, slide: true });
    for (const y of [0.45, 1.24, 2.03]) door.add('coldSageDeep', box(0.88, 0.07, 0.045, 0.012).translate(s * 0.49, y, 0.13), { wear: 1.7 });
    door.lens(box(0.34, 0.26, 0.01, 0.004).translate(s * 0.49, 1.66, 0.128), 0x3a4a55, 0.1);
    door.add('foundryOrange', box(0.13, 2.82, 0.23, 0.018).translate(s * 1.1, 1.41, 0.07), { wear: 0.9 });
    door.add('steelDark', tube([[s * 1.1, 0.02, 0.78], [s * 1.1, 1.04, 0.78], [s * 1.1, 1.04, 0.16]], 0.022, 8), { wear: 1.4 });
  }
  door.add('foundryOrange', box(2.36, 0.15, 0.25, 0.018).translate(0, 2.79, 0.07), { wear: 0.9 });
  door.add('dispatchSteel', box(2.36, 0.05, 0.84, 0.006).translate(0, -0.02, 0.44), { wear: 1.7 });
  for (let i = 0; i < 15; i++) door.add('steelDark', box(2.26, 0.012, 0.012, 0).translate(0, 0.011, 0.1 + i * 0.05));
  for (const s of [-1, 1]) door.add('steelDark', tube([[s * 0.98, -0.04, 0.78], [s * 0.98, -0.72, 0.03]], 0.03, 8));
  const sag = (y: number, drop: number): V3[] => Array.from({ length: 21 }, (_, i) => { const t = i / 20; return [-1.1 + 2.2 * t, y - drop * 4 * t * (1 - t), 0.79]; });
  for (const [y, d] of [[0.98, 0.13], [0.56, 0.1]]) door.add('railSteel', tube(sag(y, d), 0.013, 6), { shade: 0.6 });
  door.add('steelDark', box(0.62, 0.13, 0.17, 0.02).translate(0, 3.0, 0.12));
  door.add('cream', box(0.54, 0.07, 0.03, 0.008).translate(0, 2.97, 0.2), { shade: 0.45 });
  onWall(p, door, -27.3, 9.02);
  // Buffers: the weight's last half metre.
  for (const x of [-33.4, -29.6]) {
    p.add('castDark', box(1.02, 0.16, 1.02, 0.03).translate(x, 0.08, -78), { wear: 1.4 });
    for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.add('steel', rod(0.034, 0.05, 6).translate(x + a * 0.42, 0.16, -78 + c * 0.42));
    p.add('railSteel', tube(Array.from({ length: 97 }, (_, i): V3 => [x + 0.27 * cos((i * PI) / 8), 0.19 + (i / 96) * 0.36, -78 + 0.27 * sin((i * PI) / 8)]), 0.036, 8), { shade: 0.7, wear: 1.3 });
    p.add('castGrey', turn([[0, 0], [0.37, 0], [0.38, 0.02], [0.36, 0.06], [0.1, 0.075], [0, 0.075]], 28).translate(x, 0.55, -78), { wear: 1.6 });
  }
}

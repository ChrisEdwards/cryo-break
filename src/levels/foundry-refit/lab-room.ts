import { coat } from './heat-coat';
// What fills the rest of the Last Bay: the vacuum chamber the satellite was tested in, the case it came in, its gas, spares, steps, and the crew's own corner.
import { BoxGeometry, BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader, Quaternion, Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { hash, Part } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';

type P3 = [number, number, number];
type Paint = Parameters<Part['add']>[0];
const { PI } = Math;
const face = (r: number, d: number, seg = 14) => rod(r, d, seg).rotateX(PI / 2);

/** A thermal vacuum chamber, its door swung open. Origin on the floor under its mouth, +z to the room; 1.75 m deep behind. */
function chamber() {
  const p = new Part(), R = 1.22, Y = 1.5, L = 1.7;
  const barrel = (profile: [number, number][], seg = 48) => turn(profile, seg).rotateX(PI / 2).translate(0, Y, -L);
  p.add('whiteCool', barrel([[0, -0.02], [0.7, 0.03], [R - 0.05, 0.2], [R, 0.34], [R, L - 0.1]]), { shade: 0.95 });
  p.add('stainless', barrel([[R, L - 0.12], [R + 0.13, L - 0.12], [R + 0.13, L], [R - 0.06, L], [R - 0.06, L - 0.02]]), { wear: 1 });
  p.add('black', barrel([[R - 0.06, L], [R - 0.1, L - 0.05], [R - 0.12, 0.3], [0, 0.29]]));
  for (const z of [0.5, 0.95, 1.35]) p.add('aluminiumDark', barrel([[R, z - 0.03], [R + 0.055, z - 0.03], [R + 0.055, z + 0.03], [R, z + 0.03]]), { wear: 1 });
  for (let k = 0; k < 28; k++) { const a = (k * PI) / 14, x = Math.cos(a) * (R + 0.075), y = Y + Math.sin(a) * (R + 0.075); p.add('steelDark', face(0.024, 0.03, 6).translate(x, y, 0)); p.add('railSteel', face(0.011, 0.055, 8).translate(x, y, 0)); }
  // Inside: a cold shroud of black fins, heater lamps at the back, the table on its rails.
  for (let k = 0; k < 30; k++) { const a = (k * PI) / 15; p.add('charcoal', box(0.012, 0.09, L - 0.45, 0).translate(0, R - 0.17, 0).rotateZ(a).translate(0, Y, -L / 2 + 0.08), { shade: 0.6 }); }
  for (let k = 0; k < 9; k++) p.lens(face(0.055, 0.02, 14).translate(((k % 3) - 1) * 0.42, Y + 0.05 + (Math.floor(k / 3) - 1) * 0.42, -L + 0.32), k === 4 ? 0xffa45c : 0xff8a3c, 0.5);
  for (const e of [-1, 1]) p.add('railSteel', box(0.05, 0.05, L - 0.3, 0.004).translate(e * 0.4, Y - 0.74, -L / 2 + 0.12));
  p.add('perf', box(1.0, 0.025, 1.05).translate(0, Y - 0.69, -0.72), { shade: 0.7 }); p.add('gold', box(0.44, 0.3, 0.34, 0.02).translate(0.1, Y - 0.52, -0.75)); p.add('charcoal', rod(0.09, 0.18, 16).translate(0.1, Y - 0.37, -0.75));
  for (let k = 0; k < 4; k++) p.add((['rubber', 'tubeOrange', 'cream', 'pvcBlue'] as const)[k], tube([[0.02 + k * 0.05, Y - 0.5, -0.58], [-0.2 + k * 0.03, Y - 0.62, -0.42 + k * 0.02], [-0.6, Y - 0.62, -0.5 + k * 0.03], [-0.98, Y - 0.35, -0.6 + k * 0.03]], 0.007, 6));
  // Saddles, a frame, the pump below with its bellows.
  for (const z of [-0.4, -1.3]) { p.add('coldSageDeep', box(1.9, 0.16, 0.18, 0.01).translate(0, 0.3, z), { wear: 1 }); for (const e of [-1, 1]) { p.add('coldSageDeep', box(0.16, 0.66, 0.16, 0.01).rotateZ(e * 0.35).translate(e * 0.8, 0.55, z), { wear: 1 }); p.add('steelDark', box(0.26, 0.04, 0.28, 0.006).translate(e * 0.82, 0.02, z)); p.add('coldSageDeep', box(0.12, 0.24, 0.14, 0.008).translate(e * 0.82, 0.15, z)); } }
  p.add('castTeal', box(0.5, 0.3, 0.42, 0.03).translate(0.15, 0.2, -0.85)); p.add('castGrey', rod(0.15, 0.42, 20).rotateZ(PI / 2).translate(-0.08, 0.24, -0.85)); for (let k = 0; k < 7; k++) p.add('castGrey', turn([[0.15, 0], [0.18, 0.008], [0.15, 0.016], [0.15, 0]], 20).rotateZ(PI / 2).translate(-0.14 - k * 0.05, 0.24, -0.85));
  // Ports and gauges on the flanks, a control box by the mouth.
  for (const [z, a] of [[-0.68, 0.55], [-1.12, 0.2], [-0.68, 2.5]] as const) {
    const q = new Part();
    q.add('stainless', turn([[0, 0], [0.11, 0], [0.11, 0.1], [0.17, 0.1], [0.17, 0.14], [0.1, 0.14], [0.1, 0.125], [0, 0.125]], 22)); q.add('black', rod(0.09, 0.128, 18));
    for (let k = 0; k < 8; k++) q.add('steelDark', rod(0.013, 0.02, 6).translate(Math.cos((k * PI) / 4) * 0.14, 0.14, Math.sin((k * PI) / 4) * 0.14));
    p.merge(q, Math.cos(a) * (R - 0.02), Y + Math.sin(a) * (R - 0.02), z, 0, 0, a - PI / 2);
  }
  p.add('warmGrey', box(0.4, 0.62, 0.2, 0.01).translate(-1.62, 1.3, -0.22), { wear: 1 }); p.add('coldSageDeep', box(0.07, 1.0, 0.07, 0.006).translate(-1.62, 0.5, -0.24)); p.add('steelDark', box(0.3, 0.02, 0.3).translate(-1.62, 0.01, -0.24));
  for (const [k, unit] of (['bar', 'K'] as const).entries()) { p.add('charcoal', turn([[0.062, 0], [0.075, 0], [0.075, 0.018], [0.062, 0.02], [0.062, 0]], 22).rotateX(PI / 2).translate(-1.71 + k * 0.18, 1.46, -0.12)); p.decal({ kind: 'dial', unit, w: 0.12, max: k ? 300 : 1, at: k ? 0.9 : 0.95 }, -1.71 + k * 0.18, 1.46, -0.117); }
  for (let k = 0; k < 3; k++) p.add((['red', 'charcoal', 'vaultGreen'] as const)[k], face(0.022, 0.02, 14).translate(-1.72 + k * 0.1, 1.28, -0.12)); p.lens(face(0.012, 0.01, 10).translate(-1.72, 1.16, -0.12), 0xffa030, 1.2);
  p.add('rubber', tube([[-1.62, 1.0, -0.28], [-1.6, 0.55, -0.4], [-1.25, 0.4, -0.7], [-0.35, 0.3, -0.8]], 0.022, 8));
  for (const [x, r, c] of [[-0.45, 0.06, 'stainless'], [-0.25, 0.035, 'copper'], [0.5, 0.075, 'jacket']] as const) p.add(c, tube([[x, Y + R * 0.9, -1.1], [x, Y + R + 0.35, -1.1], [x, Y + R + 0.5, -1.3], [x, Y + R + 0.5, -2.1]], r, 12));
  p.decal({ kind: 'plate', title: 'THERMAL VACUUM', lines: ['CHAMBER 2', '-180 C TO +120 C'], w: 0.5, h: 0.2 }, 0, Y + R + 0.3, 0.02);
  p.add('steelDark', box(0.56, 0.26, 0.02, 0.004).translate(0, Y + R + 0.3, 0.006));
  // The door on its hinge: dished lid, seal, dogs and a wheel. It stands out into the room.
  const d = new Part(), disc = (pr: [number, number][]) => turn(pr, 44).rotateX(PI / 2);
  d.add('whiteCool', disc([[R + 0.11, 0], [R + 0.11, 0.06], [R - 0.05, 0.08], [0.75, 0.25], [0, 0.33]]), { shade: 0.95 }); d.add('stainless', disc([[0, 0], [R - 0.1, 0], [R - 0.1, -0.012], [R + 0.11, -0.012], [R + 0.13, 0.0], [R + 0.13, 0.06], [R + 0.1, 0.065]]), { wear: 1 });
  d.add('charcoal', disc([[0, -0.05], [R - 0.2, -0.05], [R - 0.17, 0]]), { shade: 0.7 }); d.add('rubber', disc([[R - 0.03, -0.012], [R - 0.01, -0.026], [R + 0.03, -0.026], [R + 0.05, -0.012]]));
  for (let k = 0; k < 8; k++) { const a = (k * PI) / 4 + 0.39; d.add('castGrey', box(0.09, 0.26, 0.07, 0.012).translate(0, R + 0.04, 0.07).rotateZ(a)); d.add('stainless', face(0.022, 0.06, 10).translate(Math.cos(a) * (R - 0.02), Math.sin(a) * (R - 0.02), 0.1)); }
  d.add('stainless', turn([[0.2, 0.42], [0.222, 0.42], [0.222, 0.445], [0.2, 0.445], [0.2, 0.42]], 28).rotateX(PI / 2)); for (let k = 0; k < 3; k++) d.add('stainless', box(0.4, 0.018, 0.012, 0.002).rotateZ((k * PI) / 3).translate(0, 0, 0.432)); d.add('castGrey', face(0.05, 0.16, 16).translate(0, 0, 0.3));
  p.merge(d, R + 0.24, Y, 1.24, 1.42);
  for (const y of [Y - 0.45, Y + 0.45]) { p.add('castGrey', rod(0.07, 0.2, 16).translate(R + 0.24, y - 0.1, 0.02)); p.add('coldSageDeep', box(0.12, 0.13, 0.34, 0.01).translate(R + 0.3, y, 0.2), { wear: 1 }); p.add('castGrey', box(0.26, 0.14, 0.12, 0.01).translate(R + 0.1, y, -0.06)); }
  p.lamp(0.2, Y + 0.45, -0.25, 0xffb67c, 3, 3);
  return p;
}

/** The orange container it travelled in, 2.1 m, lid clamps, forklift pockets, foam showing where the lid is ajar. */
function container() {
  const p = new Part(), w = 2.1, h = 1.12, d = 1.0;
  p.add('foundryOrange', box(w, h - 0.18, d, 0.02).translate(0, 0.16 + (h - 0.18) / 2, 0), { wear: 1 });
  for (const x of [-0.7, 0, 0.7]) p.add('hullBlack', box(0.24, 0.16, d + 0.02, 0.01).translate(x, 0.08, 0), { wear: 1 });
  for (let k = 0; k < 9; k++) p.add('foundryOrange', box(0.07, h - 0.28, 0.03, 0.008).translate(-0.88 + k * 0.22, 0.16 + (h - 0.18) / 2, d / 2 + 0.012), { shade: 0.88, wear: 1 });
  p.add('padDark', box(w - 0.1, 0.05, d - 0.1, 0.01).translate(0, h, 0)); p.add('foundryOrange', box(w + 0.03, 0.14, d + 0.03, 0.02).rotateX(-0.06).translate(0.0, h + 0.13, -0.01), { wear: 1, shade: 0.95 });
  for (const x of [-0.95, 0.95]) for (const y of [0.18, h - 0.04]) p.add('steel', box(0.2, 0.08, d + 0.05, 0.01).translate(x, y, 0), { wear: 1 });
  for (const x of [-0.55, 0.55]) { p.add('steel', box(0.09, 0.16, 0.03, 0.006).translate(x, h - 0.1, d / 2 + 0.03), { wear: 1 }); p.add('railSteel', tube([[x - 0.03, h - 0.06, d / 2 + 0.05], [x - 0.03, h + 0.03, d / 2 + 0.07], [x + 0.03, h + 0.03, d / 2 + 0.07], [x + 0.03, h - 0.06, d / 2 + 0.05]], 0.007, 6)); }
  p.add('rubber', tube([[-0.13, 0.72, d / 2 + 0.03], [-0.11, 0.68, d / 2 + 0.08], [0.11, 0.68, d / 2 + 0.08], [0.13, 0.72, d / 2 + 0.03]], 0.013, 8));
  p.decal({ kind: 'warning', title: 'FRAGILE', text: 'THIS SIDE UP', w: 0.34, h: 0.17 }, 0.22, 0.42, d / 2 + 0.03); p.decal({ kind: 'stencil', text: 'WEATHER', size: 0.15, color: 0x1c1f22, worn: 0.4 }, -0.5, 0.42, d / 2 + 0.03);
  // Folded cloth and a foam block on the lid.
  p.add('linen', box(0.5, 0.07, 0.4, 0.02).rotateY(0.2).translate(-0.5, h + 0.24, 0), { shade: 0.8 }); p.add('linen', box(0.46, 0.05, 0.36, 0.02).rotateY(0.3).translate(-0.48, h + 0.3, 0.01), { shade: 0.72 }); p.add('padDark', box(0.36, 0.22, 0.3, 0.012).rotateY(-0.3).translate(0.5, h + 0.31, -0.05));
  return p;
}

/** Four bottles chained in a rack, a regulator on each and hoses to a panel. */
function bottles() {
  const p = new Part();
  (['pvcGrey', 'olive', 'red', 'pvcGrey'] as Paint[]).forEach((c, k) => {
    const x = -0.45 + k * 0.3;
    p.add(c, turn([[0, 0.1], [0.115, 0.1], [0.122, 0.12], [0.122, 1.32], [0.1, 1.42], [0.05, 1.49], [0.038, 1.54], [0, 1.54]], 24).translate(x, 0, 0), { shade: 0.85, wear: 1 }); p.add('cream', turn([[0.1235, 1.02], [0.1235, 1.17]], 24).translate(x, 0, 0));
    p.add('brass', rod(0.024, 0.1, 12).translate(x, 1.53, 0)); p.add('brass', face(0.028, 0.12, 12).translate(x, 1.6, 0)); p.add(k % 2 ? 'red' : 'charcoal', turn([[0.03, 0], [0.042, 0.008], [0.03, 0.016], [0.03, 0]], 16).translate(x, 1.65, 0));
    for (const e of [-1, 1]) { p.add('brass', face(0.034, 0.022, 16).translate(x + e * 0.042, 1.66 - 0.05, 0.1)); p.add('cream', face(0.028, 0.003, 16).translate(x + e * 0.042, 1.61, 0.122)); }
    p.add((['rubber', 'tubeOrange', 'red', 'pvcBlue'] as const)[k], tube([[x, 1.57, 0.1], [x + 0.02, 1.4, 0.24], [x + 0.05, 1.55, 0.12], [0.1 + k * 0.06, 1.95, -0.12], [0.1 + k * 0.06, 2.2, -0.2]], 0.011, 7));
  });
  for (const y of [0.55, 1.12]) { p.add('coldSageDeep', box(1.32, 0.07, 0.04, 0.005).translate(0, y, -0.15), { wear: 1 }); for (const e of [-1, 1]) p.add('coldSageDeep', box(0.04, 0.07, 0.2, 0.005).translate(e * 0.64, y, -0.05)); p.add('railSteel', tube(Array.from({ length: 13 }, (_, k): P3 => [-0.64 + k * 0.1067, y - 0.02 * Math.sin((k * PI) / 12), 0.13 + (k === 0 || k === 12 ? -0.09 : 0)]), 0.008, 5)); }
  p.add('coldSageDeep', box(1.34, 0.09, 0.42, 0.008).translate(0, 0.055, 0), { wear: 1 }); for (const e of [-1, 1]) p.add('coldSageDeep', box(0.05, 1.3, 0.05, 0.005).translate(e * 0.64, 0.7, -0.15), { wear: 1 });
  p.add('warmGrey', box(0.62, 0.46, 0.1, 0.008).translate(0.2, 2.35, -0.22), { wear: 1 }); for (let k = 0; k < 4; k++) { p.add('charcoal', turn([[0.044, 0], [0.054, 0], [0.054, 0.014], [0.044, 0.016], [0.044, 0]], 18).rotateX(PI / 2).translate(0.0 + k * 0.135, 2.43, -0.17)); p.add('cream', face(0.044, 0.004, 18).translate(0.0 + k * 0.135, 2.43, -0.17)); p.add('red', face(0.022, 0.03, 12).translate(0.0 + k * 0.135, 2.26, -0.17)); }
  return p;
}

/** Spares on steel shelving: tanks, foil rolls, crates, a folded dish. */
function shelving(n: number) {
  const p = new Part(), w = 2.0;
  for (const x of [-w / 2, w / 2]) { for (const z of [-0.25, 0.25]) p.add('coldSageDeep', box(0.045, 2.3, 0.045, 0.004).translate(x, 1.15, z), { wear: 1 }); p.add('coldSageDeep', box(0.02, 0.03, 0.9).rotateX(0.95).translate(x, 1.1, 0)); }
  for (const y of [0.16, 0.86, 1.56, 2.24]) { p.add('galv', box(w, 0.03, 0.56, 0.003).translate(0, y, 0), { shade: 0.75 }); p.add('foundryOrange', box(w, 0.06, 0.02, 0.003).translate(0, y - 0.01, 0.285), { shade: 0.8, wear: 1 }); p.add('cream', box(0.12, 0.03, 0.002, 0).translate(-0.5 + hash(y, n), y - 0.01, 0.297)); }
  for (let k = 0; k < 3; k++) { p.add('stainless', turn([[0, 0], [0.14, 0.06], [0.2, 0.2], [0.14, 0.34], [0, 0.4]], 26).translate(-0.7 + k * 0.45, 0.94, 0)); p.add('charcoal', turn([[0.13, 0], [0.17, 0], [0.17, 0.05], [0.13, 0.05], [0.13, 0]], 20).translate(-0.7 + k * 0.45, 0.875, 0)); p.add('brass', rod(0.02, 0.07, 10).translate(-0.7 + k * 0.45, 1.33, 0)); }
  p.add('coldSage', box(0.42, 0.36, 0.42, 0.01).translate(0.72, 1.06, 0), { wear: 1 });
  for (let k = 0; k < 5; k++) p.add((['gold', 'quilt', 'gold', 'linen', 'gold'] as const)[k], rod(0.075, 0.5, 18).translate(0, -0.25, 0).rotateX(PI / 2).translate(-0.8 + k * 0.165, 1.65, 0));
  p.add('leather', box(0.4, 0.3, 0.42, 0.005).rotateY(0.1).translate(0.3, 1.725, 0), { shade: 1.2 }); p.add('leather', box(0.34, 0.24, 0.36, 0.005).rotateY(-0.15).translate(0.74, 1.7, 0.02), { shade: 1.05 });
  for (const [x, c, h] of [[-0.68, 'olive', 0.42], [-0.15, 'charcoal', 0.36], [0.32, 'foundryOrange', 0.4], [0.76, 'charcoal', 0.3]] as const) { p.add(c, box(0.44, h, 0.46, 0.014).translate(x, 0.18 + h / 2, 0), { wear: 1 }); for (const e of [-1, 1]) p.add('railSteel', box(0.04, 0.07, 0.014, 0.003).translate(x + e * 0.13, 0.18 + h * 0.72, 0.236)); p.add('rubber', box(0.13, 0.022, 0.03, 0.006).translate(x, 0.18 + h * 0.5, 0.245)); }
  p.add('aluminiumDark', turn([[0, 0], [0.25, 0.04], [0.44, 0.15], [0.45, 0.155], [0.25, 0.055], [0, 0.015]], 36).rotateX(1.15).translate(-0.45, 2.5, -0.02)); p.add('padDark', box(0.6, 0.16, 0.4, 0.02).translate(0.5, 2.34, 0));
  return p;
}

/** Rolling steps with a platform at 1 m. */
function steps() {
  const p = new Part(), n = 4;
  for (const e of [-1, 1]) {
    p.add('yellow', tube([[e * 0.34, 0.1, 0.72], [e * 0.34, 1.0, -0.08], [e * 0.34, 1.0, -0.62]], 0.02, 9), { wear: 1 }); p.add('yellow', tube([[e * 0.34, 0.1, -0.62], [e * 0.34, 1.95, -0.62]], 0.02, 9), { wear: 1 }); p.add('yellow', tube([[e * 0.34, 0.9, 0.62], [e * 0.34, 1.95, -0.12], [e * 0.34, 1.95, -0.62]], 0.018, 9), { wear: 1 });
    p.add('yellow', tube([[e * 0.34, 0.1, 0.72], [e * 0.34, 0.1, -0.62]], 0.02, 9), { wear: 1 }); p.add('yellow', tube([[e * 0.34, 0.12, 0.6], [e * 0.34, 0.9, 0.62]], 0.018, 9), { wear: 1 }); p.add('yellow', tube([[e * 0.34, 1.0, -0.1], [e * 0.34, 1.95, -0.12]], 0.018, 9), { wear: 1 });
    for (const z of [0.6, -0.56]) p.add('rubber', rod(0.06, 0.04, 16).translate(0, -0.02, 0).rotateZ(PI / 2).translate(e * 0.34, 0.06, z));
  }
  for (let k = 0; k < n; k++) p.add('perf', box(0.66, 0.03, 0.2).translate(0, 0.28 + k * 0.24, 0.55 - k * 0.21), { shade: 0.8 });
  p.add('perf', box(0.66, 0.03, 0.52).translate(0, 1.01, -0.36), { shade: 0.8 }); p.add('yellow', tube([[-0.34, 1.95, -0.62], [0.34, 1.95, -0.62]], 0.018, 9)); p.add('yellow', tube([[-0.34, 1.5, -0.62], [0.34, 1.5, -0.62]], 0.016, 9));
  p.add('charcoal', box(0.36, 0.17, 0.2, 0.01).translate(0.05, 1.11, -0.42)); p.add('red', tube([[-0.06, 1.2, -0.42], [-0.05, 1.27, -0.42], [0.15, 1.27, -0.42], [0.16, 1.2, -0.42]], 0.009, 7));
  return p;
}

// Pixel rectangles in bay-papers.webp. The warning's torn margin is alpha.
// The last cell carries only the red ink on the orbit plot's cream stock.
const sheets = {
  home: [16, 16, 720, 960],
  solder: [1024, 16, 960, 640],
  order: [1024, 720, 960, 1190],
  plot: [16, 1024, 960, 920],
} as const;

function stock() {
  const m = new MeshStandardMaterial({ roughness: 1, vertexColors: true, alphaTest: 0.48 });
  if (typeof document !== 'undefined') {
    const scan = new TextureLoader().load(`${import.meta.env.BASE_URL}textures/bay-papers.webp`);
    scan.colorSpace = SRGBColorSpace;
    scan.anisotropy = 8;
    m.map = scan;
    m.userData.owns = [scan];
  }
  return m;
}

/** Origin on the backing. A fold across the grain, slack under the fastener
 * and a turned corner. Carry the printed UVs right around the cut edge. */
export function paper(id: keyof typeof sheets, w: number) {
  const p = new Part(), [left, top, width, height] = sheets[id], h = w * height / width;
  const hand = id === 'home' || id === 'order' ? -1 : 1;
  const page = new BoxGeometry(w, h, 0.0012, 12, 24, 1);
  const { position, uv } = page.attributes;
  // Unbleached bench stock under the task lamps. Shade the valley of
  // each crease and the exposed cut edges independently of the print.
  const albedo = { home: 1, plot: 1, solder: 0.64, order: 0.55 }[id];
  const tint = new BufferAttribute(new Float32Array(position.count * 3), 3);
  const fold = id === 'home' ? 8 : id === 'solder' ? 10 : 12;
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) / w + 0.5, v = 0.5 - position.getY(i) / h;
    uv.setXY(i, (left + 1 + u * (width - 2)) / 2048, 1 - (top + 1 + v * (height - 2)) / 2048);
    const tip = Math.max(0, 1 - (1 - v + (hand > 0 ? 1 - u : u)) * 4.3);
    position.setY(i, position.getY(i) + w * 0.032 * tip * tip);
    position.setX(i, position.getX(i) - hand * w * 0.018 * tip * tip);
    const crease = Math.max(0, 1 - Math.abs(v * 24 - fold));
    const paperTone = albedo * (1 - 0.12 * crease - 0.17 * tip) * (page.attributes.normal.getZ(i) > 0 ? 1 : 0.6);
    tint.setXYZ(i, paperTone, paperTone, paperTone);
    const ripple = Math.sin(13 * u + 3 * v) * Math.sin(PI * v);
    position.setZ(i, position.getZ(i) + 0.003 + 0.0014 * ripple + 0.002 * crease + w * 0.072 * tip * tip);
  }
  page.setAttribute('color', tint);
  page.computeVertexNormals();
  p.then((b, m) => {
    // Both factories share one atlas, whichever the level builds first.
    let material: MeshStandardMaterial;
    const pageMaterial = () => (material ??= stock());
    const face = b.derive('bay-paper', 'steel', pageMaterial);
    // This decal sits on the support. Resolving it as a second solid
    // advances it through the sheet and draws diamonds along the fold.
    const shade = b.derive('decal-paper-shadow', 'steel', () => new MeshBasicMaterial({
      name: 'decal-paper-shadow', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      map: pageMaterial().map, color: 0x17100c, transparent: true, depthWrite: false, opacity: 0.54, alphaTest: 0.25,
    }));
    const shadow = new PlaneGeometry(w, h);
    const uv = shadow.attributes.uv;
    for (let i = 0; i < 4; i++) {
      uv.setXY(i, (left + width * uv.getX(i)) / 2048, 1 - (top + height * (1 - uv.getY(i))) / 2048);
    }
    const opts = { nativeUV: true, castShadow: false };
    b.geo(shade, shadow.translate(-hand * 0.005, -0.008, 0).applyMatrix4(m), opts);
    b.geo(face, page.applyMatrix4(m), opts);
  });
  if (id === 'home' || id === 'plot') {
    for (const s of [-1, 1]) {
      const strip = box(s < 0 ? 0.074 : 0.061, 0.017, 0.001, 0)
        .rotateX(-0.05).rotateZ(s * (s < 0 ? 0.92 : 1.13));
      p.add('cream', strip.translate(s * (w / 2 - 0.017), h / 2 - 0.002, 0.005), { shade: s < 0 ? 0.92 : 0.85 });
    }
  } else {
    // Spring clip on a fibreboard hung off the lip of the shelf.
    p.add('leatherDark', box(w + 0.032, h + 0.048, 0.012, 0.005).translate(0, 0.008, -0.006));
    const y = h / 2 + 0.006;
    for (const x of [-0.084, 0.084]) {
      p.add('steelDark', tube([[x, y - 0.008, -0.009], [x, y + 0.04, -0.009],
        [x, y + 0.04, -0.066], [x, y - 0.003, -0.066]], 0.004, 8));
    }
    p.add('charcoal', box(0.128, 0.046, 0.018, 0.004).translate(0, y, 0.009));
    p.add('railSteel', rod(0.005, 0.146, 10).rotateZ(PI / 2).translate(0.073, y, 0.019));
    p.add('stainless', tube([[-0.054, y, 0.022], [-0.058, y + 0.032, 0.016], [0.058, y + 0.032, 0.016], [0.054, y, 0.022]], 0.003, 7));
    for (const s of [-1, 1]) p.add('brass', face(0.005, 0.005, 10).translate(s * 0.048, y, 0.022));
  }
  return p;
}

/** Five lockers, one left open on a hung coat, and a bench in front. */
function lockers() {
  const p = new Part();
  p.add('aluminiumDark',box(1.98,.055,.13).translate(0,2.108,.216));
  p.lens(box(1.85,.013,.055).translate(0,2.077,.247),0xffead1,1.2);
  p.lamp(.32,1.97,.77,0xffedd7,1.85,2.2);
  for (let k = 0; k < 5; k++) {
    const x = (k - 2) * 0.42, open = k === 3;
    p.add('castGreen', box(0.4, 1.9, 0.04, 0.004).translate(x, 1.1, -0.22)); for (const e of [-1, 1]) p.add('castGreen', box(0.012, 1.9, 0.44, 0).translate(x + e * 0.2, 1.1, 0)); for (const y of [0.15, 1.78, 2.05]) p.add('castGreen', box(0.4, 0.012, 0.44, 0).translate(x, y, 0));
    const door = new Part(); door.add(k===4?'lockerBlue':'chalk', box(0.385, 1.86, 0.018, 0.005).translate(0.1925, 0, 0), { shade: 0.6 + 0.07 * (k % 2), wear: 1, slide: true }); for (let j = 0; j < 5; j++) for (const y of [0.72, -0.78]) door.add('black', box(0.2, 0.01, 0.004, 0).translate(0.1925, y + j * 0.028, 0.009)); door.add('railSteel', box(0.022, 0.12, 0.022, 0.004).translate(0.34, 0, 0.018)); door.add('pearlWarm', box(0.09, 0.035, 0.002, 0).translate(0.1925, 0.58, 0.0105));
    if (open) door.merge(paper('home', 0.342), 0.1925, 0.4, -0.01, PI, 0, -0.017);
    p.merge(door, x - 0.1925, 1.1, 0.225, open ? -2.46 : 0);
    if (open) {
      p.merge(coat(4,true),x,1.694,.004);
      p.add('railSteel',tube([[x,1.78,-.04],[x,1.735,0],[x,1.751,.028]],.007,7));
      p.add('charcoal',box(.26,.1,.28,.02).translate(x,.21,.02));
      const hat=new Part();
      hat.add('foundryOrange',turn([[.119,0],[.124,.009],[.119,.059],[.109,.093],[.088,.121],[.049,.137],[0,.142]],36).scale(1,1,1.13),{wear:1});
      hat.add('foundryOrange',turn([[.112,.004],[.132,-.003],[.135,.004],[.118,.014]],36).scale(1,1,1.31).translate(0,0,.023),{wear:1});
      for(const u of [-.045,0,.045]){
        const h=Math.abs(u)*.26;
        hat.add('foundryOrange',tube([[u,.054,-.119],[u,.115-h,-.085],[u,.142-h,-.038],[u,.143-h,.04],[u,.113-h,.09],[u,.071,.117]],.009,8));
        hat.add('rubber',tube([[u,.022,-.088],[u,.09,0],[u,.022,.088]],.008,6));
      }
      hat.add('leatherDark',turn([[.09,.005],[.093,.033],[.087,.033],[.085,.005]],24).scale(1,1,1.12));
      for(const s of [-1,1]){
        hat.add('charcoal',box(.014,.029,.058,.003).translate(.118*s,.029,0));
        for(let j=0;j<4;j++)hat.add('rubber',box(.009,.013,.019,.002).rotateZ(.36*s).translate(.11*s,.07,j*.024-.043));
      }
      hat.add('pearlWarm',box(.056,.024,.005,.002).rotateX(-.37).translate(0,.067,.13));
      for(let j=0;j<6;j++)hat.add('pearlWarm',tube([[.025+j*.006,.012,.154-j*.003],[.039+j*.004,.011,.147-j*.003]],.001,4),{shade:.62});
      p.merge(hat,x,1.822,.028,-.32,-.13);
    }
  }
  p.add('steelDark', box(2.12, 0.14, 0.42).translate(0, 0.07, 0)); p.add('leatherDark', box(1.5, 0.07, 0.32, 0.02).translate(-0.1, 0.45, 0.62)); for (const x of [-0.7, 0.5]) p.add('railSteel', tube([[x, 0.01, 0.5], [x, 0.41, 0.52], [x, 0.41, 0.72], [x, 0.01, 0.74]], 0.018, 8));
  for (const x of [-0.55, -0.4]) { p.add('charcoal', box(0.1, 0.09, 0.27, 0.025).translate(x, 0.05, 0.6)); p.add('charcoal', rod(0.05, 0.17, 12).translate(x, 0.08, 0.52)); }
  return p;
}

/** A drawing board on the wall: sheets, a big orbit plot, notes. */
function board() {
  const p = new Part(), line = (a: P3, c: P3, r = 0.003) => p.add('ink', tube([a, c], r, 4));
  p.add('aluminiumDark', box(2.5, 1.36, 0.05, 0.006).translate(0, 1.72, 0)); p.add('leather', box(2.42, 1.28, 0.02, 0).translate(0, 1.72, 0.022), { shade: 1.1 }); p.add('aluminium', box(2.5, 0.03, 0.12, 0.004).translate(0, 1.03, 0.06));
  p.merge(paper('plot', 0.96), -0.62, 1.76, 0.033);
  p.add('ink', turn([[0.095, 0], [0.1, 0], [0.1, 0.004], [0.095, 0.004], [0.095, 0]], 30).rotateX(PI / 2).translate(-0.62, 1.905, 0.04)); for (const [r, a, k] of [[0.2, 0.3, 0.5], [0.3, -0.5, 0.42], [0.34, 0.78, 0.61]] as const) { p.add(r === 0.3 ? 'red' : 'ink', turn([[r, 0], [r + 0.005, 0], [r + 0.005, 0.004], [r, 0.004], [r, 0]], 48).rotateX(PI / 2).scale(1, k, 1).rotateZ(a).translate(-0.62, 1.905, 0.04)); p.add('red', face(0.013, 0.006, 10).translate(-0.62 + Math.cos(a) * r, 1.905 + Math.sin(a) * r, 0.04)); }
  for (const [k, [x, y, w, h, t]] of ([[0.12, 1.98, 0.42, 0.3, 0.02], [0.6, 2.0, 0.34, 0.42, -0.03], [1.0, 1.96, 0.26, 0.34, 0.04], [0.14, 1.55, 0.36, 0.44, -0.02], [0.62, 1.48, 0.44, 0.32, 0.03], [1.02, 1.5, 0.22, 0.3, -0.05]] as const).entries()) {
    p.add(k === 4 ? 'linen' : 'pearlWarm', box(w, h, 0.003, 0).rotateZ(t).translate(x, y, 0.043), { shade: 1.05 - 0.06 * (k % 3) }); p.add('red', face(0.008, 0.01, 8).translate(x, y + h * 0.44, 0.044));
    for (let j = 0; j < 7; j++) p.add('ink', box(w * (0.35 + 0.4 * hash(k, j)), 0.004, 0.001, 0).rotateZ(t).translate(x - w * 0.08, y + h * (0.32 - j * 0.1), 0.0474));
  }
  line([-0.62, 1.611, 0.04], [-0.62, 2.2, 0.04], 0.0015); line([-1.08, 1.905, 0.04], [-0.16, 1.905, 0.04], 0.0015);
  // The pencilled extrapolation ends just where the red arrow points.
  const predicted = (t: number): P3 => [-0.82 - 0.245 * t, 1.72 - 0.19 * t - 0.047 * t * t, 0.041];
  for (let j = 0; j < 12; j++) line(predicted(j / 12), predicted((j + 0.6) / 12), 0.0016);
  p.add('ink', turn([[0.012, 0], [0.017, 0], [0.017, 0.002], [0.012, 0.002], [0.012, 0]], 18)
    .rotateX(PI / 2).translate(...predicted(1)));
  for (let k = 0; k < 4; k++) p.add((['red', 'ink', 'charcoal', 'pvcBlue'] as const)[k], rod(0.008, 0.12, 8).rotateZ(PI / 2).translate(0.2 + k * 0.16, 1.055, 0.08));
  return p;
}

const place = (deg: number, r: number) => { const a = (deg * PI) / 180; return { x: -65 + r * Math.cos(a), z: -115 + r * Math.sin(a), yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) }; };
/** What stands where: part, angle round the room, how far out, half its size, and how far its middle is from its origin. */
const FIT: [() => Part, number, number, [number, number, number], [number, number, number]][] = [
  [chamber, 187, 8.35, [1.4, 1.5, 0.95], [0, 1.5, -0.8]],
  [container, 344, 9.45, [1.08, 0.7, 0.54], [0, 0.7, 0]],
  [bottles, 356, 9.85, [0.7, 0.9, 0.24], [0, 0.9, 0]],
  [() => shelving(1), 372, 9.75, [1.04, 1.2, 0.32], [0, 1.2, 0]],
  [steps, 283, 7.6, [0.37, 0.98, 0.72], [0, 0.98, 0]],
  [lockers, 86, 9.85, [1.08, 1.05, 0.26], [0, 1.05, 0]],
];
export const labFootprints = FIT.map(([, deg, r, [w, , d], [, , dz]]) => { const { x, z, yaw } = place(deg, r); return [x + Math.sin(yaw) * dz, z + Math.cos(yaw) * dz, yaw, w, d]; });

export function labRoom(b: LevelBuilder) {
  for (const [build, deg, r, half, mid] of FIT) {
    const { x, z, yaw } = place(deg, r), turnBy = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw);
    build().place(b, [x, -3, z], yaw);
    b.physics.addStaticBox(new Vector3(...mid).applyQuaternion(turnBy).add(new Vector3(x, -3, z)), new Vector3(...half), turnBy);
    if (build === chamber) b.physics.addStaticBox(new Vector3(1.46, 1.5, 0.75).applyQuaternion(turnBy).add(new Vector3(x, -3, z)), new Vector3(0.22, 1.5, 0.95), turnBy);
    if (build === lockers) b.physics.addStaticBox(new Vector3(-0.1, 0.24, 0.62).applyQuaternion(turnBy).add(new Vector3(x, -3, z)), new Vector3(0.76, 0.24, 0.17), turnBy);
  }
  const w = place(112, 10.18); board().place(b, [w.x, -3, w.z], w.yaw, { shadow: false });
  // A ladder tray and three mains round the walls, over everything, with drops to the racks. Both ends turn into the wall.
  const p = new Part(), ring = (from: number, to: number, r: number, y: number, dip = -1): P3[] => {
    const n = Math.round((to - from) / 4), pts: P3[] = [];
    for (let k = 0; k <= n; k++) { const a = ((from + ((to - from) * k) / n) * PI) / 180, on = (rr: number): P3 => [-65 + rr * Math.cos(a), y - (k % 2) * Math.max(0, dip), -115 + rr * Math.sin(a)], last = k === 0 || k === n; if (last && dip >= 0) { pts.push(on(10.6)); continue; } if (k === 0) pts.push(on(10.6), on(r + 0.06)); pts.push(on(r)); if (k === n) pts.push(on(r + 0.06), on(10.6)); }
    return pts;
  };
  for (const [from, to] of [[170, 393], [66, 131]]) {
    for (const [r, y, size, c] of [[9.72, 1.42, 0.018, 'galv'], [10.08, 1.42, 0.018, 'galv'], [10.02, 1.95, 0.075, 'jacket'], [10.06, 2.16, 0.045, 'whiteCool'], [10.06, 1.76, 0.035, 'aluminiumDark']] as const) p.add(c, tube(ring(from, to, r, y), size, 10));
    for (let k = 0; k < 5; k++) p.add((['rubber', 'pvcGrey', 'rubber', 'tubeOrange', 'pvcBlue'] as const)[k], tube(ring(from + 0.5, to - 0.5, 9.78 + k * 0.062, 1.46, 0.012 * (k % 3)), 0.02, 7));
    // Each end goes through one flanged plate.
    for (const a of [from, to]) { const s = place(a, 10.21), q = new Part(); q.add('steelDark', box(0.4, 1.06, 0.12, 0.012).translate(0, 1.78, 0), { shade: 0.9, wear: 1 }); for (const e of [-1, 1]) for (const y of [1.34, 1.78, 2.22]) q.add('steelDark', face(0.015, 0.014, 6).translate(e * 0.16, y, 0.065)); p.merge(q, s.x, 0, s.z, s.yaw); }
    for (let a = from + 6; a < to - 4; a += 7.5) {
      const s = place(a, 9.9), q = new Part();
      q.add('galv', box(0.05, 0.03, 0.42).translate(0, 1.39, 0)); q.add('aluminiumDark', box(0.06, 1.0, 0.05, 0.004).translate(0, 1.8, -0.34)); q.add('aluminiumDark', box(0.05, 0.05, 0.42, 0.004).translate(0, 1.36, -0.14)); for (const [y, r] of [[1.95, 0.09], [2.16, 0.058]]) q.add('aluminiumDark', turn([[r - 0.012, -0.02], [r, -0.02], [r, 0.02], [r - 0.012, 0.02], [r - 0.012, -0.02]], 16).rotateZ(PI / 2).translate(0, y, r > 0.07 ? -0.12 : -0.16)); 
      p.merge(q, s.x, 0, s.z, s.yaw);
    }
  }
  p.place(b, [0, 0, 0], 0, { shadow: false });
}

// The freight deck's control stand, strapped to a post of the back rail. Its own frame: x to the user's right, y up from the
// deck group's zero (the planks are at 0.29), z out of its face toward the middle of the deck. The post is at z = -0.326.
import { CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash, Part, type Paint } from '../kit/paint';
import { box, plate, rod, tube, turn } from '../kit/shape';
import { armoured, bolt } from './crane-cab-gear';

const { PI, sin, cos } = Math;
const FACE = 0.19, LID = 1.34, POST = -0.326;
const DIAL = { x: 0.115, y: 1.015, r: 0.102 }, GLASS = { x: -0.135, y: 1.015, w: 0.05, h: 0.2 }, NAME = { y: 1.206, w: 0.36, h: 0.078 };
/** The load dial runs 0 to 20 t over three quarters of a turn, open at the bottom. 0 is where the needle rests. */
const sweep = (t: number) => (-0.75 + 1.5 * t) * PI;

/** A six-sided head on an upright face. */
const stud = (p: Part, r: number, x: number, y: number, z: number, paint: Paint = 'railSteel') =>
  p.add(paint, rod(r, r * 0.8, 6).rotateX(PI / 2).rotateZ(hash(x, y) * 3).translate(x, y, z), { wear: 1.4 });

export function consoleStand() {
  const p = new Part();
  // Foot: a grouted plate, then a cast shoe.
  p.add('dispatchSteel', box(0.7, 0.034, 0.52, 0.007).translate(0, 0.307, 0.01), { wear: 1.7 });
  p.add('castDark', box(0.61, 0.062, 0.42, 0.017).translate(0, 0.352, 0), { wear: 1.2 });
  for (const x of [-0.32, 0.32]) for (const z of [-0.2, 0.225]) bolt(p, 0.014, x, 0.324, z);
  // Case: folded plate with welded corners, and a separate cast lid on a gasket.
  p.add('craneOrange', box(0.56, 0.9, 0.374, 0.026).translate(0, 0.832, 0), { wear: 1.3, shade: 0.72 });
  p.add('rubber', box(0.548, 0.016, 0.362, 0.003).translate(0, 1.284, 0));
  p.add('craneOrange', box(0.612, 0.052, 0.428, 0.021).translate(0, LID - 0.026, 0), { wear: 1.5, shade: 0.7 });
  for (const x of [-0.275, 0.275]) for (const z of [-0.182, 0.182]) bolt(p, 0.0095, x, LID, z);

  // Door: rebated, five pressed louvres, two pin hinges and a budget lock.
  p.add('black', box(0.462, 0.392, 0.006, 0.002).translate(0, 0.665, FACE - 0.001));
  p.add('craneOrange', box(0.444, 0.374, 0.018, 0.0085).translate(0, 0.665, FACE + 0.006), { wear: 1.4, shade: 0.69 });
  for (let i = 0; i < 5; i++) {
    const y = 0.576 + i * 0.047;
    p.add('black', box(0.268, 0.017, 0.004, 0.001).translate(0.02, y - 0.012, FACE + 0.0155));
    p.add('craneOrange', tube([[-0.118, y, FACE + 0.011], [-0.108, y, FACE + 0.017], [0.148, y, FACE + 0.017], [0.158, y, FACE + 0.011]], 0.0135, 10), { wear: 1.4, shade: 0.7 });
  }
  for (const y of [0.545, 0.785]) {
    p.add('railSteel', rod(0.0115, 0.066, 12).translate(0.231, y - 0.033, FACE + 0.009), { wear: 1.6 });
    p.add('dispatchSteel', box(0.05, 0.05, 0.006, 0.002).translate(0.203, y, FACE + 0.017), { wear: 1.6 });
    for (const dy of [-0.015, 0.015]) stud(p, 0.0055, 0.196, y + dy, FACE + 0.02);
  }
  p.add('dispatchSteel', box(0.044, 0.084, 0.007, 0.004).translate(-0.19, 0.67, FACE + 0.018), { wear: 1.6 });
  p.add('castSteel', turn([[0, 0], [0.018, 0], [0.018, 0.011], [0.013, 0.015], [0, 0.015]], 18).rotateX(PI / 2).translate(-0.19, 0.67, FACE + 0.021));
  p.add('castSteel', box(0.013, 0.05, 0.012, 0.004).rotateZ(0.12).translate(-0.19, 0.67, FACE + 0.038), { wear: 1.8 });

  // Name plate, four screws. The letters are on the print.
  p.add('brass', box(NAME.w, NAME.h, 0.007, 0.0028).translate(0, NAME.y, FACE + 0.001), { shade: 1.05, wear: 1.2 });
  for (const x of [-1, 1]) for (const y of [-1, 1]) stud(p, 0.0065, x * (NAME.w / 2 - 0.017), NAME.y + y * (NAME.h / 2 - 0.016), FACE + 0.0045, 'brass');

  // Load dial in a bolted bezel. The needle is parked on 0.
  const ring = (inner: number, outer: number, tall: number) => turn([[outer, 0], [outer, tall * 0.55], [outer - 0.006, tall], [inner + 0.004, tall], [inner, tall * 0.62], [inner, 0]], 36).rotateX(PI / 2);
  p.add('castDark', box(0.262, 0.262, 0.012, 0.005).translate(DIAL.x, DIAL.y, FACE + 0.001), { wear: 1.5 });
  p.add('castSteel', ring(DIAL.r, DIAL.r + 0.02, 0.034).translate(DIAL.x, DIAL.y, FACE + 0.005), { wear: 1.6, shade: 0.72 });
  for (const x of [-1, 1]) for (const y of [-1, 1]) stud(p, 0.008, DIAL.x + x * 0.112, DIAL.y + y * 0.112, FACE + 0.007);
  const rest = sweep(0), needle = plate([[-0.0065, -0.026], [0.0065, -0.026], [0.0036, 0.05], [0.0008, 0.079], [-0.0008, 0.079], [-0.0036, 0.05]], 0.0016, { c: 0 });
  p.add('red', needle.rotateZ(-rest).translate(DIAL.x, DIAL.y, FACE + 0.021), { shade: 0.62 });
  p.add('steelDark', rod(0.0115, 0.008, 16).rotateX(PI / 2).translate(DIAL.x, DIAL.y, FACE + 0.019));

  // Height glass: a scale in metres behind a slot, its pointer at the bottom of the shaft.
  p.add('castDark', box(GLASS.w + 0.05, GLASS.h + 0.062, 0.012, 0.005).translate(GLASS.x, GLASS.y, FACE + 0.001), { wear: 1.5 });
  for (const s of [-1, 1]) {
    p.add('castSteel', box(0.013, GLASS.h + 0.026, 0.022, 0.005).translate(GLASS.x + s * (GLASS.w / 2 + 0.0065), GLASS.y, FACE + 0.013), { shade: 0.72, wear: 1.5 });
    p.add('castSteel', box(GLASS.w, 0.013, 0.022, 0.005).translate(GLASS.x, GLASS.y + s * (GLASS.h / 2 + 0.0065), FACE + 0.013), { shade: 0.72, wear: 1.5 });
    stud(p, 0.007, GLASS.x, GLASS.y + s * (GLASS.h / 2 + 0.0215), FACE + 0.007);
  }
  p.add('red', plate([[-0.021, 0], [0.016, -0.009], [0.016, 0.009]], 0.003, { c: 0 }).translate(GLASS.x + 0.007, GLASS.y - 0.086, FACE + 0.017), { shade: 0.62 });

  // On the lid: the big button's seat, a small red stop in its own cup, and the brake lever, set.
  p.add('dispatchSteel', turn([[0.106, 0], [0.106, 0.002], [0.094, 0.013], [0.079, 0.015], [0.075, 0.011], [0.075, 0]], 36).translate(0, LID, 0.06), { wear: 1.9 });
  for (let i = 0; i < 6; i++) { const a = (i * PI) / 3 + 0.3; p.add('railSteel', rod(0.0052, 0.004, 6).translate(cos(a) * 0.0885, LID + 0.013, 0.06 + sin(a) * 0.0885)); }
  p.add('steelDark', turn([[0.046, 0], [0.046, 0.003], [0.043, 0.019], [0.038, 0.021], [0.0345, 0.017], [0.0345, 0]], 24).translate(0.206, LID, 0.075), { wear: 1.6 });
  p.add('red', turn([[0.012, 0], [0.012, 0.018], [0.03, 0.021], [0.032, 0.027], [0.031, 0.034], [0.024, 0.04], [0, 0.043]], 24).translate(0.206, LID, 0.075), { shade: 0.9, wear: 0.25 });
  const LX = -0.193;
  p.add('dispatchSteel', box(0.092, 0.007, 0.21, 0.003).translate(LX, LID + 0.003, 0.015), { wear: 1.7 });
  p.add('black', box(0.024, 0.002, 0.15, 0).translate(LX, LID + 0.0074, 0.02));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) p.add('railSteel', rod(0.006, 0.005, 6).translate(LX + x * 0.036, LID + 0.006, 0.015 + z * 0.092));
  for (const s of [-1, 1]) p.add('castSteel', plate([[-0.032, 0], [0.032, 0], [0.018, 0.052], [0.008, 0.062], [-0.008, 0.062], [-0.018, 0.052]], 0.008, { back: true, c: 0.002 }).rotateY(PI / 2).translate(LX + s * 0.022 - 0.004, LID + 0.004, 0.02), { wear: 1.5 });
  p.add('railSteel', rod(0.0095, 0.064, 14).rotateZ(PI / 2).translate(LX + 0.032, LID + 0.046, 0.02));
  const lean = 0.62, arm = (t: number): [number, number, number] => [LX, LID + 0.046 + cos(lean) * t, 0.02 - sin(lean) * t];
  p.add('castSteel', tube([arm(-0.035), arm(0.012), arm(0.09), arm(0.17)], (t) => 0.0125 - 0.003 * t, 12, { caps: true }), { wear: 1.7 });
  p.add('rubber', tube([arm(0.104), arm(0.108), arm(0.124), arm(0.2), arm(0.216), arm(0.22)], (t) => 0.0125 + 0.0065 * sin(Math.min(1, t * 1.6 + 0.12) * PI * 0.5) + 0.0012 * cos(t * 62), 14, { caps: true }), { wear: 1.3 });
  p.add('brass', tube([arm(0.219), arm(0.228), arm(0.233)], (t) => 0.0168 - 0.008 * t * t, 14, { caps: true }), { shade: 0.78 });

  // Two straps hold its back to the rail's post.
  for (const y of [0.6, 1.17]) {
    for (const s of [-1, 1]) {
      p.add('dispatchSteel', box(0.011, 0.058, 0.306, 0.003).translate(s * 0.285, y, -0.062), { wear: 1.8 });
      for (const z of [-0.02, 0.066]) p.add('railSteel', rod(0.0105, 0.009, 6).rotateZ((-s * PI) / 2).translate(s * 0.29, y, z));
      p.add('dispatchSteel', box(0.262, 0.058, 0.011, 0.003).rotateY(s * 0.33).translate(s * 0.166, y, -0.253), { wear: 1.8 });
      p.add('railSteel', rod(0.009, 0.075, 8).rotateX(PI / 2).translate(s * 0.075, y, POST - 0.02));
    }
    p.add('steelDark', turn([[0.05, 0], [0.062, 0], [0.062, 0.058], [0.05, 0.058]], 20).translate(0, y - 0.029, POST), { wear: 1.7 });
  }
  // Supply cable: out of the side, saddled down the back, through a gland in the deck.
  armoured(p, [[-0.281, 1.09, -0.125], [-0.325, 1.085, -0.14], [-0.337, 1.05, -0.155], [-0.337, 0.86, -0.16], [-0.337, 0.32, -0.16]], 0.019);
  p.add('railSteel', turn([[0.05, 0], [0.05, 0.01], [0.032, 0.026], [0.022, 0.034]], 18).translate(-0.337, 0.291, -0.16), { wear: 1.5 });
  for (const y of [0.47, 0.76]) {
    p.add('dispatchSteel', box(0.058, 0.03, 0.01, 0.003).translate(-0.31, y, -0.137), { wear: 1.5 });
    stud(p, 0.0065, -0.296, y, -0.131);
  }
  return p;
}

/** Everything printed on it, on one sheet: the plate's words, the load dial and the height scale. */
export function consolePrint() {
  const S = 1024, at = (w: number, h: number, x: number, y: number, z: number, u: number, v: number, du: number, dv: number) => {
    const g = new PlaneGeometry(w, h).translate(x, y, z), uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (u + uv.getX(i) * du) / S, 1 - (v + (1 - uv.getY(i)) * dv) / S);
    return g as BufferGeometry;
  };
  // What eleven years and a thousand shifts left on the case: under the words and dials.
  const front = at(0.51, 0.84, 0, 0.845, FACE - 0.0012, 512, 0, 512, 843), lid = at(0.58, 0.396, 0, 0, 0, 0, 512, 512, 350).rotateX(-PI / 2).translate(0, LID + 0.0012, 0);
  const door = at(0.42, 0.35, 0, 0.665, FACE + 0.0162, 0, 870, 185, 154);
  const sheet = mergeGeometries([front, lid, door,
    at(NAME.w - 0.05, NAME.h - 0.01, 0, NAME.y, FACE + 0.0058, 0, 0, 512, 112),
    at(DIAL.r * 2.02, DIAL.r * 2.02, DIAL.x, DIAL.y, FACE + 0.011, 0, 124, 380, 380),
    at(GLASS.w, GLASS.h, GLASS.x, GLASS.y, FACE + 0.011, 400, 124, 95, 380),
  ])!;
  const m = new MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.62, metalness: 0 });
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = S;
    paint(canvas.getContext('2d')!);
    m.map = new CanvasTexture(canvas); m.map.colorSpace = SRGBColorSpace; m.map.anisotropy = 8;
  }
  const mesh = new Mesh(sheet, m);
  mesh.name = 'freight-console-print'; mesh.receiveShadow = true; mesh.userData.treatAsOpaque = true;
  return mesh;
}
function paint(c: CanvasRenderingContext2D) {
  const text = (s: string, x: number, y: number, font: string, fill = '#22211d') => { c.font = font; c.fillStyle = fill; c.fillText(s, x, y); };
  c.textAlign = 'center'; c.textBaseline = 'middle';
  // Letters cut into brass and filled black: a bright lower lip under each.
  text('PRESS TO RAISE', 256, 58, '800 68px "Arial Narrow", Arial, sans-serif', '#15110a');
  // Worn paint: chips to primer with a bare middle, rubbed patches where a hand goes, rust and oil that ran down.
  const chip = (x: number, y: number, r: number, k: number) => {
    const blob = (grow: number, fill: string) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 2, q = r * grow * (0.55 + 0.75 * hash(k, i)); c.lineTo(x + cos(a) * q * 1.25, y + sin(a) * q); } c.fill(); };
    blob(1.28, 'rgba(52,24,11,.75)'); blob(0.8, 'rgba(96,96,93,.92)');
  };
  const run = (x: number, y: number, w: number, h: number, ink: string, a: number) => {
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(${ink},${a})`); g.addColorStop(0.3, `rgba(${ink},${a * 0.6})`); g.addColorStop(1, `rgba(${ink},0)`);
    c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x + w * 0.16, y + h); c.lineTo(x - w * 0.22, y + h); c.fill();
  };
  const soot = (x: number, y: number, rx: number, ry: number, a: number, ink = '20,15,10') => {
    c.save(); c.translate(x, y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${ink},${a})`); g.addColorStop(1, `rgba(${ink},0)`); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
  };
  c.save(); c.beginPath(); c.rect(512, 0, 512, 843); c.clip();
  for (let i = 0; i < 26; i++) soot(512 + hash(i, 1) * 512, hash(i, 2) * 843, 40 + 90 * hash(i, 3), 50 + 120 * hash(i, 4), 0.05 + 0.09 * hash(i, 5));
  soot(768, 850, 330, 190, 0.62); soot(768, 0, 300, 60, 0.42);
  for (let i = 0; i < 30; i++) run(520 + hash(i, 6) * 496, 60 + hash(i, 7) * 560, 5 + 13 * hash(i, 8), 70 + 200 * hash(i, 9), i % 3 ? '30,20,13' : '92,38,12', 0.16 + 0.3 * hash(i, 10));
  for (let i = 0; i < 46; i++) { const side = hash(i, 11) < 0.62; chip(side ? (i % 2 ? 1016 - 26 * hash(i, 12) ** 2 : 520 + 26 * hash(i, 12) ** 2) : 512 + 512 * hash(i, 12), hash(i, 13) ** (side ? 1 : 0.45) * 843, 2 + 8 * hash(i, 14) ** 3, i); }
  c.restore();
  c.save(); c.beginPath(); c.rect(0, 512, 512, 350); c.clip();
  soot(256, 742, 170, 120, 0.34, '150,142,128'); soot(256, 560, 330, 90, 0.4); soot(96, 700, 120, 150, 0.32);
  for (let i = 0; i < 34; i++) { const edge = i % 3 !== 0; chip(edge ? hash(i, 21) * 512 : 170 + hash(i, 21) * 200, edge ? 862 - 26 * hash(i, 22) ** 2 : 760 + 80 * hash(i, 22), 2 + 8 * hash(i, 23) ** 3, i + 90); }
  c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = hash(i, 31) * 500, y = 540 + hash(i, 32) * 300; c.strokeStyle = `rgba(178,166,148,${0.1 + 0.25 * hash(i, 33)})`; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 22 + 60 * hash(i, 34), y + 12 * hash(i, 35) - 6); c.stroke(); }
  c.restore();
  c.save(); c.beginPath(); c.rect(0, 870, 185, 154); c.clip();
  soot(92, 1030, 120, 60, 0.55); soot(16, 946, 34, 40, 0.5); for (let i = 0; i < 9; i++) run(10 + hash(i, 41) * 165, 880 + 60 * hash(i, 42), 3 + 5 * hash(i, 43), 40 + 50 * hash(i, 44), i % 2 ? '30,20,13' : '92,38,12', 0.3);
  for (let i = 0; i < 16; i++) chip(i % 2 ? 6 * hash(i, 45) + (i % 4 ? 176 : 2) : hash(i, 45) * 185, i % 2 ? 872 + hash(i, 46) * 150 : 1014 + 6 * hash(i, 46), 1 + 3 * hash(i, 47), i + 200);
  c.restore();
  const aged = (x: number, y: number, w: number, h: number, seed: number) => {
    for (let i = 0; i < 620; i++) {
      const px = x + hash(seed, i) * w, py = y + hash(seed, i, 2) * h, r = 0.5 + 2.6 * hash(seed, i, 3) ** 5;
      c.fillStyle = `rgba(74,52,26,${0.05 + 0.16 * hash(seed, i, 4)})`; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill();
    }
  };
  // Dial.
  const X = 190, Y = 314, face = c.createRadialGradient(X, Y - 30, 30, X, Y, 192);
  face.addColorStop(0, '#d9cfb4'); face.addColorStop(0.78, '#c8b990'); face.addColorStop(1, '#8f7a50');
  c.fillStyle = face; c.beginPath(); c.arc(X, Y, 189, 0, 7); c.fill();
  c.save(); c.clip(); aged(0, 124, 380, 380, 3); c.restore();
  c.strokeStyle = '#8e2519'; c.lineWidth = 9; c.beginPath(); c.arc(X, Y, 160, sweep(0.8) - PI / 2, sweep(1) - PI / 2); c.stroke();
  for (let i = 0; i <= 40; i++) {
    const a = sweep(i / 40), big = i % 10 === 0, mid = i % 2 === 0;
    c.strokeStyle = '#26231d'; c.lineWidth = big ? 5.5 : mid ? 3 : 1.8;
    c.beginPath(); c.moveTo(X + sin(a) * (big ? 139 : mid ? 147 : 153), Y - cos(a) * (big ? 139 : mid ? 147 : 153)); c.lineTo(X + sin(a) * 166, Y - cos(a) * 166); c.stroke();
    if (big) text(String(i / 2), X + sin(a) * 110, Y - cos(a) * 110, '700 42px Arial, sans-serif');
  }
  text('LOAD', X, Y - 46, '700 21px Arial, sans-serif'); text('t', X, Y + 82, '700 34px Arial, sans-serif');
  // Height scale, metres.
  const lit = c.createLinearGradient(400, 0, 495, 0); lit.addColorStop(0, '#8f7f5c'); lit.addColorStop(0.3, '#d6cbaa'); lit.addColorStop(0.75, '#cbbe98'); lit.addColorStop(1, '#7d6d4b');
  c.fillStyle = lit; c.fillRect(400, 124, 95, 380); aged(400, 124, 95, 380, 7);
  for (let i = 0; i <= 18; i++) {
    const y = 478 - i * 18.1, big = i % 6 === 0;
    c.strokeStyle = '#26231d'; c.lineWidth = big ? 4 : 2; c.beginPath(); c.moveTo(404, y); c.lineTo(big ? 434 : 422, y); c.stroke();
    if (big) text(String(i), 463, y, '700 27px Arial, sans-serif');
  }
}

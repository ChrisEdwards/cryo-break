// The crib's tool walls. Each bay is a chest of drawers on a level plinth, a bench top and a pegboard whose tools all differ.
// Origin at the chest's foot, against the wall, +z to the room.
import { Part, hash } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';

const { PI } = Math;
const flat = (r: number, d: number, seg = 14) => rod(r, d, seg).translate(0, -d / 2, 0).rotateX(PI / 2);
const ring = (r: number, inner: number, d: number, seg = 18) => turn([[inner, -d / 2], [r, -d / 2], [r, d / 2], [inner, d / 2], [inner, -d / 2]], seg).rotateX(PI / 2);
const steel = { shade: 0.62, wear: 1 } as const;
type Tool = (p: Part, l: number, v: number) => void;

/** Every tool hangs from the origin, `l` metres long, `v` 0 to 1 to vary it. */
const TOOLS: Record<string, Tool> = {
  combination(p, l) {
    const h = l * 0.1;
    p.add('cutSteel', ring(h, h * 0.55, 0.02).translate(0, -h * 0.4, 0), steel);
    p.add('cutSteel', box(h * 0.62, l - h * 2.6, 0.014, 0.005).translate(0, -l / 2, 0), steel);
    for (const s of [-1, 1]) p.add('cutSteel', box(h * 0.5, h * 1.5, 0.02, 0.006).rotateZ(s * 0.24).translate(s * h * 0.62, -l + h * 0.75, 0), steel);
    p.add('cutSteel', box(h * 1.3, h * 0.7, 0.02, 0.006).translate(0, -l + h * 1.6, 0), steel);
  },
  adjustable(p, l) {
    p.add('cutSteel', tube([[0, 0, 0], [0, -l * 0.75, 0]], (t) => 0.016 + t * 0.01, 8), steel);
    p.add('cutSteel', box(0.13, 0.09, 0.03, 0.01).rotateZ(0.25).translate(0.01, -l * 0.8, 0), steel);
    p.add('cutSteel', box(0.035, 0.13, 0.028, 0.008).rotateZ(0.25).translate(-0.05, -l * 0.9, 0), steel);
    p.add('cutSteel', box(0.04, 0.09, 0.028, 0.008).rotateZ(0.25).translate(0.045, -l * 0.89, 0), steel);
    p.add('brass', flat(0.018, 0.04, 10).translate(0.012, -l * 0.82, 0));
  },
  pipeWrench(p, l) {
    p.add('red', box(0.045, l * 0.72, 0.03, 0.01).translate(0, -l * 0.36, 0), { shade: 0.7, wear: 1 });
    p.add('red', box(0.12, 0.09, 0.04, 0.012).translate(0.01, -l * 0.74, 0), { shade: 0.7, wear: 1 });
    p.add('cutSteel', box(0.036, 0.25, 0.028, 0.006).translate(-0.045, -l * 0.8, 0), steel);
    p.add('cutSteel', box(0.13, 0.04, 0.03, 0.008).translate(0.005, -l * 0.96, 0), steel);
    p.add('steel', flat(0.026, 0.045, 12).translate(-0.045, -l * 0.74, 0));
  },
  hammer(p, l, v) {
    p.add('hullBlack', tube([[0, -0.05, 0], [0, -l, 0]], (t) => 0.015 + 0.009 * t, 8));
    p.add('rubber', rod(0.026, l * 0.34, 10).translate(0, -l, 0), { shade: 1.2 });
    p.add('castSteel', box(0.1 + v * 0.1, 0.07 + v * 0.03, 0.07, 0.014).translate(0, -0.05, 0), { shade: 0.6, wear: 1 });
    p.add('cutSteel', rod(0.036 + v * 0.012, 0.04, 14).rotateZ(PI / 2).translate(-0.045 - v * 0.05, -0.05, 0), steel);
  },
  pliers(p, l) {
    for (const s of [-1, 1]) {
      p.add('cutSteel', tube([[s * 0.012, 0, 0], [s * 0.03, -l * 0.18, 0], [0, -l * 0.33, 0]], 0.014, 7), steel);
      p.add('foundryOrange', tube([[0, -l * 0.33, 0], [s * 0.055, -l * 0.55, 0], [s * 0.045, -l, 0]], 0.014, 7), { shade: 0.75 });
    }
    p.add('steel', flat(0.028, 0.035, 12).translate(0, -l * 0.33, 0));
  },
  tongs(p, l) {
    for (const s of [-1, 1]) p.add('castSteel', tube([[s * 0.09, 0, 0], [s * 0.1, -0.08, 0], [0, -0.2, 0], [-s * 0.045, -l * 0.55, 0], [-s * 0.08, -l, 0]], 0.013, 7), { shade: 0.5, wear: 1 });
    p.add('steel', flat(0.026, 0.035, 12).translate(0, -0.2, 0));
  },
  driver(p, l, v) {
    p.add(v > 0.5 ? 'foundryOrange' : 'yellow', turn([[0, 0], [0.02, 0.004], [0.026, 0.05], [0.019, 0.1], [0.022, 0.13], [0, 0.135]], 12).rotateX(PI), { shade: 0.75 });
    p.add('cutSteel', rod(0.0085, l * 0.72, 8).translate(0, -0.13 - l * 0.72, 0), steel);
  },
  ratchet(p, l) {
    p.add('cutSteel', flat(0.04, 0.035, 18).translate(0, -0.04, 0), steel);
    p.add('cutSteel', box(0.03, 0.045, 0.05, 0.006).translate(0, -0.04, 0.03), steel);
    p.add('cutSteel', rod(0.012, l * 0.5, 10).translate(0, -l * 0.57, 0), steel);
    p.add('hullBlack', rod(0.021, l * 0.42, 12).translate(0, -l, 0));
  },
  hookSpanner(p, l) {
    p.add('cutSteel', tube(Array.from({ length: 9 }, (_, k): [number, number, number] => [Math.cos(k * 0.36 - 0.2) * 0.08, -0.09 + Math.sin(k * 0.36 - 0.2) * 0.08, 0]), 0.012, 7), steel);
    p.add('cutSteel', box(0.03, l - 0.12, 0.014, 0.005).translate(-0.074, -0.05 - (l - 0.12) / 2, 0), steel);
  },
  caliper(p, l) {
    p.add('cutSteel', box(0.028, l, 0.01, 0.003).translate(0, -l / 2, 0), { shade: 0.8 });
    p.add('cutSteel', box(0.15, 0.035, 0.012, 0.004).translate(0.06, -0.03, 0), { shade: 0.8 });
    p.add('cutSteel', box(0.15, 0.06, 0.018, 0.004).translate(0.06, -l * 0.42, 0), { shade: 0.7 });
  },
  dies(p, l) {
    for (let k = 0; k < 3; k++) {
      const r = 0.075 - k * 0.012, y = -0.07 - k * l * 0.31;
      p.add('castSteel', ring(r, r * 0.42, 0.03, 22).translate(0, y, 0), { shade: 0.62, wear: 1 });
      for (let j = 0; j < 6; j++) p.add('black', flat(0.008, 0.034, 6).translate(Math.cos(j * PI / 3) * r * 0.72, y + Math.sin(j * PI / 3) * r * 0.72, 0));
    }
  },
  saw(p, l) {
    p.add('foundryOrange', tube([[-0.06, 0, 0], [0.06, 0, 0], [0.06, -l * 0.8, 0], [-0.03, -l * 0.8, 0]], 0.01, 7), { shade: 0.75 });
    p.add('cutSteel', box(0.012, l * 0.8, 0.004, 0).translate(-0.055, -l * 0.4, 0), steel);
    p.add('hullBlack', tube([[-0.05, -l * 0.8, 0], [0.03, -l * 0.86, 0], [0.02, -l, 0], [-0.05, -l * 0.97, 0]], 0.015, 7));
  },
};
/** What hangs side by side, left to right: families in order of size, as somebody tidy would. */
const SETS: [string, number, number][][] = [
  [['combination', 0.42, 0], ['combination', 0.52, 0], ['combination', 0.63, 0], ['combination', 0.76, 0], ['hammer', 0.5, 0.1], ['hammer', 0.66, 0.9]],
  [['pipeWrench', 0.62, 0], ['pipeWrench', 0.82, 0], ['driver', 0.36, 0.2], ['driver', 0.46, 0.8], ['driver', 0.3, 0.3], ['dies', 0.52, 0], ['pliers', 0.42, 0]],
  [['tongs', 0.95, 0], ['tongs', 0.8, 0], ['hookSpanner', 0.6, 0], ['ratchet', 0.46, 0], ['ratchet', 0.6, 0], ['saw', 0.62, 0]],
  [['adjustable', 0.44, 0], ['adjustable', 0.58, 0], ['adjustable', 0.74, 0], ['caliper', 0.5, 0], ['caliper', 0.66, 0], ['hammer', 0.8, 0.6]],
  [['dies', 0.5, 0], ['hookSpanner', 0.46, 0], ['hookSpanner', 0.62, 0], ['pliers', 0.36, 0], ['pliers', 0.5, 0], ['combination', 0.88, 0]],
];

/** `drop` is how far the plinth reaches below the foot, to stand on a sloping floor. */
export function toolBoard(w: number, h: number, n: number, drop: number) {
  const p = new Part(), D = 0.45, top = 0.86;
  p.add('black', box(w - 0.08, drop + 0.1, D - 0.07).translate(0, (0.1 - drop) / 2, (D - 0.07) / 2));
  p.add('hullBlack', box(w, top - 0.1, D - 0.03, 0.01).translate(0, 0.1 + (top - 0.1) / 2, (D - 0.03) / 2), { wear: 1 });
  // Drawers: two columns, their depths different in every chest.
  for (const s of [-1, 1]) {
    const pick = Math.floor(hash(n, s + 3) * 3), tall = [[0.31, 0.22, 0.14], [0.17, 0.17, 0.17, 0.17], [0.4, 0.13, 0.13]][pick];
    let y = 0.125;
    for (const [k, d] of tall.entries()) {
      const dw = w / 2 - 0.05;
      p.add('charcoal', box(dw, d - 0.014, 0.03, 0.007).translate((s * w) / 4, y + d / 2, D - 0.02), { shade: 0.8 + hash(n, k, s) * 0.3, wear: 1 });
      p.add('brass', box(0.12, 0.05, 0.012, 0.004).translate((s * w) / 4, y + d / 2 + 0.012, D), { shade: 0.8 });
      p.add('cream', box(0.095, 0.03, 0.004).translate((s * w) / 4, y + d / 2 + 0.014, D + 0.006), { shade: 0.7 });
      p.add('railSteel', tube([[(s * w) / 4 - 0.17, y + d / 2 - 0.02, D], [(s * w) / 4 - 0.17, y + d / 2 - 0.025, D + 0.028], [(s * w) / 4 + 0.17, y + d / 2 - 0.025, D + 0.028], [(s * w) / 4 + 0.17, y + d / 2 - 0.02, D]], 0.008, 6), { shade: 0.7 });
      y += d;
    }
  }
  p.add('steel', box(w + 0.02, 0.05, D + 0.03, 0.01).translate(0, top + 0.02, (D + 0.03) / 2), { shade: 0.5, wear: 1 });
  p.add('foundryOrange', box(w + 0.02, 0.04, 0.012, 0.003).translate(0, top + 0.02, D + 0.034), { shade: 0.75, wear: 1 });
  // Pegboard in an angle frame, its holes in rows.
  const low = top + 0.12, high = h - 0.16, mid = (low + high) / 2;
  p.add('charcoal', box(w - 0.08, high - low, 0.04).translate(0, mid, 0.05), { shade: 0.72 });
  for (const s of [-1, 1]) {
    p.add('hullBlack', box(0.05, high - low + 0.08, 0.09, 0.008).translate(s * (w / 2 - 0.025), mid, 0.06), { wear: 1 });
    p.add('hullBlack', box(w, 0.05, 0.09, 0.008).translate(0, s > 0 ? high + 0.02 : low - 0.02, 0.06), { wear: 1 });
  }
  const set = SETS[n % SETS.length], pitch = (w - 0.26) / set.length, empty = Math.floor(hash(n, 9) * set.length);
  set.forEach(([kind, length, v], k) => {
    const x = -w / 2 + 0.13 + pitch * (k + 0.5), y = high - 0.24 - (hash(n, k) > 0.6 ? 0.07 : 0);
    p.add('brass', flat(0.012, 0.09, 8).translate(x, y - 0.01, 0.1));
    if (k === empty && n % 2) {
      // Somebody has it: an empty peg and a tag.
      p.add('yellow', box(0.055, 0.09, 0.004).rotateZ(0.1).translate(x, y - 0.06, 0.13), { shade: 0.8 });
      return;
    }
    const tool = new Part();
    TOOLS[kind](tool, length * 1.25, v);
    p.merge(tool, x, y, 0.105, 0, 0, (hash(n, k, 4) - 0.5) * 0.05);
  });
  // A shelf of sockets under the long tools, small to large.
  p.add('hullBlack', box(w - 0.2, 0.025, 0.1, 0.004).translate(0, low + 0.16, 0.11));
  const sockets = 9 + (n % 3) * 2;
  for (let k = 0; k < sockets; k++) {
    const r = 0.017 + (k / sockets) * 0.026;
    p.add('cutSteel', rod(r, 0.05 + r, 12).translate(-w / 2 + 0.2 + (k / (sockets - 1)) * (w - 0.4), low + 0.172, 0.11), steel);
  }
  // Bench top: a vice, parts tins or a rag tin, never the same twice running.
  if (n % 3 === 0) {
    p.add('castGrey', box(0.17, 0.09, 0.2, 0.02).translate(w * 0.22, top + 0.09, 0.3), { shade: 0.55 });
    for (const z of [0.24, 0.4]) p.add('castGrey', box(0.2, 0.13, 0.055, 0.015).translate(w * 0.22, top + 0.19, z), { shade: 0.55, wear: 1 });
    p.add('steel', flat(0.017, 0.16, 10).translate(w * 0.22, top + 0.15, 0.46)); p.add('steel', rod(0.009, 0.2, 8).translate(w * 0.22, top + 0.05, 0.53));
  } else if (n % 3 === 1) for (let k = 0; k < 3; k++) {
    p.add(['foundryOrange', 'sageDark', 'hullBlack'][k] as 'hullBlack', box(0.19, 0.12, 0.26, 0.012).translate(-w * 0.28 + k * 0.23, top + 0.105, 0.27), { shade: 0.7, wear: 1 });
    p.add('cream', box(0.09, 0.045, 0.004).translate(-w * 0.28 + k * 0.23, top + 0.11, 0.403), { shade: 0.65 });
  } else {
    p.add('steel', rod(0.075, 0.2, 16).translate(-w * 0.25, top + 0.045, 0.25), { shade: 0.6 }); p.add('brass', rod(0.045, 0.17, 14).translate(-w * 0.05, top + 0.045, 0.3));
    p.add('castGrey', ring(0.11, 0.05, 0.07, 22).rotateX(PI / 2).translate(w * 0.24, top + 0.08, 0.28), { shade: 0.6, wear: 1 });
  }
  // Strip light on a hood, warm and low.
  p.add('hullBlack', box(w, 0.07, 0.3, 0.01).translate(0, h - 0.05, 0.17));
  p.lens(box(w * 0.82, 0.018, 0.05).translate(0, h - 0.092, 0.24), 0xffd09a, 1.35);
  return p;
}

/** One tool by itself, hanging from its origin, for another room's board. */
export function hangingTool(kind: string, length: number, v = 0) {
  const t = new Part();
  TOOLS[kind](t, length, v);
  return t;
}

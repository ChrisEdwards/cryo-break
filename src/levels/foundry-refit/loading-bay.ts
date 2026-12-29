import { Matrix4 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { rime } from '../kit/ice';
import { cases, cradles, loading, tugAt } from './layout';
import { film, folded } from './orbital';

const { PI } = Math;
const ink = 0xe6ddbd;
function print(p: Part, text: string, size: number, x: number, y: number, z: number, color = ink) {
  p.decal({ kind: 'stencil', text, size, color, worn: 0.09 }, x, y, z);
}

// A detachable blanket over the bus. The docking collar stays exposed for handling.
function payload(p: Part) {
  p.add('goldDull', box(2.18, 0.81, 1.02, 0.13).translate(0, 0.63, 1.19));
  for (const s of [-1, 1]) {
    p.then((b, matrix) => {
      const foil = b.derive('dispatch-film', 'steel', film);
      for (const face of [
        folded(1.05, 0.77, 81 + s, 0.08).translate(s * 0.524, 0.63, 1.715),
        folded(1, 0.73, 13 + s, 0.08)
          .rotateY((s * PI) / 2)
          .translate(s * 1.1, 0.63, 1.18),
      ])
        b.geo(foil, face.applyMatrix4(matrix), { nativeUV: true, castShadow: false });
    });
    p.add('railSteel', box(0.064, 0.85, 1.1).translate(s * 0.93, 0.64, 1.2));
    p.add('foundryOrange', box(0.15, 0.15, 0.19, 0.02).translate(s * 0.93, 0.3, 1.73));
  }
  p.add(
    'stainless',
    turn(
      [
        [0, 0],
        [0.31, 0],
        [0.31, 0.08],
        [0.28, 0.11],
        [0.25, 0.11],
        [0.24, 0.06],
        [0, 0.06],
      ],
      32,
    )
      .rotateX(PI / 2)
      .translate(0.32, 0.64, 1.74),
  );
  p.add(
    'charcoal',
    rod(0.214, 0.035, 24)
      .rotateX(PI / 2)
      .translate(0.32, 0.64, 1.81),
  );
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    p.add(
      'brass',
      rod(0.016, 0.03, 6)
        .rotateX(PI / 2)
        .translate(0.32 + 0.266 * Math.cos(a), 0.64 + 0.266 * Math.sin(a), 1.852),
    );
  }
}

function cradle(id: number) {
  const p = new Part();
  const loaded = id === 34 || id === 37 || id === 40;
  // Solid end cheeks screen the space between the stacks from both tunnel mouths.
  for (const s of [-1, 1]) {
    p.add('hullBlack', box(0.09, 1.26, 3.72, 0.028).translate(s * 1.27, 0.65, 0), { slide: true });
    // Pressed sheet: swages between the frames, so a side is never one flat slab.
    for (let k = -11; k <= 11; k++) if (k % 6) p.add('charcoal', box(0.046, 0.93, 0.085, 0.018).translate(s * 1.318, 0.65, k * 0.153), { shade: 0.8 + ((k * 7 + id) % 5) * 0.07 });
    for (const z of [-1.8, 0, 1.8]) {
      p.add('railSteel', box(0.15, 1.27, 0.16, 0.022).translate(s * 1.301, 0.65, z));
      for (const y of [0.17, 1.12])
        p.add(
          'stainless',
          rod(0.042, 0.044, 6)
            .rotateZ(PI / 2)
            .translate(s * 1.38, y, z),
        );
    }
    for (const z of [-0.91, 0.91]) {
      p.add(
        'railSteel',
        box(0.054, 0.106, 1.94)
          .rotateX(s * Math.sign(z) * 0.51)
          .translate(s * 1.35, 0.64, z),
      );
      for (const y of [0.083, 1.21]) {
        p.add('railSteel', box(0.067, 0.124, 1.69).translate(s * 1.34, y, z));
        for (const offset of [-0.59, 0.59])
          p.add(
            'stainless',
            rod(0.032, 0.036, 6)
              .rotateZ(PI / 2)
              .translate(s * 1.376, y, z + offset),
          );
      }
      
    }
    p.add('castGrey', box(0.063, 0.32, 0.49, 0.023).translate(s * 1.38, 0.65, 0));
    p.decal({ kind: 'stencil', text: String(id), size: 0.174, color: ink }, s * 1.413, 0.65, 0, (s * PI) / 2);
  }
  for (const y of [0.105, 1.2]) {
    p.add('hullBlack', box(2.61, 0.16, 3.72, 0.025).translate(0, y, 0));
    p.add('railSteel', box(2.74, 0.155, 0.11, 0.014).translate(0, y, 1.85));
    for (const x of [-1.29, 1.29]) p.add('castGrey', box(0.18, 0.184, 0.19, 0.025).translate(x, y, 1.81));
  }
  for (const x of [-1.284, 1.284]) {
    for (const y of [0.29, 1.01]) {
      p.add('steel', box(0.154, 0.154, 0.042).translate(x, y, 1.895));
      p.add(
        'stainless',
        rod(0.032, 0.022, 6)
          .rotateX(PI / 2)
          .translate(x, y, 1.921),
      );
    }
    p.add(
      'railSteel',
      box(0.083, 1.23, 0.071)
        .rotateZ(x * 0.412)
        .translate(x * 0.706, 0.65, 1.828),
    );
  }
  if (loaded) payload(p);
  else {
    p.add(id % 3 ? 'steel' : 'whiteCool', box(2.4, 0.9, 3.47, 0.07).translate(0, 0.65, 0), { slide: true, shade: 0.67 });
    for (let i = -4; i <= 4; i++) p.add('castGrey', box(0.096, 0.75, 0.07, 0.022).translate(i * 0.246, 0.655, 1.74));
  }
  for (const s of [-1, 1]) {
    const x = s * (id % 2 ? 0.78 : 0.89);
    p.add(
      'brass',
      box(0.07, 1.09, 0.039)
        .rotateZ(-0.21 * s)
        .translate(x, 0.655, 1.872),
    );
    p.add('stainless', box(0.12, 0.14, 0.064).translate(x, 0.54, 1.89));
  }
  p.add('red', box(0.172, 0.32, 0.024).rotateZ(0.13).translate(0.82, 0.4, 1.93));
  p.decal({ kind: 'stencil', text: String(id), size: 0.094, color: ink }, 0.82, 0.4, 1.944, 0, 0, 0.13);
  print(p, String(id), 0.132, -0.49, 0.104, 1.907);
  return p;
}

function scale(p: Part) {
  for (let i = 0; i < 4; i++) {
    const q = new Part();
    q.add('rubber', box(9.32, 0.032, 0.31).translate(0, -0.006, 4.495));
    q.add('yellow', box(9, 0.025, 0.14).translate(0, 0.012, 4.447), { slide: true });
    q.add('railSteel', box(9.15, 0.026, 0.066).translate(0, 0.009, 4.579));
    for (let j = -7; j <= 7; j++) q.add('black', rod(0.026, 0.021, 6).translate(j * 0.56, 0.022, 4.45));
    q.add('castGrey', box(0.66, 0.039, 0.66, 0.018).translate(3.98, 0, 3.98));
    q.add('stainless', rod(0.185, 0.033, 16).translate(3.98, 0.016, 3.98));
    q.add('hullBlack', rod(0.118, 0.03, 8).translate(3.98, 0.029, 3.98));
    p.merge(q, 0, 0, 0, (i * PI) / 2);
  }
  const lettering = new Part();
  print(lettering, 'WEIGHBRIDGE', 0.33, 0, 0, 0);
  p.merge(lettering, 0, 0.012, -3.64, PI, -PI / 2);
}

function board() {
  const p = new Part();
  p.add('railSteel', box(2.44, 1.64, 0.086, 0.036));
  p.add('black', box(2.36, 1.55, 0.041).translate(0, 0, 0.05));
  print(p, 'DISPATCH', 0.238, 0, 0.528, 0.071);
  ['WEATHER', 'SURVEY', 'RELAY'].forEach((name, i) => {
    const y = 0.12 - i * 0.325;
    p.add('steel', box(2.25, 0.028, 0.024).translate(0, y + 0.17, 0.077));
    print(p, name, 0.174, -0.32, y, 0.071);
    print(p, String(34 + i), 0.17, 0.68, y, 0.071, 0xffbe55);
    p.lens(
      rod(0.031, 0.024)
        .rotateX(PI / 2)
        .translate(1, y, 0.08),
      0xffb449,
      1.4,
    );
  });
  return p;
}

// The jib pivots on the leading corner of the rack, with its hook parked above the clear lane.
function jib(p: Part) {
  const q = new Part();
  q.add('foundryOrange', rod(0.228, 3.55, 24).translate(0, 1.79, 0));
  for (const y of [0.18, 0.42, 2.69, 3.4]) {
    q.add('castGrey', rod(0.305, 0.15, 24).translate(0, y, 0));
    q.add('railSteel', rod(0.322, 0.038, 24).translate(0, y + 0.054, 0));
  }
  q.add('foundryOrange', box(3.18, 0.347, 0.17, 0.023).translate(-1.59, 3.39, 0));
  for (const y of [3.193, 3.584]) q.add('foundryOrange', box(3.18, 0.06, 0.31).translate(-1.59, y, 0));
  for (let i = 1; i <= 6; i++) q.add('foundryOrange', box(0.05, 0.32, 0.28).translate(-0.49 * i, 3.39, 0));
  q.add('foundryOrange', box(1.38, 0.16, 0.19).rotateZ(-0.388).translate(-0.67, 2.93, 0));
  q.add(
    'rubber',
    tube(
      [
        [0.24, 0.2, -0.1],
        [0.24, 3.51, -0.1],
        [0.09, 3.681, -0.1],
        [-1.04, 3.67, -0.1],
        [-2.36, 3.34, -0.16],
        [-2.76, 3.37, -0.19],
        [-2.76, 3.02, 0],
      ],
      0.034,
    ),
  );
  q.add('yellow', box(0.48, 0.32, 0.46, 0.07).translate(-2.74, 3.073, 0));
  for (const s of [-1, 1]) {
    q.add(
      'railSteel',
      rod(0.127, 0.09, 16)
        .rotateX(PI / 2)
        .translate(-2.74, 3.07, s * 0.23),
    );
    q.add(
      'black',
      rod(0.069, 0.07)
        .rotateX(PI / 2)
        .translate(-2.74, 3.07, s * 0.27),
    );
    q.add('steel', rod(0.019, 0.41, 8).translate(-2.74 + s * 0.073, 2.747, 0));
  }
  q.add('brass', box(0.24, 0.16, 0.16, 0.039).translate(-2.74, 2.56, 0));
  q.add(
    'railSteel',
    tube(
      [
        [-2.74, 2.54, 0],
        [-2.74, 2.44, 0],
        [-2.83, 2.34, 0],
        [-2.81, 2.26, 0],
        [-2.72, 2.22, 0],
        [-2.62, 2.27, 0],
        [-2.6, 2.35, 0],
      ],
      0.038,
    ),
  );
  for (const y of [0.2, 2.65, 3.4])
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5;
      q.add('stainless', rod(0.025, 0.048, 6).translate(0.269 * Math.cos(a), y + 0.091, 0.269 * Math.sin(a)));
    }
  for (const x of [-0.39, -1.34, -2.29, -3.05])
    for (const y of [3.31, 3.48])
      q.add(
        'stainless',
        rod(0.027, 0.043, 6)
          .rotateX(PI / 2)
          .translate(x, y, -0.096),
      );
  q.add(
    'black',
    tube(
      [
        [0, 0.15, -0.31],
        [0, 0.6, -0.31],
        [0, 0.94, -0.27],
        [0, 3.39, -0.27],
        [-0.09, 3.65, -0.19],
        [-0.37, 3.67, -0.08],
      ],
      0.032,
    ),
  );
  const dial = new Part();
  dial.add('charcoal', box(0.56, 0.83, 0.24, 0.054).translate(0, 1.49, -0.24));
  dial.add(
    'stainless',
    rod(0.251, 0.086, 32)
      .rotateX(PI / 2)
      .translate(0, 1.56, -0.38),
  );
  dial.decal({ kind: 'dial', unit: 't', w: 0.44, max: 20, at: 0 }, 0, 1.56, -0.424, PI);
  dial.decal({ kind: 'stencil', text: 'WEIGHBRIDGE', size: 0.061, color: ink }, 0, 1.195, -0.361, PI);
  q.merge(dial, 0, 0, 0, PI / 2);
  q.add('castGrey', rod(0.36, 0.2, 16).translate(0, 0.105, 0));
  for (const z of [-0.19, 0.19])
    q.add(
      'railSteel',
      tube(
        [
          [-0.28, 0.23, z],
          [-0.28, 0.95, z],
          [-0.2, 1.14, z],
        ],
        0.025,
      ),
    );
  p.merge(q, 5.12, 0, -4.08);
}

/** A transit case: ribbed lid, latches, corner castings. Local origin on its base, front to +z. */
function transitCase(p: Part, w: number, h: number, d: number, x: number, y: number, z: number, yaw: number, id: number) {
  const q = new Part(), lid = h * 0.68;
  q.add('sageDark', box(w, h, d, 0.03).translate(0, h / 2, 0), { wear: 0.8, shade: 0.72 });
  q.add('hullBlack', box(w + 0.024, 0.035, d + 0.024, 0.008).translate(0, lid, 0));
  for (let k = 0; k < 4; k++) q.add('sageDark', box(0.07, h * 0.94, d + 0.035, 0.014).translate((k - 1.5) * w * 0.27, h / 2, 0), { shade: 0.6 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) for (const sy of [0.06, h - 0.06]) q.add('castGrey', box(0.13, 0.12, 0.13, 0.02).translate(sx * (w / 2 - 0.04), sy, sz * (d / 2 - 0.04)));
    q.add('steel', box(0.09, 0.17, 0.045, 0.01).translate(sx * w * 0.135, lid, d / 2 + 0.028));
    q.add('rubber', tube([[sx * (w / 2 + 0.01), h * 0.5, -0.13], [sx * (w / 2 + 0.06), h * 0.45, -0.1], [sx * (w / 2 + 0.06), h * 0.45, 0.1], [sx * (w / 2 + 0.01), h * 0.5, 0.13]], 0.016));
  }
  q.decal({ kind: 'stencil', text: String(id), size: 0.11, color: ink, worn: 0.3 }, -w * 0.3, h * 0.38, d / 2 + 0.021);
  p.merge(q, x, y, z, yaw);
}
function pallet(p: Part, x: number, z: number, yaw: number) {
  const q = new Part();
  for (let k = -4; k <= 4; k++) q.add('brass', box(0.21, 0.028, 1.22, 0.006).translate(k * 0.24, 0.146, 0), { shade: 0.42 + ((k * 5) % 3) * 0.05 });
  for (const dz of [-0.52, 0, 0.52]) q.add('hullBlack', box(2.1, 0.12, 0.12, 0.008).translate(0, 0.07, dz));
  p.merge(q, x, 0, z, yaw);
}
const across = (r: number, w: number, seg = 20) => rod(r, w, seg).translate(0, -w / 2, 0).rotateZ(PI / 2);
/** A battery tug with a flat bed, left on charge with cases still strapped on. Front to +z, 3.1 by 1.35 m. */
function tug(p: Part) {
  // Chassis: a channel each side, cross members you can see under, bed, bumpers.
  for (const s of [-1, 1]) {
    p.add('hullBlack', box(0.09, 0.17, 2.9, 0.012).translate(s * 0.45, 0.37, 0));
    for (const z of [-0.98, 0.92]) {
      p.add('rubber', across(0.262, 0.2, 28).translate(s * 0.55, 0.262, z));
      p.add('castGrey', across(0.15, 0.022, 18).translate(s * 0.657, 0.262, z), { shade: 0.8 });
      p.add('steel', across(0.055, 0.05, 10).translate(s * 0.672, 0.262, z));
      for (let k = 0; k < 5; k++) p.add('stainless', across(0.013, 0.02, 6).translate(s * 0.673, 0.262 + 0.1 * Math.sin(k * 1.2566), z + 0.1 * Math.cos(k * 1.2566)));
      // Arched guards
      p.add('foundryOrange', tube(Array.from({ length: 11 }, (_, k): [number, number, number] => [s * 0.55, 0.27 + 0.33 * Math.sin(k * PI / 10), z + 0.33 * Math.cos(k * PI / 10)]), 0.022, 6), { wear: 1 });
    }
    p.add('foundryOrange', box(0.05, 0.13, 1.18, 0.012).translate(s * 0.655, 0.52, -0.03), { wear: 1 });
  }
  for (const z of [-1.3, -0.55, 0.35, 1.3]) p.add('steel', box(0.86, 0.09, 0.07).translate(0, 0.37, z), { shade: 0.6 });
  for (const z of [-0.98, 0.92]) p.add('steel', across(0.045, 1.1, 10).translate(0, 0.262, z));
  p.add('hullBlack', box(1.3, 0.05, 1.86, 0.01).translate(0, 0.62, -0.58));
  for (let k = 0; k < 6; k++) p.add('brass', box(0.198, 0.026, 1.8, 0.005).translate((k - 2.5) * 0.206, 0.657, -0.58), { shade: 0.36 + (k * 3 % 4) * 0.035 });
  for (const z of [-1.5, 1.5]) {
    p.add('rubber', box(1.28, 0.2, 0.09, 0.03).translate(0, 0.41, z));
    p.decal({ kind: 'hazard', w: 1.1, h: 0.1 }, 0, 0.555, z * 1.012, z > 0 ? 0 : PI);
  }
  // Battery box and cowl, dash, seat.
  p.add('foundryOrange', box(1.2, 0.46, 0.58, 0.05).translate(0, 0.72, 1.16), { wear: 1 });
  p.add('hullBlack', box(0.74, 0.22, 0.03, 0.01).translate(0, 0.72, 1.455));
  for (let k = -3; k <= 3; k++) p.add('steel', box(0.72, 0.014, 0.022).rotateX(0.5).translate(0, 0.72 + k * 0.029, 1.472));
  for (const s of [-1, 1]) {
    p.add('castGrey', rod(0.088, 0.06, 18).rotateX(PI / 2).translate(s * 0.47, 0.77, 1.43));
    p.add('stainless', rod(0.066, 0.012, 18).rotateX(PI / 2).translate(s * 0.47, 0.77, 1.487), { shade: 0.5 });
    p.add('steel', box(0.035, 0.03, 0.17, 0.008).translate(s * 0.33, 0.96, 1.16));
  }
  p.add('hullBlack', box(1.16, 0.4, 0.05, 0.014).rotateX(-0.28).translate(0, 1.04, 0.86));
  p.decal({ kind: 'dial', unit: 'V', w: 0.15, max: 48, at: 0 }, -0.27, 1.07, 0.822, PI, -0.28);
  p.add('steel', rod(0.022, 0.52, 10).rotateX(-0.5).translate(0.24, 0.86, 0.86));
  p.add('rubber', tube(Array.from({ length: 21 }, (_, k): [number, number, number] => [0.24 + 0.165 * Math.cos(k * PI / 10), 1.32 + 0.08 * Math.sin(k * PI / 10), 0.605 + 0.145 * Math.sin(k * PI / 10)]), 0.016, 7));
  p.add('steel', box(0.31, 0.014, 0.03).translate(0.24, 1.32, 0.605));
  p.add('hullBlack', box(0.52, 0.16, 0.42, 0.03).translate(0.24, 0.73, 0.32));
  p.add('charcoal', box(0.48, 0.09, 0.42, 0.04).translate(0.24, 0.85, 0.32));
  p.add('charcoal', box(0.48, 0.4, 0.08, 0.035).rotateX(-0.12).translate(0.24, 1.1, 0.11));
  // Load: two cases under ratchet straps, and a beacon that no longer turns.
  transitCase(p, 1.14, 0.62, 0.74, 0, 0.67, -0.5, 0.03, 47);
  transitCase(p, 0.92, 0.46, 0.52, -0.05, 0.67, -1.18, -0.05, 48);
  for (const [z, h, w] of [[-0.66, 1.31, 0.6], [-0.32, 1.31, 0.6], [-1.2, 1.15, 0.52]] as const)
    p.add('brass', tube([[-0.66, 0.6, z], [-w, h - 0.03, z], [-w + 0.05, h, z], [w - 0.05, h, z], [w, h - 0.03, z], [0.66, 0.6, z]], 0.016, 5), { shade: 0.8 });
  p.add('steel', rod(0.018, 0.5, 8).translate(-0.52, 0.95, 0.98));
  p.lens(rod(0.055, 0.09, 14).translate(-0.52, 1.45, 0.98), 0xff8a1e, 0.35);
  p.add('hullBlack', rod(0.062, 0.02, 14).translate(-0.52, 1.54, 0.98));
  // Tow pin
  p.add('steel', box(0.15, 0.05, 0.24, 0.01).translate(0, 0.33, -1.62));
  p.add('castGrey', rod(0.03, 0.17, 10).translate(0, 0.28, -1.68));
}

/** Portal beams under a pressed deck. The bay's own ribs leave 4 m of bare plate between them. */
function overhead(p: Part) {
  for (let k = -3; k <= 3; k++) {
    const z = k * 2.14 + 0.1;
    p.add('hullBlack', box(16.6, 0.2, 0.06).translate(0, 3.87, z));
    p.add('steel', box(16.6, 0.03, 0.24, 0.006).translate(0, 3.765, z), { shade: 0.6 });
    for (const x of [-6, -2.2, 2.2, 6]) p.add('steel', box(0.03, 0.18, 0.2).translate(x, 3.86, z), { shade: 0.7 });
  }
  for (const [x, r, paint] of [[-6.9, 0.13, 'steel'], [-6.5, 0.075, 'railSteel'], [6.7, 0.16, 'hullBlack'], [-1.95, 0.055, 'red']] as const) {
    p.add(paint, rod(r, 15.4, 12).translate(0, -7.7, 0).rotateX(PI / 2).translate(x, 3.6 - r * 0.2, 0), { shade: 0.8 });
    for (let k = -3; k <= 3; k++) p.add('railSteel', rod(r + 0.028, 0.09, 12).translate(0, -0.045, 0).rotateX(PI / 2).translate(x, 3.6 - r * 0.2, k * 2.14 + 0.45));
  }
}
/** Slotted drains across the road, before the plate and after it. */
function drains(p: Part) {
  for (const z of [-5.35, 5.35]) {
    p.add('black', box(9.2, 0.04, 0.3, 0).translate(0, -0.012, z));
    for (const dz of [-0.17, 0.17]) p.add('railSteel', box(9.3, 0.026, 0.045, 0.006).translate(0, 0.004, z + dz));
    for (let k = -57; k <= 57; k++) p.add('steel', box(0.045, 0.02, 0.29, 0).translate(k * 0.08, 0.005, z), { shade: 0.72 });
  }
}

export function loadingBay(b: LevelBuilder) {
  const p = new Part();
  overhead(p);
  drains(p);
  for (const [i, { at: [x, , z], yaw }] of cases.entries()) {
    const dx = x - loading.x, dz = z - loading.z, turn = (u: number, v: number): [number, number] => [dx + u * Math.cos(yaw) + v * Math.sin(yaw), dz - u * Math.sin(yaw) + v * Math.cos(yaw)];
    pallet(p, dx, dz, yaw);
    const [ax, az] = turn(-0.43, 0), [bx, bz] = turn(0.62, 0.05), [cx, cz] = turn(-0.36, -0.06);
    transitCase(p, 1.12, 0.72, 0.92, ax, 0.16, az, yaw + 0.02, 41 + i * 3);
    transitCase(p, 0.76, 0.56, 0.8, bx, 0.16, bz, yaw - 0.06, 42 + i * 3);
    transitCase(p, 0.94, 0.42, 0.66, cx, 0.88, cz, yaw + 0.1, 43 + i * 3);
  }
  {
    const q = new Part(), x = tugAt[0] - loading.x, z = tugAt[2] - loading.z;
    tug(q);
    p.merge(q, x, 0, z, 0);
    // Its charger on the wall, one lamp still trying.
    p.add('charcoal', box(0.2, 0.62, 0.46, 0.03).translate(-8.3, 1.46, z + 0.72));
    p.lens(box(0.02, 0.04, 0.1).translate(-8.19, 1.63, z + 0.72), 0xffa030, 1.6);
    p.decal({ kind: 'stencil', text: '48 V', size: 0.09, color: ink }, -8.19, 1.4, z + 0.72, PI / 2);
    p.add('rubber', tube([[-8.24, 1.17, z + 0.72], [-8.22, 0.5, z + 0.74], [-8.12, 0.05, z + 0.85], [-7.9, 0.03, z + 1.25], [-7.78, 0.05, z + 1.5], [-7.72, 0.4, z + 1.45], [x - 0.6, 0.72, z + 1.2]], 0.026, 8));
  }
  // A caged bulkhead over the tug and one over the cases: neither corner gets anything from the road's own lamps.
  for (const [z, power] of [[4.55, 9], [-5.4, 7]] as const) {
    p.add('castGrey', box(0.1, 0.24, 0.6, 0.03).translate(-8.4, 3.05, z));
    p.lens(box(0.05, 0.13, 0.48, 0.02).translate(-8.33, 3.05, z), 0xffe2bd, 1.7);
    for (let k = -2; k <= 2; k++) p.add('steel', box(0.03, 0.17, 0.014).translate(-8.29, 3.05, z + k * 0.1));
    p.lamp(-6.7, 2.75, z, 0xffdfb8, power, 5);
  }
  // Frost where the cold floor meets steel nobody has moved for years.
  for (const [i, [x, , z]] of cradles.entries()) {
    const side = Math.sign(x - loading.x), cx = x - loading.x - side * 1.9, cz = z - loading.z;
    if (i) rime(p, [cx, 0.012, cz - 1.25], [cx, 0.012, cz + (i % 2 ? 0.2 : 1.25)], { r: 0.028, seed: 60 + i, needles: 0, cover: 0.7 });
  }
  p.decal({ kind: 'stencil', text: 'DISPATCH', size: 0.92, color: 0x23262a, worn: 0.35 }, -8.36, 2.55, 5.55, PI / 2);
  for (const [i, [x, , z]] of cradles.entries()) {
    const side = Math.sign(x - loading.x);
    for (let row = 0; row < 2; row++) {
      // The first rack shares its skid with the jib. Recess the bins behind the kingpost.
      const inset = i === 0 ? 0.93 : 0;
      const m = new Matrix4().makeRotationY((-side * PI) / 2).setPosition(x - loading.x + inset / 2, row * 1.3, z - loading.z);
      p.mergeAt(cradle(31 + 2 * i + row), m.multiply(new Matrix4().makeScale(1, 1, 1 - inset / 3.84)));
    }
  }
  p.merge(board(), -4.57, 1.64, -2.4, PI / 2);
  jib(p);
  scale(p);
  // A transverse bank lights the scale. Two raking strips pick out the manifest and the blanket.
  for (const [x, z, power] of [
    [0.51, -5.34, 40],
    [3.12, -0.9, 62],
    [-3, -2.5, 43],
    [0.48, 4.82, 39],
  ]) {
    const q = new Part();
    q.add('castGrey', box(1.86, 0.25, 0.64, 0.044).translate(0, 3.85, 0));
    q.add('black', box(1.75, 0.068, 0.56).translate(0, 3.7, 0));
    for (const dz of [-0.131, 0.131]) q.lens(box(1.58, 0.04, 0.188).translate(0, 3.65, dz), 0xf5f5ff, 1.8);
    for (let j = -4; j <= 4; j++) q.add('steel', box(0.025, 0.056, 0.55).translate(j * 0.19, 3.626, 0));
    q.lamp(0, 3.14, 0, x > 0 ? 0xffd6ac : 0xffdeba, power * 0.25, 7);
    p.merge(q, x, 0, z, Math.abs(x) > 1 ? PI / 2 : 0);
  }
  for (const x of [-1.31, -0.62]) p.add('steel', box(0.059, 0.18, 15).translate(x, 3.73, 0));
  for (let j = -18; j <= 18; j++) p.add('castGrey', box(0.69, 0.05, 0.08).translate(-0.964, 3.662, j * 0.4));
  for (const x of [-1.15, -0.95, -0.8])
    p.add(
      'rubber',
      rod(0.071, 15)
        .translate(0, -7.5, 0)
        .rotateX(PI / 2)
        .translate(x, 3.76, 0),
    );
  // The amber guide lamp belongs to the outgoing jamb, above the low guard.
  p.add('castGrey', box(0.32, 0.58, 0.31, 0.04).translate(-2.64, 2.14, 8.61));
  p.lens(box(0.154, 0.39, 0.125, 0.032).translate(-2.64, 2.14, 8.42), 0xff931e, 2.8);
  p.lamp(-2.31, 1.99, 7.5, 0xff9c3c, 13, 6.5);
  // Splice plates and horizontal kick guards on the flared end walls.
  for (const end of [-1, 1])
    for (const side of [-1, 1]) {
      const q = new Part();
      q.add('hullBlack', box(6.28, 0.83, 0.096).translate(0, 0.42, 0));
      for (const y of [0.23, 0.81, 3.51]) q.add('railSteel', box(6.27, 0.078, 0.148).translate(0, y, 0));
      for (const x of [-2.89, 0.13, 2.89]) {
        q.add('hullBlack', box(0.29, 3.94, 0.26).translate(x, 2, 0));
        q.add('castGrey', box(0.36, 1.14, 0.31, 0.04).translate(x, 0.58, 0));
        for (const y of [1.25, 3.24]) q.add('steel', box(0.34, 0.16, 0.32).translate(x, y, 0));
      }
      p.merge(q, side * 5.4, 0, end * (end > 0 ? 8.05 : 8.25), side * end * Math.atan2(end > 0 ? 1.1 : 1.5, 6.2));
    }
  for (const side of [-1, 1]) {
    p.add('hullBlack', box(0.23, 0.17, 15).translate(side * 3.94, 3.82, 0));
    p.add('steel', box(0.33, 0.054, 15).translate(side * 3.94, 3.716, 0));
  }
  p.place(b, [loading.x, loading.y, loading.z], 0, { shadow: false });
}

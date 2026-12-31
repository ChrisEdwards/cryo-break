import { hoodIron, labFittings, labPost } from './lab-lining';
import { MeshStandardMaterial } from 'three';
import { glint } from '../kit/glints';
import { inspectionScale, terminal, screenYaw, wingRack, clearance } from './inspection-layout';
import type { LevelBuilder, V3 } from '../../game/level';
import { hash, Part } from '../kit/paint';
import { box, Faces, rod, tube, turn, plate } from '../kit/shape';
import { deck, floorPlan } from '../kit/floor';
import { runs, type Opening } from '../kit/run';
import { backing, shadowShell } from '../kit/casting';
import { labShade, labWall } from './lab-wall';
import { labRoom } from './lab-room';
import { bench, last } from './layout';
const { PI } = Math;

function solar(w: number, d: number) {
  const p = new Part();
  p.add('aluminium', box(w, 0.075, d, 0.015));
  for (let j = 0; j < 12; j++)
    for (let k = 0; k < 4; k++)
      p.add('ink', box(w / 12 - 0.012, 0.034, d / 4 - 0.011, 0.002).translate((w * (j - 5.5)) / 12, 0.05, (d * (k - 1.5)) / 4), {
        shade: 0.63 + 0.12 * ((k + j) % 3),
      });
  for (const s of [-1, 1]) p.add('gold', box(0.032, 0.082, d).translate((s * w) / 2, 0, 0));
  return p;
}

// The service order, paper and tag are carried by the inspection scene.
export function lastBay(b: LevelBuilder, openings: Opening[]) {
  Object.assign(
    b.data.zones.find((z) => z.id === 'last')!,
    { amb: 0.62, sky: 0xe3ecff, ground: 0xdce4f6, exposure: 1.32, fogDensity: 0 },
  );
  const room = { outline: last, floor: -3, roof: 7, openings };
  backing(b, room);
  shadowShell(b, room);
  deck(
    b,
    floorPlan(b, {
      name: 'service-resin',
      outline: last,
      levels: [-3],
      base: 'epoxy',
      colors: { epoxy: 0xe0e1ea },
      // Use the physical grate below. A deck drain also paints dark tread inside it.
      stain: (x, z) => -0.55 * Math.max(0, Math.min(1, (1.73 - Math.abs(x + 64)) * 3, (1.31 - Math.abs(z + 117)) * 4)),
      flecks: 0.24,
      finish(m) {
        // Mirror the ray into the plane of the hood. Its joints belong to
        // the ring, never to the azimuth of the eye (undefined underfoot).
        const base = m.onBeforeCompile,
          key = m.customProgramCacheKey();
        m.customProgramCacheKey = () => key + ' inspection ring, lived in';
        m.onBeforeCompile = (shader, renderer) => {
          base.call(m, shader, renderer);
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
            vec3 eye=normalize(cameraPosition-vDeckW);
            vec2 offset=vDeckW.xz+vec2(64.,117.);
            vec2 hit=offset-eye.xz*5.76/max(.035,eye.y);
            float radius=length(hit);
            // Foreshorten the radial blur along the view at grazing angles.
            // The tangential component stays sharp, even across the room.
            vec2 radial=hit/max(radius,2.);
            float slope=dot(radial,eye.xz)/max(.035,eye.y);
            float blur=.78*sqrt(1.+slope*slope);
            float delta=abs(radius-4.52)/blur;
            float arc=exp2(-delta*delta);
            float tail=exp2(-.19*delta*delta);
            float joint=abs(sin(12.*atan(hit.y,radius<1.?1.:hit.x)));
            float seam=1.-.22*(1.-smoothstep(.0,.45,joint))*smoothstep(2.,4.,radius);
            outgoingLight+=vec3(.55,.56,.62)*(.82*arc+.22*tail)*seam;
            vec2 footprint=abs(mat2(.887,-.462,.462,.887)*offset)/${inspectionScale};
            float shade=1.-smoothstep(.1,.88,length(max(footprint-vec2(.88,.61),vec2(0.))));
            float contact=1.-smoothstep(.04,.24,length(footprint-vec2(1.125,.788)));
            outgoingLight*=1.-.52*shade-.42*contact;
            ${labShade}
            #include <opaque_fragment>`,
          );
        };
      },
      wet: { reach: 40, film: 0.75, even: 1, rough: 0.21, sky: 0xdde1ee },
    }),
    last,
    -3,
  );
  const p = new Part();
  // Space the cladding independently of the collision facets. Both arc
  // endpoints are the original jambs, so the door widths stay exact.
  const panels = (a: number, b: number) => {
    const n = Math.round(((((b - a) * PI) / 180) * 10.5) / 2.4);
    return Array.from({ length: n + 1 }, (_, i) => bench(a + ((b - a) * i) / n));
  };
  const short = panels(62, 135),
    outline = [...short, ...panels(165, 398)];
  const gaps = openings.map((o) => ({ ...o, edge: o.edge === last.length - 1 ? outline.length - 1 : short.length - 1 }));
  for (const r of runs(outline, { openings: gaps })) {
    const q = new Part(),
      w = r.length,
      low = r.gaps[0]?.top ?? -3;
    q.add('chalk', box(w + 0.035, 7 - low, 0.064).translate(w / 2, (low + 7) / 2, -0.116));
    const n = Math.max(1, Math.round(w / 2.4)),
      width = w / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * width;
      for (const [y0, y1] of [
        [low, -1.94],
        [Math.max(low, -1.94), 2.48],
        [Math.max(low, 2.48), 7],
      ]) {
        if (y1 <= y0) continue;
        const wide = width - (r.gaps.length ? 0.018 : 0.066),
          paint = y1 < -1.9 ? 'chalk' : (r.edge + i) % 3 ? 'pearlCool' : 'pearl',
          own = 1 + 0.05 * (hash(r.edge, i, y0) - 0.5);
        q.add(paint, box(wide, y1 - y0 - 0.019, 0.112, 0.005, { border: 0.27 }).translate(x, (y0 + y1) / 2, -0.021), { slide: true, shade: 0.8 });
        // The ring lights a band at head height. Above it the wall falls away, and the foot is in the furniture's shade.
        const tone = (y: number) => own * (y1 < -1.9 ? 1.28 : 1) * (y < 0.5 ? 0.66 + 0.46 * Math.min(1, (y + 3) / 3) ** 0.7 : 1.12 - 0.62 * ((y - 0.5) / 6.5) ** 0.8);
        const face = new Faces(), cuts = y1 - y0 > 2 ? 4 : 2, u = hash(r.edge, i, 1) * 9, v = hash(y0, r.edge) * 9;
        for (let k = 0; k < cuts; k++) {
          const a = y0 + 0.012 + ((y1 - y0 - 0.024) * k) / cuts, c = y0 + 0.012 + ((y1 - y0 - 0.024) * (k + 1)) / cuts, l = x - wide / 2 + 0.004, m = x + wide / 2 - 0.004;
          face.flat([l, a, 0.0485], [m, a, 0.0485], [m, c, 0.0485], [l, c, 0.0485], [[u, v + a], [u + wide, v + a], [u + wide, v + c], [u, v + c]], [tone(a), tone(a), tone(c), tone(c)]);
        }
        q.add(paint, face.build());
        const luck = hash(r.edge, i, y0, 5);
        // Cover strips. The bare joints were 2 cm wide and broke into dashes across the room.
        if (y1 < 6.9) q.add('aluminiumDark', box(wide, 0.05, 0.02, 0.004).translate(x, y1, 0.052), { shade: 0.9 });
        if (!r.gaps.length && y1 < -1.9) q.decal({ kind: 'scuff', w: 1.5, h: 0.5, seed: r.edge % 3, strength: 0.6 }, x + (luck - 0.5) * 0.6, -2.25, 0.0485);
        if (!r.gaps.length && y0 > -2 && y1 < 3 && luck > 0.45) q.decal({ kind: 'leak', w: 0.5, h: 1.7, seed: r.edge % 3, strength: 0.4 }, x + (luck - 0.72) * 2.4, 1.55, 0.0485);
        for (const sign of [-1, 1])
          for (const y of [y0 + 0.096, y1 - 0.096])
            q.add(
              'steelDark',
              rod(0.021, 0.012, 8)
                .rotateX(PI / 2)
                .translate(x + sign * (width / 2 - 0.103), y, 0.049),
            );
      }
      if (!r.gaps.length) q.add('aluminiumDark', box(0.06, 7 - low, 0.022, 0.004).translate(x - width / 2, (low + 7) / 2, 0.056), { shade: 0.8 });
      if (!r.gaps.length) {
        q.add('rubber', box(width - 0.027, 0.315, 0.113, 0.029).translate(x, -2.683, 0.098));
        q.add('aluminiumDark', box(width - 0.018, 0.106, 0.114).translate(x, -2.941, 0.074));
      }
    }
    // Channel posts stand over the joints; between them the wall works for a living. Keep the doorway returns clear.
    if (!r.gaps.length && r.edge !== short.length && r.edge !== 0) labPost(q, 0.012);
    if (!r.gaps.length) labFittings(b, q, r.edge, w, r.matrix);
    q.place(b, r.matrix, 0, { shadow: false });
  }
  p.add(
    'pearlCool',
    plate(last, 0.06)
      .rotateX(PI / 2)
      .translate(0, 6.97, 0),
  );
  // The casing occludes the direct lamps above the ring. Return some of
  // the floor's cool fill to the ceiling between the radial ribs.
  p.wash(0xdceaff, 0.52, 20.2, 20.2, -65, 6.892, -115, 0, PI / 2);
  for (let j = 0; j < 20; j++) {
    const a = (j * PI) / 10;
    p.add(
      'hullBlack',
      box(9.85, 0.155, 0.105, 0.009)
        .rotateY(a)
        .translate(-65 + 5.36 * Math.cos(a), 6.844, -115 - 5.36 * Math.sin(a)),
      { shade: 1.25, wear: 0.6 },
    );
  }
  p.add('pearlCool', rod(0.56, 0.24, 36).translate(-65, 6.69, -115));
  clearance(b);
  // Suspended diffuser with a continuous black baffle between each pair of lenses.
  for (const [r, y, h] of [
    [5.32, 2.87, 0.83],
    [5.15, 3.7, 0.134],
    [0.708, 3.81, 3.16],
  ]) {
    p.add('pearlCool', rod(r, h, 112, 0.027).translate(-64, y, -117));
    for (const dy of [0.045, h - 0.045]) p.add('aluminiumDark', rod(r + 0.015, 0.025, 112).translate(-64, y + dy, -117));
  }
  // A powder-coated baffle has no clear coat. Give it its own matt
  // underside so the inspection floods cannot put stars in it.
  const baffle = b.derive(
    'inspection-baffle',
    'steel',
    () =>
      new MeshStandardMaterial({
        color: 0x9b9da3,
        roughness: 1,
        metalness: 0,
      }),
  );
  b.geo(baffle, rod(4.13, 0.096, 112, 0.016).translate(-64, 2.795, -117), { castShadow: false });
  for (const r of [4.075, 4.228, 4.842, 5.22]) {
    p.add(
      'aluminiumDark',
      turn(
        [
          [r, 2.79],
          [r + 0.039, 2.79],
          [r + 0.039, 2.876],
          [r, 2.876],
        ],
        128,
      ).translate(-64, 0, -117),
    );
  }
  hoodIron(p, -64, -117);
  const arc = PI / 12;
  for (let j = 0; j < 24; j++) {
    const a = j * arc;
    const segment = (r: number, R: number, y: number, h: number, gap: number) =>
      turn(
        [
          [r, y],
          [R, y],
          [R, y + h],
          [r, y + h],
          [r, y],
        ],
        6,
        { from: a + gap, arc: arc - gap * 2 },
      ).translate(-64, 0, -117);
    p.add('pearlCool', segment(5.315, 5.357, 3.006, 0.55, 0.004));
    p.add('chalk', segment(4.135, 5.287, 2.804, 0.083, 0.0001));
    // One tube of the twenty-four has gone, and its cover with it.
    const dead = j === 23;
    if (dead) p.add('black', segment(4.266, 4.784, 2.778, 0.04, 0.006), { shade: 1.6 }); else p.lens(segment(4.266, 4.784, 2.764, 0.062, 0.006), 0xf7f8ff, 0.81);
    p.add('aluminiumDark', turn([[4.24, 2.752], [4.81, 2.752], [4.81, 2.8], [4.24, 2.8], [4.24, 2.752]], 1, { from: a - 0.004, arc: 0.008 }).translate(-64, 0, -117), { shade: 0.7 });
    const point = (a: number, r: number, y: number): V3 => [-64 + Math.cos(a) * r, y, -117 - Math.sin(a) * r];
    if (!dead) glint(p, point(a + 0.01, 4.52, 2.76), point(a + arc - 0.01, 4.52, 2.76), 0xf7f6ff, 38);
    // Stop the near ring light before the locker doors. Otherwise SPARK casts a disc over the strip-lit bank.
    if (j % 6 === 1) p.lamp(...point(a, 4.51, 1.61), 0xf3f7ff, 19, j === 19 ? 5.3 : 14);
    if (j === 15 || j === 22) {
      const [x, y, z] = point(a + arc / 2, 4.52, 2.23);
      b.lamp([x, y, z], 0xfffaf3, j === 15 ? 154 : 97, 9, {
        spot: { dir: [(-64 - x) / 6, -0.62, (-117 - z) / 6], angle: 0.425, len: 9, beam: 0 },
      });
    }
    p.add('steelDark', segment(4.55, 4.676, -2.996, 0.005, 0.002));
    for (let i = 0; i < 11; i++)
      p.add(
        'inkPad',
        turn(
          [
            [4.562, 0],
            [4.664, 0],
            [4.664, 0.003],
            [4.562, 0.003],
            [4.562, 0],
          ],
          1,
          { from: a + ((i + 0.18) * arc) / 11, arc: (arc * 0.41) / 11 },
        ).translate(-64, -2.991, -117),
      );
  }
  for (const [where, yaw, hasScreen] of [
    [terminal, screenYaw, true],
    [[-68.22, -3, -122.5], 0.13, false],
  ] as const) {
    const q = new Part();
    q.add('aluminiumDark', box(1.47, 0.939, 0.694, 0.032).translate(0, 0.649, 0));
    q.add('rubber', box(1.513, 0.051, 0.753, 0.012).translate(0, 1.138, 0));
    for (const x of [-0.615, 0.615])
      for (const z of [-0.24, 0.24]) {
        q.add(
          'rubber',
          rod(0.092, 0.072, 16)
            .rotateZ(PI / 2)
            .translate(x + 0.036, 0.094, z),
        );
        q.add('steel', box(0.092, 0.099, 0.13).translate(x, 0.158, z));
      }
    for (let i = 0; i < 6; i++) {
      const y = 0.279 + i * 0.149;
      q.add('pearlCool', box(1.364, 0.137, 0.04, 0.008).translate(0, y, 0.351));
      q.add('steelDark', box(1.262, 0.041, 0.056, 0.006).translate(0, y + 0.033, 0.39));
      q.add('aluminium', box(1.28, 0.02, 0.058, 0.005).translate(0, y + 0.049, 0.408));
    }
    if (hasScreen) {
      q.add('aluminium', box(0.973, 0.68, 0.127, 0.033).translate(-0.82, 1.87, 0));
      q.add('rubber', box(0.927, 0.634, 0.025, 0.012).translate(-0.82, 1.87, 0.063));
      for (const [x, y] of [
        [0, 1.2],
        [0, 1.454],
        [-0.367, 1.82],
      ])
        q.add(
          'steelDark',
          rod(0.076, 0.198, 16)
            .rotateX(PI / 2)
            .translate(x, y, -0.099),
        );
      for (const z of [-0.049, 0.049])
        q.add(
          'aluminium',
          tube(
            [
              [0, 1.149, z],
              [0, 1.478, z],
              [-0.368, 1.836, z],
            ],
            0.034,
          ),
        );
      wireLead(q);
    }
    p.merge(q, ...where, yaw);
  }
  const rack = new Part();
  rack.merge(solar(2.556, 1.253), 0, 1.476, 0, 0, 1.22);
  for (const x of [-1.003, 1.003]) {
    rack.add('steelDark', box(0.084, 0.075, 0.898).translate(x, 0.212, 0));
    for (const z of [-0.33, 0.33]) {
      rack.add(
        'rubber',
        rod(0.093, 0.083)
          .rotateZ(PI / 2)
          .translate(x + 0.042, 0.094, z),
      );
      rack.add(
        'aluminium',
        tube(
          [
            [x, 0.193, z],
            [x, 1.303, -0.078],
          ],
          0.041,
        ),
      );
    }
  }
  rack.add('steel', box(2.082, 0.069, 0.081).translate(0, 0.225, 0));
  p.merge(rack, ...wingRack, -0.18);
  // Inspection lights on the tool chest and wing stand rake the harness from opposite sides.
  for (const [x, z, target] of [
    [-59.83, -115.46, -1],
    [-68.22, -122.5, 1],
  ]) {
    p.add('steelDark', rod(0.034, 0.84).translate(x, -1.86, z));
    p.add('aluminium', box(0.53, 0.175, 0.162, 0.026).translate(x, -1.037, z), { shadow: false });
    p.lens(box(0.465, 0.109, 0.014).translate(x, -1.041, z + 0.085), 0xfffbf4, 0.48);
    p.lamp(x + target * 0.22, -1.055, z + 0.19, 0xfff3dd, 4, 4.2);
  }
  p.place(b, [0, 0, 0]);
  labWall(b);
  labRoom(b);
}
function wireLead(q: Part) {
  q.add(
    'rubber',
    tube(
      [
        [-0.641, 1.777, -0.071],
        [-0.558, 1.477, -0.176],
        [-0.208, 1.322, -0.176],
        [0, 1.373, -0.108],
        [0.15, 1.168, -0.113],
      ],
      0.014,
    ),
  );
}

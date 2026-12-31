import { Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { laneDeck } from './lane-deck';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, rod, plate, tube, turn, type G, type V2, type V3 } from '../kit/shape';
import { runs, WALL_FACE } from '../kit/run';
import { fringe } from '../kit/ice';
import { FRAME_POST, frameStations } from '../kit/foundry';
import { stations } from './chassis';
import { patternLoft } from './pattern-loft';
import { patternBay } from './pattern-bay';
import * as L from './layout';

const { PI, cos, sin } = Math;
type Wood = (g: G) => void;

// Cut the whole pattern from a laminated blank. The same growth rings
// continue round corners, including across the end of each strip.
/** `varnish`: the pattern shop's red, worn off wherever it was slung, walked into or drawn from the sand. */
function maple(varnish = false) {
  const m = new MeshStandardMaterial({ color: varnish ? 0x9a6a3a : 0x8e6334, roughness: varnish ? 0.62 : 0.81 });
  if (varnish) m.customProgramCacheKey = () => 'pattern-red';
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 blank;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nblank=position;');
    s.fragmentShader =
      'varying vec3 blank;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 float lam=blank.y/0.052;
 float stripe=fwidth(lam);
 float fade=1.-smoothstep(.35,1.,stripe);
 float lot=fract(sin(floor(lam)*73.13)*1324.);
 float seam=1.-smoothstep(.012,.028+stripe*.48,abs(fract(lam+.5)-.5));
 float drift=.004*sin(blank.x*9.+blank.z*2.)+.001*sin(34.*blank.x+blank.y);
 float ring=length(vec2(blank.z*.75+drift,blank.y+.06*sin(blank.x*.9)))*690.;
 float grain=sin(ring+1.8*sin(ring*.21))*(1.-smoothstep(.8,3.,fwidth(ring)));
 diffuseColor.rgb*=1.+fade*((lot-.5)*.61-.48*seam)+.112*grain;
 ${varnish ? `
 #define H3(p) fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453)
 float wear=0.;
 for(int o=0;o<3;o++){ vec3 q=blank*(3.1*pow(2.7,float(o))), c=floor(q), f=fract(q); f=f*f*(3.-2.*f);
  float a=mix(mix(mix(H3(c),H3(c+vec3(1,0,0)),f.x),mix(H3(c+vec3(0,1,0)),H3(c+vec3(1,1,0)),f.x),f.y),
   mix(mix(H3(c+vec3(0,0,1)),H3(c+vec3(1,0,1)),f.x),mix(H3(c+vec3(0,1,1)),H3(c+vec3(1,1,1)),f.x),f.y),f.z);
  wear+=a*(o==0?.5:o==1?.3:.2); }
 float bare=smoothstep(.63,.665,wear);
 vec3 lac=vec3(.155,.02,.012)*(.8+.5*wear)*(1.-.3*fade*seam);
 diffuseColor.rgb=mix(lac,diffuseColor.rgb*.8,bare);` : ''}
 `,
      );
  };
  return m;
}
function large(p: Part, wood: Wood, i: number) {
  if (i === 0) {
    for (const z of [-0.8, 0.8]) {
      p.add('hullBlack', box(1.94, 0.22, 0.95, 0.045).translate(0, 0.12, z));
      for (const x of [-0.45, 0.45]) {
        p.add('charcoal', box(0.12, 0.48, 0.91).translate(0.45 + x, 0.27, z));
        p.add(
          'railSteel',
          rod(0.054, 0.12, 6)
            .rotateZ(Math.PI / 2)
            .translate(0.47 + x, 0.32, z),
        );
      }
    }
  } else {
    for (const y of [0.12, 0.91]) p.add('hullBlack', box(1.96, 0.16, 2.97, 0.028).translate(0, y, 0));
    for (const x of [-0.89, 0.89]) {
      for (const z of [-1.36, 0, 1.36]) {
        p.add('hullBlack', box(0.18, 0.87, 0.2).translate(x, 0.46, z));
        for (const y of [0.23, 0.77])
          p.add(
            'cutSteel',
            rod(0.048, 0.042, 6)
              .rotateZ((-Math.sign(x) * PI) / 2)
              .translate(x * 1.09, y, z),
          );
      }
      for (const z of [-0.68, 0.68])
        p.add(
          'railSteel',
          box(0.08, 0.1, 1.42)
            .rotateX(Math.sign(z) * 0.45)
            .translate(x, 0.52, z),
        );
    }
  }
  if (i % 3 === 1) {
    const wheel = (g: G) => wood(g.rotateZ(PI / 2).translate(0.2, 2.21, 0));
    wheel(
      turn(
        [
          [0.32, 0],
          [1.07, 0],
          [1.1, 0.03],
          [1.1, 0.37],
          [1.07, 0.4],
          [0.53, 0.4],
          [0.51, 0.47],
          [0.32, 0.47],
          [0.32, 0],
        ],
        48,
      ),
    );
    for (let k = 0; k < 22; k++) {
      const a = (k * PI) / 11;
      wheel(box(0.21, 0.43, 0.174, 0.022).translate(1.13, 0.2, 0).rotateY(a));
      p.add(
        'leather',
        rod(0.036, 0.025, 9)
          .rotateZ(PI / 2)
          .translate(-0.185, 2.21 + 0.92 * cos(a), 0.92 * sin(a)),
      );
    }
    for (const z of [-0.73, 0.73]) {
      p.add('hullBlack', box(0.56, 0.4, 0.19).translate(0, 1.15, z));
      p.add('railSteel', box(0.16, 0.08, 0.83).translate(-0.21, 2.21, z));
    }
  } else if (i % 3 === 2) {
    const bend = Array.from({ length: 15 }, (_, k): V3 => [0.32, 1.28 + 1.21 * sin((k * PI) / 28), 0.36 - 1.21 * cos((k * PI) / 28)]);
    wood(tube(bend, 0.52, 24));
    for (const a of [0, 0.52, 1.05, PI / 2]) {
      const band = (g: G) => g.rotateX(a).translate(0.32, 1.28 + 1.21 * sin(a), 0.36 - 1.21 * cos(a));
      p.add('hullBlack', band(rod(0.536, 0.068, 24)));
      if (a === 0 || a === PI / 2) {
        const end = a === 0 ? -0.29 : 0.08;
        wood(
          band(
            turn(
              [
                [0, end],
                [0.68, end],
                [0.68, end + 0.21],
                [0.51, end + 0.21],
                [0.51, end + 0.3],
                [0, end + 0.3],
              ],
              28,
            ),
          ),
        );
        for (let k = 0; k < 10; k++)
          p.add('leather', band(rod(0.035, 0.235, 8).translate(0.6 * cos((k * PI) / 5), end - 0.012, 0.6 * sin((k * PI) / 5))));
      }
    }
    p.add('steel', box(0.28, 1.01, 0.19).translate(0.32, 1.49, 0.37));
  } else
    for (const z of [-0.8, 0.8]) {
      const point = (k: number, w: number): V2 => [
        0.45 - 1.54 * (1 - cos(k * 0.044)) + w * cos(k * 0.044),
        0.22 + (3.35 + w) * sin(k * 0.044),
      ];
      const steps = Array.from({ length: 27 }, (_, k) => k);
      wood(
        plate([...steps.map((k) => point(k, 0.24)), ...steps.reverse().map((k) => point(k, -0.24))], 0.72, {
          c: 0.03,
          back: true,
        }).translate(0, 0, z + 0.36),
      );
      for (const k of [2, 12, 23]) {
        const [x, y] = point(k, 0);
        p.add(
          'hullBlack',
          box(0.54, 0.109, 0.78)
            .rotateZ(k * 0.044)
            .translate(x, y, z),
        );
      }
      for (const k of [3, 7, 10, 15, 18, 21, 25])
        p.add(
          'leather',
          rod(0.043, 0.74, 9)
            .rotateX(PI / 2)
            .translate(...point(k, 0), z - 0.37),
        );
    }
}

function bench(p: Part, wood: Wood, fixture: Part) {
  wood(box(2.66, 0.105, 0.81, 0.017).translate(0, 3.94, 0.47));
  for (const x of [-1.02, 1.02]) {
    p.add('steel', box(0.58, 0.9, 0.7, 0.025).translate(x, 3.45, 0.46));
    for (let k = 0; k < 5; k++) {
      const y = 3.13 + k * 0.162;
      p.add('castGrey', box(0.52, 0.148, 0.048).translate(x, y, 0.82));
      p.add('railSteel', box(0.23, 0.03, 0.058).translate(x, y, 0.865));
    }
  }
  // Cast vice, jaws, slide and tommy bar.
  p.add('steel', rod(0.136, 0.105).translate(-0.86, 4, 0.76));
  for (const z of [0.76, 0.94]) {
    p.add('castGrey', box(0.3, 0.17, 0.112, 0.025).translate(-0.86, 4.153, z));
    p.add('cutSteel', box(0.313, 0.035, 0.102).translate(-0.86, 4.24, z));
  }
  p.add(
    'steel',
    rod(0.052, 0.34)
      .rotateX(PI / 2)
      .translate(-0.86, 4.106, 0.742),
  );
  p.add('railSteel', rod(0.013, 0.32).rotateZ(0.32).translate(-0.82, 3.98, 1.052));
  // Plane and curls
  p.add('steel', box(0.31, 0.052, 0.107).translate(0.46, 4.021, 0.59));
  p.add('cutSteel', box(0.04, 0.123, 0.085).rotateZ(0.59).translate(0.48, 4.08, 0.59));
  wood(rod(0.031, 0.067).translate(0.57, 4.04, 0.59));
  wood(box(0.045, 0.112, 0.054).rotateZ(0.36).translate(0.35, 4.08, 0.59));
  for (let j = 0; j < 14; j++)
    wood(
      tube(
        Array.from({ length: 12 }, (_, k): V3 => [0.024 * cos(k * 0.7), 0.024 * sin(k * 0.7), 0.004 * k]),
        0.004,
        4,
      )
        .rotateY(j * 2)
        .translate(0.05 + 0.27 * cos(j * 4), 4.02, 0.57 + 0.18 * sin(j)),
    );
  p.add('steel', box(2.23, 0.08, 0.096).translate(0, 4.68, 0.13));
  for (let k = 0; k < 13; k++) {
    const x = (k - 6) * 0.154;
    wood(rod(0.036, 0.18 + (k % 3) * 0.03).translate(x, 4.7, 0.169));
    p.add('cutSteel', box(0.024 + 0.006 * k, 0.25, 0.019, 0.003).translate(x, 4.56, 0.17));
  }
  wood(rod(0.245, 0.065, 22).translate(0.43, 3.53, 1.29));
  for (let j = 0; j < 4; j++)
    p.add(
      'steel',
      rod(0.025, 0.55, 8)
        .translate(0.154 * cos((j * PI) / 2), 3, 0.154 * sin((j * PI) / 2))
        .translate(0.43, 0, 1.29),
    );
  fixture.add(
    'steel',
    tube(
      [
        [0, 5.36, 0],
        [0, 5.36, 0.61],
        [0, 5.28, 0.71],
        [0, 5.18, 0.71],
      ],
      0.032,
    ),
  );
  fixture.add(
    'hullBlack',
    turn(
      [
        [0, 0],
        [0.185, 0],
        [0.183, 0.032],
        [0.074, 0.141],
        [0, 0.141],
      ],
      18,
    ).translate(0, 5.09, 0.71),
  );
  fixture.lens(rod(0.144, 0.047).translate(0, 5.055, 0.71), 0xffbf73, 2.1);
  fixture.lamp(0, 4.92, 0.98, 0xff9c32, 14, 3.9);
}

/** The hull frames that border the loft, its doorway's two jambs included. The lining draws them; here they stop you. */
export function loftPosts() {
  const inLoft = (i: number) =>
    L.loft.some(([x, z]) => {
      const [u, v] = L.repairOutline[i % L.repairOutline.length];
      return Math.hypot(x - u, z - v) < 0.001;
    });
  return runs(L.repairOutline)
    .filter((r) => inLoft(r.edge) || inLoft(r.edge + 1))
    .flatMap((r) =>
      frameStations(r)
        .filter(
          (x) =>
            L.loft.some(([u, v]) => {
              const [px, , pz] = r.at(x, 0, -WALL_FACE);
              return Math.hypot(px - u, pz - v) < 0.02;
            }) ||
            (inLoft(r.edge) && inLoft(r.edge + 1)),
        )
        .map((x) => ({ at: r.at(x, 0, (FRAME_POST.from + FRAME_POST.to) / 2), run: r })),
    );
}

/** Wedges under it, and two screwed ties to the wall. */
function tieBack(p: Part, kind: number) {
  const y = kind === 0 ? 2.6 : 2.35, x0 = kind === 0 ? -0.35 : 0.5;
  for (const z of [-0.8, 0.8]) {
    p.add('steelDark', box(0.03, 0.3, 0.2, 0.004).translate(1.36, y + 0.3, z));
    p.add('railSteel', tube([[x0, y, z], [1.36, y + 0.3, z]], 0.014, 6), { shade: 0.6 });
    p.add('foundryAmber', rod(0.032, 0.26, 6).rotateZ(-PI / 2 + Math.atan2(0.3, 1.36 - x0)).translate((x0 + 1.36) / 2, y + 0.15, z), { shade: 0.7 });
    for (const s of [-1, 1])
      p.add('storeTimber', plate(s < 0 ? [[0, 0], [0.26, 0], [0.26, 0.13], [0, 0.015]] : [[0, 0], [0.26, 0], [0.26, 0.015], [0, 0.13]], 0.13, { back: true, c: 0.004 }).translate(s < 0 ? -1.22 : 0.98, 0.01, z + 0.065), { shade: 0.75 });
  }
}

/** The hoist rail over the row: nothing here moves by hand. */
function hoistRail(b: LevelBuilder) {
  const p = new Part(), r = (a: number) => 58 + L.widthAt(a) - 2.35, y = 7.25;
  for (let a = 172; a < 214; a += 3) {
    const [x, z] = L.repair(a, r(a)), [u, w] = L.repair(a + 3, r(a + 3)), l = Math.hypot(u - x, w - z), yaw = -Math.atan2(w - z, u - x);
    for (const [dy, wide] of [[0.12, 0.2], [-0.12, 0.2]] as const) p.add('craneOrange', box(l + 0.02, 0.03, wide, 0.004).rotateY(yaw).translate((x + u) / 2, y + dy, (z + w) / 2), { shade: 0.75, wear: 1.5 });
    p.add('craneOrange', box(l + 0.02, 0.22, 0.025, 0.003).rotateY(yaw).translate((x + u) / 2, y, (z + w) / 2), { shade: 0.65, wear: 1.3 });
    if ((a - 172) % 6 === 0) {
      const [wx, wz] = L.repair(a, 58 + L.widthAt(a) + 0.02);
      p.add('steelDark', tube([[x, y + 0.17, z], [wx, y + 0.17, wz]], 0.05, 8));
      p.add('steelDark', tube([[x, y + 0.2, z], [wx, y + 1.0, wz]], 0.028, 6));
    }
  }
  const [x, z] = L.repair(195.5, r(195.5)), q = new Part();
  q.add('hullBlack', box(0.5, 0.34, 0.3, 0.03).translate(0, -0.34, 0));
  q.add('craneOrange', box(0.36, 0.42, 0.42, 0.03).translate(0, -0.62, 0), { shade: 0.75 });
  for (const s of [-1, 1]) q.add('castSteel', rod(0.075, 0.05, 18).rotateX(PI / 2).translate(s * 0.15, -0.06, 0.06), { shade: 0.7 });
  q.add('railSteel', tube([[0, -0.8, 0], [0, -1.62, 0]], 0.02, 6), { shade: 0.6 });
  q.add('castDark', tube([[0, -1.6, 0], [0, -1.74, 0], [0.09, -1.84, 0], [0.07, -1.97, 0], [-0.05, -1.99, 0], [-0.11, -1.89, 0]], 0.033, 8));
  q.add('railSteel', tube([[0.12, -0.78, 0.12], [0.13, -2.5, 0.13], [0.2, -2.56, 0.13], [0.2, -0.78, 0.12]], 0.009, 5), { shade: 0.55 });
  p.merge(q, x, y, z, (-195.5 * PI) / 180 + PI / 2);
  // What the raised deck is, read from the way in: a board on the wall over the foot of its ramp.
  const board = new Part();
  board.add('steelDark', box(4.5, 0.98, 0.05, 0.01));
  board.add('vaultDark', box(4.36, 0.84, 0.03, 0.006).translate(0, 0, 0.026), { shade: 0.8, wear: 1 });
  board.decal({ kind: 'stencil', text: 'PATTERN STORE', size: 0.44, color: 0xf0e4c4, worn: 0.16 }, 0, 0, 0.046);
  for (const s of [-1, 1]) board.add('steelDark', tube([[s * 1.8, 0.4, -0.72], [s * 1.8, 0.4, 0.0]], 0.03, 6));
  for (const s of [-1, 1]) board.add('hullBlack', tube([[s * 1.4, 0.5, 0], [s * 1.4, 0.68, 0.1], [s * 1.4, 0.68, 0.42]], 0.018, 6));
  board.add('hullBlack', box(3.2, 0.08, 0.16, 0.02).translate(0, 0.68, 0.46));
  board.lens(box(3.06, 0.03, 0.08).translate(0, 0.63, 0.46), 0xffe9cc, 1.8);
  const away = 58 + L.widthAt(167) - 0.95;
  p.merge(board, ...L.feet(L.repair(167, away), 4.9), -PI / 2 - (167 * PI) / 180);
  p.place(b, [0, 0, 0], 0, { shadow: false });
}

export function patterns(b: LevelBuilder) {
  laneDeck(b, [...stations]);
  hoistRail(b);
  for (const {
    at: [x, , z],
    run,
  } of loftPosts())
    b.physics.addStaticBox(
      new Vector3(x, 6, z),
      new Vector3(FRAME_POST.width / 2, 3, (FRAME_POST.to - FRAME_POST.from) / 2),
      new Quaternion().setFromRotationMatrix(run.matrix),
    );
  const mat = b.derive('pattern-maple', 'steel', () => maple()),
    red = b.derive('pattern-red', 'steel', () => maple(true));
  const blank =
    (m: Matrix4, paint = mat): Wood =>
    (g) =>
      b.geo(paint, g.applyMatrix4(m), { castShadow: false, ownRoom: true });
  for (const [i, a] of stations.entries()) {
    const pos = L.feet(L.repair(a, 58 + L.widthAt(a) - 1.6), 3);
    const matrix = new Matrix4().makeRotationY((-a * PI) / 180).setPosition(...pos);
    const p = new Part();
    const kind = (i + 2) % 3;
    large(p, blank(matrix, kind === 1 ? mat : red), kind);
    tieBack(p, kind);
    p.place(b, matrix);
  }
  for (const r of runs(L.loft).slice(1, 7)) {
    const p = new Part(),
      w = r.length;
    if (r.edge === 3) {
      const m = new Matrix4().makeScale(1.29, 1.18, 1.13).setPosition(w / 2, -0.54, 0);
      b.physics.addStaticBox(
        new Vector3(...r.at(w / 2, 3.59, 0.54)),
        new Vector3(1.7, 0.59, 0.46),
        new Quaternion().setFromRotationMatrix(r.matrix),
      );
      // The shade and bent arm cast a bird silhouette up the wall from their own bulb.
      const fixture = new Part();
      bench(p, blank(r.matrix.clone().multiply(m)), fixture);
      p.place(b, r.matrix.clone().multiply(m));
      fixture.place(b, r.matrix.clone().multiply(m), 0, { shadow: false });
      continue;
    }
    const start = 0.14 + (r.edge === 2 || r.edge === 4 ? 0.38 : 0);
    b.physics.addStaticBox(
      new Vector3(...r.at(w / 2, 4.98, 0.29)),
      new Vector3(w / 2 - start + 0.06, 1.98, 0.29),
      new Quaternion().setFromRotationMatrix(r.matrix),
    );
    for (let k = 0; k <= 3; k++) {
      const x = start + ((w - 2 * start) * k) / 3;
      p.add('hullBlack', box(0.085, 3.96, 0.095).translate(x, 4.98, 0.525));
      p.add('castGrey', box(0.16, 0.17, 0.21).translate(x, 3.085, 0.51));
    }
    const span = (w - 2 * start) / 3;
    if (r.edge === 5) {
      patternBay(b, r, span);
      p.add('hullBlack', box(0.87, 0.04, 0.082).translate(w / 2, 5.0, 0.51));
      p.lens(box(0.8, 0.014, 0.055).translate(w / 2, 4.977, 0.51), 0xffedda, 0.47);
      p.lamp(w / 2, 4.91, 0.82, 0xffecd6, 0.47, 1.65);
    }
    if (r.edge === 6) {
      const x = w / 2 + span - 0.35;
      p.add('hullBlack', rod(0.109, 0.048, 16).translate(x, 5.56, 0.445));
      p.lens(rod(0.084, 0.016, 16).translate(x, 5.547, 0.445), 0xffe9cd, 0.71);
      // Its reach (1.4 times the distance) ends above the wet floor, or the floor mirrors a white patch.
      p.lamp(x, 5.31, 0.99, 0xffe4c8, 2.2, 1.62, {
        spot: { dir: [-sin(r.yaw) * 0.68, -0.73, -cos(r.yaw) * 0.68], angle: 0.81, len: 2.1, beam: 0 },
      });
    }
    if (r.edge === 1) {
      const x = w / 2 + span;
      for (const side of [-1, 1]) {
        p.add('hullBlack', box(0.213, 0.061, 0.103).translate(x + 0.318 * side, 5.57, 0.457));
        p.lens(box(0.179, 0.014, 0.081).translate(x + 0.318 * side, 5.534, 0.457), 0xfff2e1, 0.62);
      }
      p.lamp(x, 5.22, 1.04, 0xffe5cf, 1.9, 1.56, {
        spot: { dir: [-sin(r.yaw) * 0.68, -0.73, -cos(r.yaw) * 0.68], angle: 0.89, len: 2.2, beam: 0 },
      });
      p.add('hullBlack', box(0.052, 3.72, 0.439).translate(w - start, 4.969, 0.264));
    }
    patternLoft(b, r, span);
    p.add('hullBlack', box(w - 2 * start + 0.12, 0.074, 0.52).translate(w / 2, 6.8, 0.273), { frost: 0.46 });
    p.add('charcoal', box(w - 2 * start + 0.13, 0.055, 0.052).translate(w / 2, 6.834, 0.53));
    fringe(p, [start, 6.8, 0.54], [w - start, 6.8, 0.54], { density: 10, cover: 0.66, max: 0.155, seed: r.edge });
    if (r.edge <= 2) {
      for (const x of [0.55, w / 2, w - 0.55]) p.add('steel', box(0.14, 0.27, 3.99).translate(x, 7.08, 1.95));
      p.add('hullBlack', box(1.51, 0.135, 0.26).translate(w / 2, 6.9, 1.94));
      p.lens(box(1.36, 0.026, 0.22).translate(w / 2, 6.82, 1.94), 0xe2edff, 1.1);
      p.lamp(w / 2, 5.86, 1.94, 0xd8e6ff, r.edge === 1 ? 11 : 4, 7);
    }
    p.place(b, r.matrix, 0, { shadow: false });
  }
}

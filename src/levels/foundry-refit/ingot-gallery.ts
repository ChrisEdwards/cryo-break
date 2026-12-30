import { checking } from './gallery-checking';
import { coldSaw } from './gallery-saw';
import { galleryTrack, trenchDeck } from './gallery-track';
import { galleryStores } from './gallery-stores';
import { galleryLining } from './gallery-wall';
import { cleared, loaded, stockRun } from './stock-rack';
import { stockFinish } from './stock-finish';
import { shopFlood } from './shop-flood';
import { steelDeck } from './deck-steel';
import { Group } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part } from '../kit/paint';
import { box, rod, tube } from '../kit/shape';
import { deck } from '../kit/floor';
import type { Opening } from '../kit/run';
import { lining } from './lining';
import { CART, trenchCart } from './trench-cart';
import { gallery, ingot, plan, trench } from './layout';
const { PI } = Math;

export function ingotGallery(b: LevelBuilder, gaps: Opening[]) {
  const straightEdge = gallery.findIndex(([x, z]) => x === -24 && z === 8);
  galleryLining(b, () => lining(b, 'gallery', gallery, -3, 14, gaps, 'scorched', 0.4, [
    { edge: straightEdge, along: 10, width: 3.48, bottom: 3.48, top: 7.63 },
  ]));
  const floor = steelDeck(b, {
    name: 'stock-floor',
    wet: { film: 0.84, rough: 0.195, even: 0.32 },
    outline: gallery,
    levels: [-3, 2],
    finish(m) {
      const prepare = m.onBeforeCompile,
        key = m.customProgramCacheKey();
      m.onBeforeCompile = function (s, r) {
        prepare.call(this, s, r);
        s.fragmentShader =
          'vec2 rackShadow;\n' +
          s.fragmentShader.replace(
            'diffuseColor.rgb = albedo;',
            `diffuseColor.rgb = albedo;
 float tileDust = 1.-smoothstep(.55,1.,max(abs(vDeckW.x+34.12)/1.89,abs(vDeckW.z-8.47)/.47)+.27*deckNoise(vDeckW.xz*16.2));
 diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.137,.121,.098),tileDust*.42);
 vec2 stockLocal = vDeckW.xz - vec2(-43., -50.6);
 float stockAngle = atan(stockLocal.x,stockLocal.y);
 float bay=clamp(4.*floor((degrees(stockAngle)+21.)/4.)-19.,-19.,17.);
 float delta = stockAngle - radians(bay);
 vec2 rackSpace = vec2(sin(delta),cos(delta))*length(stockLocal)-vec2(0.,77.);
 float pad = max(abs(rackSpace.x)-.81,abs(rackSpace.y)-1.24);
 float dust = deckNoise(stockLocal*6.8);
 float drift=1.-smoothstep(.03,.37,abs(rackSpace.y+1.16)+.09*(dust-.5));
 float grit=drift*(1.-smoothstep(.53,.77,abs(rackSpace.x)))*step(abs(bay - ${loaded.toFixed(1)}),.1);
 float filmRack=smoothstep(73.,75.4,length(stockLocal))*(.48+.47*deckNoise(stockLocal*1.6));
 rough=mix(rough,.165+.06*dust,filmRack);
 diffuseColor.rgb*=1.+.27*filmRack;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.162,.078,.031),grit*(.36+.42*dust));
 float rackShade=1.-smoothstep(-.19,.36,pad+.11*(dust-.5)+.08*(deckNoise(stockLocal*2.)-.5));
 diffuseColor.rgb*=1.-.62*rackShade;
 rackShadow=vec2(rackShade,dust);
 rough=mix(rough,.73,grit);
`,
          );
        s.fragmentShader = s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `outgoingLight=mix(outgoingLight,vec3(.008,.0068,.006)*(.76+.42*rackShadow.y),rackShadow.x*.83);
           #include <opaque_fragment>`,
        );
      };
      m.customProgramCacheKey = () => key + '-stock';
    },
  });
  deck(b, floor, gallery, 2, 5.25, [plan(trench)]);
  trenchDeck(b, floor);
  const p = new Part(),
    bars = new Group();
  // Static workers discard live geometry.
  if (typeof self === 'undefined' || typeof document !== 'undefined') {
    bars.add(stockRun(stockFinish()));
  }
  for (let a = -19; a <= 19; a += 4) {
    const [x, z] = ingot(a, 77),
      yaw = (a * PI) / 180,
      rack = new Part();
    const detailed = a === loaded || a === cleared;
    rack.add('hullBlack', box(1.86, 0.24, 0.68).translate(0, 7, -1.42));
    rack.lens(box(1.52, 0.046, 0.23).translate(0, 6.857, -1.54), 0xfff4dd, 2.2);
    rack.lamp(0, 5.38, -2.98, 0xfff4e5, detailed ? 68 : 49, 10);
    rack.decal(
      { kind: 'plate', title: 'STOCK   ' + (20 + a), lines: [a === 9 ? 'ISSUED  /  0' : 'SWL  8 T'], w: 0.48, h: 0.095 },
      0,
      2.44,
      -1.17,
      PI,
    );
    p.merge(rack, x, 2, z, yaw);
  }
  for (const a of [-19, -5, 10, 21]) {
    const [x, z] = ingot(a, 75.6),
      [u, v] = ingot(a - 1, 68);
    shopFlood(b, [x, 11.7, z], [u, -2, v], 2370, 0.48, 21, 14);
  }
  rootStock(b, bars);
  galleryTrack(b, p);
  coldSaw(b);
  checking(b);
  galleryStores(b, p);
  pitLadders(b, p);
  for (const radius of [66, 72, 69]) {
    const line = trench.map(({ left, right, y }): V3 => {
      const t = (radius - 66) / 6;
      return [
        left[0] * (1 - t) + right[0] * t,
        radius === 69 ? 10.8 : radius === 66 || radius === 72 ? 1.99 : y + 0.013,
        left[1] * (1 - t) + right[1] * t,
      ];
    });
    if (radius === 69) p.add('foundryOrange', tube(line, 0.18, 8), { frost: 0.09 });
    else {
      const i = ladderBay[radius === 66 ? 'left' : 'right'];
      const start = line[i],
        end = line[i + 1];
      // Stop the lip moulding short of both grabs and return it down the wall.
      for (const [path, tip] of [
        [line.slice(0, i + 1), start],
        [line.slice(i + 1).reverse(), end],
      ] as const) {
        const tail = path.slice(0, -1),
          a = tail[tail.length - 1];
        const x = tip[0] + 0.22 * (a[0] - tip[0]),
          z = tip[2] + 0.22 * (a[2] - tip[2]);
        p.add('rustChip', tube([...tail, [x, 1.99, z], [x, 1.8, z]], 0.054, 8), { frost: 0.09 });
      }
    }
  }
  for (let i = 1; i < trench.length; i++) {
    const a = trench[i - 1],
      c = trench[i];
    for (const side of ['left', 'right'] as const) {
      const [x, z] = a[side],
        dx = c[side][0] - x,
        dz = c[side][1] - z;
      const q = new Part(),
        w = Math.hypot(dx, dz);
      q.add('charcoal', box(w + 0.012, 5.13, 0.04, 0).translate(0, -0.57, 0), { wear: 0.95 });
      q.add('hullBlack', box(0.13, 5.0, 0.15, 0.014).translate(-w / 2, -0.54, 0), { wear: 1 });
      q.add('rubber', box(w, 0.23, 0.1).translate(0, -1.91, 0));
      p.merge(q, x + dx / 2, 0, z + dz / 2, -Math.atan2(dz, dx));
    }
    if (i % 4 === 1) {
      const [x, z] = c.right;
      p.add('steel', box(0.33, 2.97, 0.33).translate((x + c.left[0]) / 2, 12.38, (z + c.left[1]) / 2));
      p.add('hullBlack', box(0.53, 0.47, 19).translate(x, 13.72, z - 4));
    }
  }
  // Services along both walls where the trench is deep: two conduits and a sagging hose, each end turned into the wall.
  const low = trench.filter(({ y }) => y < 0.2);
  for (const side of ['left', 'right'] as const) {
    const other = side === 'left' ? 'right' : 'left';
    const off = (i: number, d: number, y: number): V3 => {
      const a = low[i][side],
        c = low[i][other],
        w = Math.hypot(c[0] - a[0], c[1] - a[1]);
      return [a[0] + ((c[0] - a[0]) * d) / w, y, a[1] + ((c[1] - a[1]) * d) / w];
    };
    const bay = ladderBay[side] - trench.indexOf(low[0]);
    for (const [y, r, paint] of [
      [1.34, 0.045, 'steel'],
      [1.18, 0.03, 'brass'],
      [0.92, 0.055, 'rubber'],
    ] as const) {
      const line: V3[] = [off(0, -0.15, y)];
      for (let i = 0; i < low.length; i++) {
        // Take all three services behind the lining across the ladder bay.
        if (i === bay) {
          line.push(off(i - 1, -0.22, y), off(i + 2, -0.22, y));
          continue;
        }
        if (i === bay + 1) continue;
        line.push(off(i, 0.13, y));
        if (i === bay - 1) continue;
        if (paint !== 'rubber' || i + 1 === low.length) continue;
        const a = off(i, 0.13, y),
          c = off(i + 1, 0.13, y);
        for (const t of [0.25, 0.5, 0.75]) line.push([a[0] + (c[0] - a[0]) * t, y - 0.62 * t * (1 - t), a[2] + (c[2] - a[2]) * t]);
      }
      line.push(off(low.length - 1, -0.15, y));
      p.add(paint, tube(line, r, 9), { shade: paint === 'rubber' ? 0.9 : 0.6 });
    }
    low.forEach((_, i) => {
      if (i === bay || i === bay + 1) return;
      const [x, , z] = off(i, 0.1, 0),
        a = low[i][side];
      p.add(
        'hullBlack',
        box(0.09, 0.62, 0.1, 0.012)
          .rotateY(Math.atan2(a[0] - x, a[1] - z))
          .translate(x, 1.14, z),
        { wear: 1 },
      );
    });
  }
  // The trolley is parked on the level stretch beneath the rack-side lip.
  b.physics_box([-43, -3 + CART.half[1], 20.6], [...CART.half]);
  p.merge(trenchCart(), -43, -3, 20.6);
  const hoist = new Part();
  hoist.add('foundryOrange', box(1.67, 0.82, 1.13, 0.11));
  for (const x of [-0.42, 0.42]) {
    hoist.add(
      'steel',
      tube(
        [
          [x, -0.35, 0],
          [x * 0.45, -2.54, 0],
        ],
        0.042,
      ),
    );
    hoist.add(
      'hullBlack',
      rod(0.31, 0.26)
        .rotateX(PI / 2)
        .translate(x, 0, 0.47),
    );
  }
  hoist.add(
    'steel',
    rod(0.326, 0.36)
      .rotateX(PI / 2)
      .translate(0, -2.62, -0.18),
  );
  hoist.add(
    'cutSteel',
    tube(
      [
        [0, -2.79, 0],
        [0, -3.06, 0],
        [-0.23, -3.31, 0],
        [-0.17, -3.57, 0],
        [0.16, -3.61, 0],
        [0.29, -3.36, 0],
      ],
      0.092,
    ),
  );
  hoist.decal({ kind: 'plate', title: '8 T', w: 0.61, h: 0.22 }, 0, -0.18, -0.57, PI);
  p.merge(hoist, -31, 10.57, 17.34);
  for (const x of [-75, -63.4]) p.add('hullBlack', box(0.36, 3.26, 0.38).translate(x, 3.63, 10.92));
  p.add('charcoal', box(11.85, 0.29, 6.1).translate(-69, 5.17, 13.65));
  p.add('foundryOrange', box(12.14, 0.49, 0.45).translate(-69, 5.25, 16.67));
  p.add('charcoal', box(3, 3, 0.42).translate(-73.5, 3.5, 16.6));
  p.lens(box(3.3, 0.17, 0.28).translate(-68.7, 4.92, 14), 0x6bb9ff, 2.5);
  p.add('foundryOrange', box(0.47, 0.51, 6.1).translate(-63.2, 5.22, 13.68));
  p.lens(box(0.14, 0.16, 4.93).translate(-63.03, 4.88, 13.68), 0x69aaff, 3);
  p.lamp(-63.1, 4.06, 14, 0x95bfff, 39, 14);
  for (const j of [6, 15, 24, 30]) {
    const {
      left: [x, z],
    } = trench[j];
    p.add('hullBlack', box(1.57, 0.21, 0.19).translate(x, 1.59, z + 0.12));
    p.lens(box(1.4, 0.045, 0.13).translate(x, 1.47, z + 0.14), 0xfff4e1, 2.4);
    p.lamp(x, 0.68, z + 2.05, 0xfff0e0, 24, 9);
  }
  p.lamp(-68.7, 4.28, 14, 0x8cbfff, 26, 8);
  for (const x of [-15, -32, -47, -60]) {
    for (const dx of [-0.87, 0.87]) p.add('steel', box(0.09, 5, 0.1).translate(x + dx, 11.5, 8.32));
    p.add('steel', box(2.35, 0.26, 0.47).translate(x, 9, 8.32));
    if (x === -47 || x === -32) {
      const pin = x + (x === -47 ? -0.87 : 0.87);
      p.add('steel', box(0.28, 0.34, 0.09, 0.015).translate(pin, 9, 8.048));
      p.add('rustChip', box(0.15, 0.17, 0.26, 0.009).translate(pin, 9, 8.19));
    }
    p.lens(box(2.14, 0.1, 0.31).translate(x, 8.845, 8.38), 0xf0f6ff, 2.1);
    p.lamp(x, 7.15, 11.2, 0xfffaff, 105, 17);
  }
  p.place(b, [0, 0, 0]);
}
// Centre each ladder between wall stiffeners. The rack-side landing
// is west of the siding buffer, with the through line 2.75 m from the lip.
const ladderBay = { left: 19, right: 12 };
function pitLadders(b: LevelBuilder, p: Part) {
  for (const side of ['left', 'right'] as const) {
    const i = ladderBay[side],
      a = trench[i],
      c = trench[i + 1];
    const yaw = Math.atan2(a[side][1] - c[side][1], c[side][0] - a[side][0]) + (side === 'left' ? 0 : PI);
    const x = (a[side][0] + c[side][0]) / 2 + 0.145 * Math.sin(yaw),
      z = (a[side][1] + c[side][1]) / 2 + 0.145 * Math.cos(yaw);
    const y = (a.y + c.y) / 2;
    b.ladder([x, y, z], [x, 2, z], yaw);
    const q = new Part();
    for (const s of [-1, 1]) {
      const dx = s * 0.52;
      q.add('foundryOrange', box(0.136, 2.37 - y, 0.145, 0.016).translate(dx, (2.37 + y) / 2, -0.036), { wear: 0.63 });
      q.add('castGrey', box(0.178, 0.152, 0.152, 0.017).translate(dx, 2.295, -0.032), { wear: 1 });
      q.add(
        'foundryOrange',
        tube(
          [
            [dx, 2.32, -0.029],
            [dx, 2.865, -0.029],
            [dx + s * 0.044, 2.972, -0.07],
            [dx + s * 0.123, 3.026, -0.171],
            [dx + s * 0.188, 3.01, -0.295],
            [dx + s * 0.21, 2.93, -0.374],
            [dx + s * 0.21, 2.06, -0.374],
          ],
          0.053,
          12,
        ),
        { wear: 0.52 },
      );
      q.add(
        'railSteel',
        tube(
          [
            [dx, 2.43, -0.029],
            [dx, 2.812, -0.029],
          ],
          0.055,
          12,
        ),
        { wear: 1 },
      );
      q.add('hullBlack', box(0.206, 0.077, 0.21, 0.014).translate(dx + s * 0.21, 2.042, -0.374));
      for (const dz of [-0.07, 0.07]) q.add('steel', rod(0.016, 0.015, 6).translate(dx + s * 0.21, 2.08, -0.374 + dz));
    }
    q.add('hullBlack', box(0.79, 0.214, 0.157, 0.019).translate(1.18, 1.663, -0.07));
    q.lens(box(0.62, 0.08, 0.037).translate(1.18, 1.653, 0.024), 0xffdfb0, 2.1);
    q.lamp(1.14, 1.42, 1.16, 0xffdbab, 21, 7);
    p.merge(q, x, 0, z, yaw);
  }
}
function rootStock(b: LevelBuilder, root: Group) {
  root.userData.noShadow = true;
  b.live(root, [-43, 5, 26]);
}

import { galleryLining } from './gallery-wall';
import { cleared, loaded, stockPair } from './stock-rack';
import { stockFinish } from './stock-finish';
import { stack } from './stock-stack';
import { shopFlood } from './shop-flood';
import { steelDeck } from './deck-steel';
import { BoxGeometry, CylinderGeometry, Group, InstancedMesh, MeshStandardMaterial, Object3D, Color } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part, hash } from '../kit/paint';
import { box, rod, tube } from '../kit/shape';
import { deck } from '../kit/floor';
import { quads } from '../shared/blockout-round';
import type { Opening } from '../kit/run';
import { lining } from './lining';
import { CART, trenchCart } from './trench-cart';
import type { strip } from './shell';
import { gallery, ingot, plan, trench } from './layout';
const { PI } = Math;

// One lot per section, with the local end coordinates carried through instancing.
function stock() {
  const m = new MeshStandardMaterial({ metalness: 0.45, roughness: 0.41 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 saw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsaw=position;');
    s.fragmentShader =
      'varying vec3 saw;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 float radius=length(saw.xy-vec2(.71,-1.32));
 float arcs=cos(radius*136.)*(1.-smoothstep(.006,.026,fwidth(radius)));
 float endFace=step(.499,abs(saw.z));
 diffuseColor.rgb*=mix(.22,1.24+.21*arcs+.34*sin(radius*9.),endFace);
 diffuseColor.rgb+=vec3(.17,.15,.13)*endFace;`,
      );
  };
  const root = new Group(),
    pose = new Object3D();
  const lots = [new CylinderGeometry(0.5, 0.5, 1, 24).rotateX(PI / 2), new BoxGeometry()].map((g) => {
    const mesh = new InstancedMesh(g, m, 840);
    mesh.count = 0;
    root.add(mesh);
    return mesh;
  });
  return {
    root,
    add(a: number, x: number, y: number, z: number, w: number, h: number, d: number, k: number, tint: number) {
      const mesh = lots[k];
      pose.position.set(x, y, z);
      pose.rotation.y = a;
      pose.scale.set(w, h, d);
      pose.updateMatrix();
      mesh.setMatrixAt(mesh.count, pose.matrix);
      mesh.setColorAt(mesh.count++, new Color(tint));
    },
  };
}

export function ingotGallery(b: LevelBuilder, gaps: Opening[], surface: ReturnType<typeof strip>) {
  galleryLining(b, () => lining(b, 'gallery', gallery, -3, 14, gaps, 'scorched', 0.4));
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
        s.fragmentShader = 'vec2 rackShadow;\n' + s.fragmentShader.replace(
          'diffuseColor.rgb = albedo;',
          `diffuseColor.rgb = albedo;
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
 float phase=stockAngle*230.;
 float width=max(.001,fwidth(phase));
 float ridge=(1.-smoothstep(.06,.06+width,abs(fract(phase)-.5)))*(1.-smoothstep(.18,.55,width));
 diffuseColor.rgb+=vec3(.16)*ridge*(1.-step(.99,vDeckN.y));`,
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
  b.geo(floor, quads([...surface.top, ...surface.ramps]), { floor: true });
  const p = new Part(),
    bars = stock();
  // Static workers discard live geometry.
  if (typeof self === 'undefined' || typeof document !== 'undefined') bars.root.add(stockPair(stockFinish()));
  for (let a = -19; a <= 19; a += 4) {
    const [x, z] = ingot(a, 77),
      yaw = (a * PI) / 180,
      rack = new Part();
    const detailed = a === loaded || a === cleared;
    if (!detailed)
      for (const u of [-0.74, 0.74]) {
        rack.add('hullBlack', box(0.13, 7, 0.21, 0.025).translate(u, 3.5, 1.09));
        rack.add('railSteel', box(0.082, 7, 0.095).translate(u, 3.5, -1.203), { frost: 0.18 });
        rack.add('steel', box(0.22, 0.16, 2.51).translate(u, 0.09, 0));
      }
    for (let j = 0; j < 6; j++) {
      if (a === cleared || (a === loaded && j < 2)) continue;
      const y = 0.2 + j * 1.12;
      if (a !== loaded || j !== 2) {
        rack.add('foundryOrange', box(1.46, 0.118, 2.33, 0.018).translate(0, y, 0), { wear: 0.86, frost: 0.11 });
        rack.add('rubber', box(1.34, 0.049, 2.21).translate(0, y + 0.08, 0));
      }
      const section = Math.floor(hash(a, j) * 4);
      const base = 2 + y + 0.1045;
      if (section === 0) {
        for (const dx of [-0.44, 0.44])
          for (const side of [-1, 1]) rack.add('railSteel', box(0.083, 0.36, 0.068).translate(dx, y + 0.24, side * 0.994));
      }
      for (const piece of stack(section, hash(a, j, 2))) {
        const { x: dx, z: dz, width, height, length, across, kind } = piece;
        bars.add(
          yaw + (across ? 0 : PI / 2),
          x + dx * Math.cos(yaw) + dz * Math.sin(yaw),
          base + piece.y,
          z - dx * Math.sin(yaw) + dz * Math.cos(yaw),
          width,
          height,
          length,
          kind === 'round' ? 0 : 1,
          kind === 'bearer' ? 0x64472f : [0xcac2b7, 0x97816a, 0x9a9ea1][j % 3],
        );
      }
    }
    rack.add('hullBlack', box(1.86, 0.24, 0.68).translate(0, 7, -1.42));
    rack.lens(box(1.52, 0.046, 0.23).translate(0, 6.857, -1.54), 0xfff4dd, 2.2);
    rack.lamp(0, 5.38, -2.98, 0xfff4e5, detailed ? 68 : 22, 10);
    rack.decal({ kind: 'plate', title: 'STOCK   ' + (20 + a), lines: ['SWL  8 T'], w: 0.48, h: 0.095 }, 0, 2.44, -1.17, PI);
    p.merge(rack, x, 2, z, yaw);
  }
  for (const a of [-19, -5, 10, 21]) {
    const [x, z] = ingot(a, 75.6),
      [u, v] = ingot(a - 1, 68);
    shopFlood(b, [x, 11.7, z], [u, -2, v], 2370, 0.48, 21, 14);
  }
  rootStock(b, bars.root);
  for (const radius of [67.9, 70.1, 66, 72, 69]) {
    const line = trench.map(({ left, right, y }): V3 => {
      const t = (radius - 66) / 6;
      return [
        left[0] * (1 - t) + right[0] * t,
        radius === 69 ? 10.8 : radius === 66 || radius === 72 ? 1.99 : y + 0.013,
        left[1] * (1 - t) + right[1] * t,
      ];
    });
    if (radius === 67.9 || radius === 70.1) {
      // Let into the floor: a dark slot with a worn head just proud of it. A round bar on top read as white pipe.
      const at = (dy: number) => line.map(([x, y, z]): V3 => [x, y + dy, z]);
      p.add('black', tube(at(-0.062), 0.075, 8));
      p.add('cutSteel', tube(at(-0.016), 0.034, 8), { shade: 0.42, wear: 1 });
      continue;
    }
    p.add(radius === 69 ? 'foundryOrange' : 'rustChip', tube(line, radius === 69 ? 0.18 : 0.054, 8), { frost: 0.09 });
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
      q.add('hullBlack', box(0.13, 5.05, 0.15, 0.014).translate(-w / 2, -0.54, 0), { wear: 1 });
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
      const a = low[i][side], c = low[i][other], w = Math.hypot(c[0] - a[0], c[1] - a[1]);
      return [a[0] + ((c[0] - a[0]) * d) / w, y, a[1] + ((c[1] - a[1]) * d) / w];
    };
    for (const [y, r, paint] of [[1.34, 0.045, 'steel'], [1.18, 0.03, 'brass'], [0.92, 0.055, 'rubber']] as const) {
      const line: V3[] = [off(0, -0.15, y)];
      for (let i = 0; i < low.length; i++) {
        line.push(off(i, 0.13, y));
        if (paint !== 'rubber' || i + 1 === low.length) continue;
        const a = off(i, 0.13, y), c = off(i + 1, 0.13, y);
        for (const t of [0.25, 0.5, 0.75]) line.push([a[0] + (c[0] - a[0]) * t, y - 0.62 * t * (1 - t), a[2] + (c[2] - a[2]) * t]);
      }
      line.push(off(low.length - 1, -0.15, y));
      p.add(paint, tube(line, r, 9), { shade: paint === 'rubber' ? 0.9 : 0.6 });
    }
    low.forEach((_, i) => {
      const [x, , z] = off(i, 0.1, 0), a = low[i][side];
      p.add('hullBlack', box(0.09, 0.62, 0.1, 0.012).rotateY(Math.atan2(a[0] - x, a[1] - z)).translate(x, 1.14, z), { wear: 1 });
    });
  }
  // The trolley is parked on the straight bottom of the trench outside the running line.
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
    p.lens(box(2.14, 0.1, 0.31).translate(x, 8.845, 8.38), 0xf0f6ff, 2.1);
    p.lamp(x, 7.15, 11.2, 0xfffaff, 105, 17);
  }
  p.place(b, [0, 0, 0]);
}
function rootStock(b: LevelBuilder, root: Group) {
  root.userData.noShadow = true;
  b.live(root, [-43, 5, 26]);
}

import { wetStreaks, type Streak } from '../../render/materials/wet-streaks';
import { fallenLid } from './quench-lid';
import { steelDeck } from './deck-steel';
import { Float32BufferAttribute, Vector3 } from 'three';
import { buildBeam } from '../../render/lighting';
import { width, centre, railX, crown, fine, side as wall, tide } from './quench-vault';
import type { LevelBuilder, V3 } from '../../game/level';

import { Part, hash } from '../kit/paint';
import { box, Faces, tube } from '../kit/shape';
import { hullFrame } from '../kit/foundry';
import { foundryLamp, foundryFlood } from '../kit/foundry-fittings';
import { quads, type Quad } from '../shared/blockout-round';
import { mouthFloor, mouthHole, MOUTH_SPANS } from './quench-mouth';
import { quenchServices } from './quench-services';
import { channel, datum, feet, MOUTH, plan, WATERLINE, type Rib } from './layout';
import { feedKerb, glazedTiles } from './quench-feed-wall';
import { deck } from '../kit/floor';
import { coldMain, carrier } from './quench-plant';

const { PI } = Math;
// Each cross-section is horizontal. Use the exact diagonal of shell.strip on the climbs.
export function quenchChannel(b: LevelBuilder) {
  Object.assign(
    b.data.zones.find((z) => z.id === 'channel')!,
    { amb: 0.68, exposure: 1.21, sky: 0xdde8ff, ground: 0x8993a1, fog: 0x202c39, fogDensity: 0.0016 },
  );
  const floor = steelDeck(b, {
    name: 'quench-deck',
    film: 0.95,
    wet: { film: 0.91, rough: 0.17 },
    outline: plan(channel),
    levels: [MOUTH.y, -2, 2],
    traffic: [{ path: channel.map((r) => [centre(r), r.left[1]]), width: 3, weight: 1 }],
    finish(m) {
      const prepare = m.onBeforeCompile,
        key = m.customProgramCacheKey();
      m.onBeforeCompile = function (shader, renderer) {
        prepare.call(this, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(
          'diffuseColor.rgb = albedo;',
          `diffuseColor.rgb = albedo;
        // Depressions fill first. Keep their rough, bright meniscus above
        // a darker bed and break the reflection up between cleats.
        float basin = deckNoise(P*.69)*.61 + deckNoise(P*2.3)*.28 + grain*.11;
        float pool = smoothstep(.505,.545,basin)*(1.-smoothstep(1.37,1.52,vDeckW.y));
        diffuseColor.rgb *= 1.-.37*pool;
        diffuseColor.rgb += vec3(.037,.053,.065)*pool*(1.-smoothstep(.54,.57,basin));
        rough = mix(rough,.09,pool);
        n.xy *= 1.-.85*pool;
        float phase = vDeckW.z * 3.45;
        float footprint = max(.001, fwidth(phase));
        float ridge = 1. - smoothstep(.074, .074+footprint, abs(fract(phase)-.5));
        float cleat = ridge * (1.-smoothstep(.18,.59,footprint)) * (1.-step(.99,vDeckN.y));
        float filmRamp = smoothstep(-26.9,-24.,vDeckW.z)*(1.-smoothstep(1.42,1.57,vDeckW.y));
        diffuseColor.rgb *= 1.-.52*filmRamp;
        diffuseColor.rgb += vec3(.19,.188,.18)*cleat*mix(1.,.03+.24*basin*basin,filmRamp);
        rough = mix(mix(rough,.27,cleat),.122,filmRamp);
        n.xy *= 1.-.74*filmRamp;`,
        );
      };
      m.customProgramCacheKey = () => key + '-cleat';
    },
  });
  const top: Quad[] = [],
    shell = new Part(),
    under = new Part(),
    rail = new Part();
  const lamps: Streak[] = [];
  const posts: number[] = [];
  let last = -80;
  for (const [i, r] of channel.entries()) {
    const z = r.left[1],
      y = r.y,
      high = datum(r),
      tall = high + 8 - y,
      a = channel[i - 1];
    if (z - last > 3.65 && i < channel.length - 1) {
      last = z;
      posts.push(z);
      if (i === 12 || i === 24) {
        const x = centre(r) - width(r) / 2 + 0.24;
        b.waterFlow({ kind: 'drip', from: [x, WATERLINE, z], to: [x, y + 0.38, z], period: 3.8 + hash(i), phase: 2.1, width: 0.024 });
      }
      for (const s of [-1, 1]) {
        shell.add('hullBlack', box(0.21, tall - 0.96, 0.29, 0).translate(centre(r) - s * (width(r) / 2 - 0.12), y + (tall - 1.16) / 2, z), { shade: 0.62 });
        shell.merge(hullFrame(tall, Math.min(1.35, width(r) * 0.32), width(r) / 2, 0.76, true), centre(r) - (s * width(r)) / 2, y, z, (s * PI) / 2);
      }
      shell.add('steel', box(0.19, 1.23, 0.24).translate(railX(r), high + 7.35, z));
    }
    if (!a) continue;
    if (i > MOUTH_SPANS) top.push([feet(a.left, a.y), feet(r.left, y), feet(r.right, y), feet(a.right, a.y)]);
    const roof = new Faces();
    roof.flat(feet(a.right, datum(a) + 8), feet(r.right, high + 8), feet(r.left, high + 8), feet(a.left, datum(a) + 8), [
      [a.right[0], a.left[1]],
      [r.right[0], z],
      [r.left[0], z],
      [a.left[0], a.left[1]],
    ]);
    shell.add('hullBlack', roof.build(), { shade: 0.27 });
    for (const side of ['left', 'right'] as const) {
      tide(shell, under, ...wall(a, r, side));
      const s = side === 'left' ? 1 : -1;
      const at = (r: Rib, h: number, d = 0): V3 => [r[side][0] + s * d, h, r[side][1]];
      const [u, v] = s === 1 ? [a, r] : [r, a];
      const floor = (r: Rib) => r.y + 0.36,
        sill = (r: Rib) => r.y - 0.08,
        bulge = (r: Rib) => datum(r) + 5.16,
        crest = (r: Rib) => datum(r) + 6.96,
        ceil = (r: Rib) => datum(r) + 8;
      for (const [lo, hi, paint, shade] of [
        [sill, floor, 'hullBlack', 0.45],
        [fine, bulge, 'hallCeramic', [0.81, 0.35, 0.35, 0.81]],
        [bulge, crest, 'hallCeramic', [0.35, 0.12, 0.12, 0.35]],
        [crest, ceil, 'hullBlack', 0.45],
      ] as [(r: Rib) => number, (r: Rib) => number, 'hullBlack' | 'hallCeramic', number | [number, number, number, number]][]) {
        const f = new Faces(),
          x = u[side][1] * 2,
          w = v[side][1] * 2;
        f.flat(
          at(u, lo(u)),
          at(u, hi(u)),
          at(v, hi(v)),
          at(v, lo(v)),
          [
            [x, 2 * lo(u)],
            [x, 2 * hi(u)],
            [w, 2 * hi(v)],
            [w, 2 * lo(v)],
          ],
          shade,
        );
        shell.add(paint, f.build(), { frost: (lo === fine ? 0.24 : lo === bulge ? 0.38 : lo === crest ? 0.42 : 0) * (0.8 + 0.2 * hash(i, s)) });
      }
      for (const [h, k] of [[floor, 0.068], [(r: Rib) => datum(r) + 6.94, 0.087], [(r: Rib) => datum(r) + 7.27, 0.087]] as const) shell.add('railSteel', tube([at(a, h(a), 0.055), at(r, h(r), 0.055)], k, 8));
      const dx = r[side][0] - a[side][0],
        dz = z - a[side][1],
        yaw = Math.atan2(s * dz, -s * dx);
      if (Math.max(y, a.y) < 0 && last === z)
        shell.decal(
          { kind: 'leak', w: .49, h: 1.5, seed: i % 4, strength: 0.73 },
          r[side][0] - dx*.24/dz + s * 0.018,
          WATERLINE - 0.72,
          z - .24,
          yaw,
        );
    }
  }
  quenchServices(shell, posts, WATERLINE);
  // Service joints and recessed drains at both changes of grade. Every strip is let into the deck to a depth of its own:
  // a shell's paint moves as one, so two undersides in a plane would shift every joint in the channel.
  for (const i of [4, 6, 12, 18, 24, 30, 36]) {
    const r = channel[i],
      z = r.left[1],
      w = width(r);
    shell.add('rubber', box(w, 0.06, 0.16, 0).translate(centre(r), r.y - 0.02, z));
    for (const s of [-1, 1]) shell.add('railSteel', box(w - 0.03, 0.092, 0.032, 0).translate(centre(r), r.y - 0.024, z + s * 0.086));
    for (let x = r.left[0] + 0.08; x < r.right[0]; x += 0.115) shell.add('steel', box(0.031, 0.052, 0.137, 0).translate(x, r.y - 0.01, z));
  }
  for (let i = 0; i < channel.length - 1; i++) {
    const a = channel[i],
      r = channel[i + 1];
    if (r.y !== a.y) continue;
    for (let x = Math.ceil(Math.max(a.left[0], r.left[0]) / 2) * 2; x < Math.min(a.right[0], r.right[0]); x += 2) {
      if (i < MOUTH_SPANS && Math.abs(x - MOUTH.x) < 1.9) continue;
      shell.add('rubber', box(0.024, 0.035, r.left[1] - a.left[1], 0).translate(x, a.y - 0.0115, (r.left[1] + a.left[1]) / 2));
      for (const s of [-1, 1]) shell.add('railSteel', box(0.054, 0.03, 0.054, 0.006).translate(x + 0.063 * s, a.y - 0.002, a.left[1] + 0.2));
    }
  }
  for (const s of [-1, 1]) {
    shell.add('steel', box(0.15, 3.7, 0.16).translate(1 + s * 1.95, 3.79, -9.7));
    shell.add('hullBlack', box(0.22, 3.69, 0.23).translate(1 + s * 2.08, 3.84, -9.76));
  }
  shell.add('steel', box(4.09, 0.18, 0.17).translate(1, 5.72, -9.76));
  b.geo(floor, quads(top), { floor: true });
  deck(b, floor, mouthFloor, MOUTH.y, 0.04, [mouthHole(1.74)]);
  for (const [i, h] of [
    [0, 8 - MOUTH.y],
    [channel.length - 1, 4.4],
  ]) {
    const r = channel[i];
    shell.add('hullBlack', box(width(r) + 0.04, h, 0.14).translate(centre(r), datum(r) + 8 - h / 2, r.left[1] + (i ? 0.07 : -0.07)));
  }
  // Close the blind end with the same sprung ceramic lining as the channel.
  for (let i = -2; i <= 2; i++) {
    const x = 3 + i * 2.2;
    tide(shell, under, { at: [x + 1.09, -73.885], floor: MOUTH.y + 0.37, top: 6.72 }, { at: [x - 1.09, -73.885], floor: MOUTH.y + 0.37, top: 6.72 });
    feedKerb(shell, x, i);
    shell.add('hullBlack', box(0.14, 10.4, 0.31).translate(x - 1.09, 2.2, -73.84));
    if (Math.abs(i) === 1) {
      shell.add('steel', box(1.91, 0.28, 0.28).translate(x, 4.26, -73.77));
      shell.lens(box(1.67, 0.086, 0.05).translate(x, 4.22, -73.62), 0xe2efff, 2.1);
      b.lamp([x, 3.75, -72.18], 0xe4eeff, 26, 10);
      b.lamp([x, 3.81, -72.83], 0xe4eeff, 172, 11, { spot: { dir: [0, -1, -0.05], angle: 0.56, len: 9, beam: 0 } });
    }
  }
  crown(shell, rail);
  for (const [i, sign, power] of [
    [5, 1, 27],
    [9, -1, 67],

    [16, 1, 44],
    [18, -1, 68],
    [22, 0, 132],
    [26, 1, 22],
    [28, -1, 56],
    [34, -1, 12],
    [32, -1, 145],
  ]) {
    const r = channel[i],
      x = centre(r) + sign * (width(r) / 2 - 0.52),
      y = datum(r) + (i === 32 ? 6.1 : sign ? 4.97 : 7.32),
      z = r.left[1];
    lamps.push({ pos: { x, y, z }, color: 0xd6ebff, strength: 1.85, width: 0.21 });
    const head = new Part();
    if (i === 32) {
      head.merge(foundryFlood(0.25));
      const beam = buildBeam(new Vector3(x + 0.18, y, z), new Vector3(1, -0.25, 0), 0.24, 7.3, 0xd2e5ff, 0.065);
      head.add('steel', box(0.33, 0.12, 0.97).translate(0, -0.52, -0.35));
      b.lamp([x + 0.38, y, z], 0xe9f3ff, power, 16, { spot: { dir: [1, -0.25, 0], angle: 0.48, len: 15, beam: 0 } });
      beam.userData.noShadow = true;
      b.live(beam, [x, y, z], (dt) => {
        beam.material.uniforms.time.value += dt;
      });
    } else {
      head.add('hullBlack', box(2.44, 0.24, 0.2, 0.038));
      head.lens(box(2.26, 0.106, 0.037).translate(0, -0.01, 0.109), 0xe2efff, 1.85);
      for (const d of [-1, 1]) head.add('steel', box(0.086, 0.19, 1.58).translate(d, 0.02, -0.74));
    }
    shell.merge(head, x, y, z, (-sign * PI) / 2, i === 32 ? 0 : sign ? 0.45 : PI / 2);
    if (i !== 32) b.lamp([x - sign * 1.57, y - 0.67, z], 0xe1edff, power * 0.85, 13);
  }
  // A pair of downward work lights on the carrier crossbar pick up the worn treads.
  const cross = channel[30];
  shell.add('hullBlack', box(width(cross), 0.15, 0.18).translate(centre(cross), 5.64, cross.left[1]));
  for (const x of [1.55, 5.3]) {
    lamps.push({ pos: { x, y: 5.19, z: -24 }, color: 0xf4f3ee, width: 0.34, strength: 3 });
    shell.merge(foundryFlood(-1.2), x, 5.19, -24, 0, 0, PI);
    b.lamp([x, 4.72, -24], 0xf4f3ee, x < 4 ? 238 : 69, 12, { spot: { dir: [0, -1, x < 4 ? 0.24 : 0.39], angle: 0.6, len: 10, beam: 0 } });
  }
  shell.add('hullBlack', box(1.28, 0.59, 0.16, 0.06).translate(1, 6.17, -9.72));
  for (const dx of [-0.37, 0, 0.37]) shell.merge(foundryLamp(), 1 + dx, 6.17, -9.81, PI);
  shell.lens(box(0.94, 0.13, 0.04).translate(1, 6.17, -10.018), 0xff9717, 6.5);
  b.lamp([1, 5.62, -12.3], 0xffac4b, 26, 6);
  // Bolt the return light to the tiled wall between carriers, outside their sweep.
  const bracket = new Part();
  bracket.add('steel', box(0.86, 0.14, 0.68).translate(0.29, -0.54, 0));
  bracket.add('hullBlack', box(0.55, 1.02, 0.82).translate(0.73, -0.22, 0));
  bracket.merge(foundryFlood(0.47), 0, 0, 0, -1.14);
  shell.merge(bracket, 7.58, 4.4, -17.775);
  b.lamp([7.19, 4.18, -17.59], 0xe2edff, 118, 12, { spot: { dir: [-0.81, -0.45, 0.37], angle: 0.49, len: 12, beam: 0 } });
  shell.place(b, [0, 0, 0], 0, { shadow: false });
  // The draining film ends at the old mineral line, even on the climbs.
  b.geo(b.derive('quench-tiles', 'steel', glazedTiles), under.bake(), { nativeUV: true, castShadow: false });
  rail.place(b, [0, 0, 0]);
  // The two level beds catch the strip lights. Keep the feed opening and
  // first incline out of the reflection planes.
  for (const [a, end] of [[MOUTH_SPANS, 6], [12, 30]]) {
    const bed = channel[a], floor = bed.y;
    const plan = quads(top.slice(a - MOUTH_SPANS, (end === 30 ? 36 : end) - MOUTH_SPANS)).translate(0, 0.032, 0);

    const streaks = wetStreaks(plan, {
      lamps: lamps.filter(l => l.pos.z > bed.left[1] - 9 && l.pos.z < channel[end].left[1] + 9),
      block: { x: MOUTH.x, z: MOUTH.z, r: 0 }, floor, fray: 0.68,
    });
    runoff(streaks.mesh);
    b.live(streaks.mesh, [centre(bed), floor + 0.1, bed.left[1]], dt => streaks.update(dt * 0.24));
  }
  coldMain(b);
  fallenLid(b);
  for (const i of [6, 18, 24, 29, 32, 35]) {
    const r = channel[i];
    if (i === 18 || i === 29) {
      // Outer end of the sling, just beyond the basket rim.
      const x = railX(r) - 0.96, z = r.left[1];
      b.waterFlow({ kind: 'drip', from: [x, datum(r) + 5 - 0.12 * hash(i), z], to: [x, r.y + 0.018, z],
        period: 5.2 + hash(i), width: 0.025, phase: i === 18 ? 0.3 : 3.1 });
    }
    carrier(b, [railX(r) + (i === 6 ? 0.035 : 0), datum(r) + 6.32, r.left[1] + (i === 6 ? 0.5 : 0)], i === 6, hash(i));
  }
}

function runoff({geometry: plan, material: mat}: ReturnType<typeof wetStreaks>['mesh']) {
  // Interpolate distance from each kerb on the actual ramp triangles.
  const pos = plan.getAttribute('position'), edges: number[] = [];
  for (let i=0;i<pos.count;i++) {
    const rib = channel.find(r=>Math.abs(r.left[1]-pos.getZ(i))<.001)!;
    edges.push(pos.getX(i)-rib.left[0],rib.right[0]-pos.getX(i));
  }
  plan.setAttribute('kerb',new Float32BufferAttribute(edges,2));
  mat.vertexShader = 'attribute vec2 kerb; varying vec2 gutter; '+mat.vertexShader.replace('vW = w.xyz;', 'vW = w.xyz; gutter = kerb;');
  mat.fragmentShader = 'varying vec2 gutter; '+mat.fragmentShader.replace('gl_FragColor =', `
    // Granular wash thrown beyond the heavy plates, thinning into
    // isolated flecks at the running line. The feed grate stays clear.
    float wallDist = min(gutter.x,gutter.y);
    float centreDist = .5*abs(gutter.x-gutter.y);
    float apron = (1.-smoothstep(1.4,3.9,wallDist))*smoothstep(1.1,2.45,centreDist);
    float powder = texture2D(uNoise,vW.xz/.19).a;
    float melt = smoothstep(.59,.73,.56*texture2D(uNoise,vW.xz/1.35).a+.37*powder+.23*apron);
    vec3 slush = vec3(.21,.32,.38)*melt*apron*(1.-smoothstep(-23.,-16.,vW.z));
    float slope = smoothstep(-25.6,-23.86,vW.z);
    float bank = wallDist;
    float lane = vW.x + .23*vW.z + .06*(a.r-.5);
    float edge = abs(bank-1.34+.07*(a.r-.5));
    float wash = 1.-smoothstep(.07,.25,edge);
    float wet = 1.-smoothstep(1.48,1.59,vW.y);
    vec4 current = texture2D(uNoise,vec2(mix(lane,bank,wash)*2.7,vW.z*.46+uTime*1.42));
    float rivulet = abs(fract(lane*1.53+.18*a.r+.055*b.a)-.5);
    float thread = (.22+.78*smoothstep(.29,.67,current.r))*(1.-smoothstep(.008,.035+fwidth(lane),rivulet))*smoothstep(.31,.62,a.a);
    float tread = abs(fract(vW.z*3.45)-.39);
    float lip = (1.-smoothstep(.015,.092,tread))*smoothstep(.44,.68,b.a);
    float light = smoothstep(.31,.83,current.a+.22*(b.r-.5));
    vec3 runoff = vec3(.65,.86,1.)*(.014+.19*light)*(wash+.63*thread+.32*lip);
    float foot = smoothstep(-27.85,-26.6,vW.z)*(1.-slope);
    // The crossbar lamps and the amber sill spread out between crests.
    vec2 ripple = vec2(bend*(.3+current.a),0.);
    float lampL = dot(vec2(1.55,-24.)-eye+ripple,side);
    float lampR = dot(vec2(5.3,-24.)-eye+ripple,side);
    float amber = dot(vec2(1.,-10.)-eye+ripple*3.,side);
    float shards = .1+.9*smoothstep(.38,.73,b.a*.45+a.a*.55+.13*lip);
    float gleam = exp(-7.*lampL*lampL)+exp(-12.*lampR*lampR);
    sum *= 1.+foot*1.6;
    sum += foot*gleam*shards*vec3(.54,.6,.67);
    runoff += vec3(.32,.173,.062)*exp(-amber*amber*3.1)*step(0.,dir.y)*shards*smoothstep(-23.,-14.,vW.z);
    runoff += vec3(.115,.14,.18)*shards*(.065+wash+.48*lip);
    gl_FragColor =`).replace(' + rill * vec3', ' + slush + runoff*slope*wet + rill * vec3');
}

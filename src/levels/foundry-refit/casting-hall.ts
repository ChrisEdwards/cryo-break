import { icicleRow } from '../../render/icicles';
import { makeRng } from '../../render/materials/noise';
import { castingStations } from './casting-stations';
import { castingBays } from './casting-bays';
import { steelDeck } from './deck-steel';
import { services } from './casting-services';
import { Vector3 } from 'three';
import { buildBeam } from '../../render/lighting';
import { lastShift } from './casting-shift';
import { bounceVolume } from '../../render/materials/bounce-volume';
import { RING, ringMaterial } from '../../render/materials/ring';
import { castingCrane } from './casting-crane';
import { castingPorts } from './casting-ports';
import { castingRim } from './casting-rim';
import { deck } from '../kit/floor';
import { glint } from '../kit/glints';
import { castingWheel } from './casting-wheel';
import type { LevelBuilder } from '../../game/level';
import { hash, Part } from '../kit/paint';
import { box, plate, tube, turn, type V2 } from '../kit/shape';
import { hullFrame } from '../kit/foundry';
import { foundryFlood } from '../kit/foundry-fittings';
import { castingLining } from './casting-lining';
import type { Opening } from '../kit/run';
import * as L from './layout';

const plan = (points: L.Point[]) => points.map(([x, z]): V2 => [x, -z]);

/** Returns the angles its frames stand at. */
function vault(b: LevelBuilder) {
  const standing: number[] = [];
  const roof = new Part();
  roof.add(
    'hullBlack',
    plate(plan(L.shell), 0.24, { c: 0, back: true })
      .rotateX(-Math.PI / 2)
      .translate(0, 28.24, 0),
  );
  // Concentric purlins tie the returned frames together.
  for (let d = 1.5; d < 32; d += 4) {
    const path = L.span(0, 360, 60).map((t) => L.feet(L.hall(t, d), 27.6));
    roof.add('steel', tube(path, 0.19, 6), { shade: 0.48 });
  }
  // Space primary frames by arc length, independent of the collision polygon's facets.
  for (const [i, [start, end]] of L.apertures.entries()) {
    const next = L.apertures[i + 1]?.[0] ?? 374;
    const span = (a: number, c: number) => L.span(a, c, Math.max(1, Math.round(((c - a) * Math.PI * 35) / 180 / 8.5)));
    const frames = span(end + 1.25, next - 1.25);
    if (i === 0) frames.push(...span(start, end).slice(1, -1));
    for (const a of frames) {
      const [x, z] = L.hall(a, 0.22),
        length = Math.hypot(x + 52, z + 30);
      const yaw = -Math.atan2(z + 30, x + 52);
      const base = a > start && a < end ? 5.35 : 0;
      // The service stair and manifold have their own full-height jambs.
      if (!(a > 64 && a < 91) && !(a > 122 && a < 145)) {
        hullFrame(28 - base, 3.5, 3.5, 1.84).place(b, [x, base, z], yaw - Math.PI / 2, { shadow: false });
        standing.push(a);
      }
      // The crane-facing lower flange gathers melt in runs between dry spans.
      if (Math.abs(z + 30) < 10.7) {
        const random = makeRng(Math.round(137 * a)),
          side = (z < -30 ? 1 : -1) * (x < -52 ? -1 : 1);
        const frozen = new Part(),
          lip = side * 0.235;
        const wet = (r: number) => Math.sin(r * 1.28 + a) + 0.65 * Math.sin(3.9 * r - a) + 0.28 * Math.cos(9 * r);
        const drops = icicleRow([4, 27.084, lip], [length - 4, 27.084, lip], random, {
          gap: [0.042, 0.097],
          length: [0.061, 0.235],
          big: 0.032,
          bigLength: [0.26, 0.54],
          skip: (r) => wet(r) < -0.36 + random() * 0.47,
        });
        for (const { at, length: h, radius: r, yaw: spin } of drops) {
          const drip = turn(
            [
              [0, -h],
              [r * 0.38, -h * 0.71],
              [r * 0.64, -h * 0.51],
              [r * 0.93, -h * 0.19],
              [r * 1.56, 0],
            ],
            5,
            { soft: true, shade: [0.82, 0.52, 0.76, 1.42], flute: (angle, j) => 1 + 0.12 * Math.sin(3 * angle + j + spin) },
          );
          frozen.add('chalk', drip.rotateY(spin).translate(...at), { shadow: false, wear: 0 });
        }
        for (let r = 3.85; r < length - 4; r += 0.38) {
          if (wet(r + 0.19) < -0.51) continue;
          frozen.add(
            'frost',
            tube(
              [
                [r, 27.081, lip],
                [r + 0.39, 27.081, lip],
              ],
              0.013 + 0.019 * random(),
              5,
            ),
            { shade: 0.3 + random() * 0.34, shadow: false },
          );
        }
        roof.merge(frozen, -52, 0, -30, yaw);
      }
      for (const y of [27.13, 27.94])
        roof.add(
          'steel',
          box(length - 6.5, 0.11, 0.55, 0)
            .translate((length - 0.5) / 2, y, 0)
            .rotateY(yaw)
            .translate(-52, 0, -30),
          { shade: 0.5 },
        );
      roof.add(
        'hullBlack',
        box(length - 6.56, 0.81, 0.15, 0)
          .translate((length - 0.5) / 2, 27.54, 0)
          .rotateY(yaw)
          .translate(-52, 0, -30),
      );
    }
  }
  // Extraction bell above the wheel and paired lagged returns.
  roof.add(
    'steel',
    turn(
      [
        [1.95, 28],
        [1.95, 27.25],
        [3.45, 26.15],
        [3.45, 25.85],
        [3.7, 25.85],
        [3.7, 26.25],
        [2.2, 27.35],
        [2.2, 28],
      ],
      48,
    ).translate(-52, 0, -30),
    { shade: 0.56 },
  );
  for (let i = -5; i <= 5; i++)
    roof.add('hullBlack', box(0.14, 0.3, 2 * Math.sqrt(12 - i * i * 0.36), 0).translate(-52 + i * 0.6, 26.35, -30));
  for (const s of [-1, 1]) {
    roof.add(
      'steel',
      tube(
        [
          [-52 + s * 5, 26.8, 3],
          [-52 + s * 5, 26.8, -23],
          [-52 + s * 4.6, 26.8, -26],
          [-52 + s * 3, 26.8, -29],
          [-52, 26.8, -30],
        ],
        0.84,
        20,
      ),
      { shade: 0.56 },
    );
    for (let z = -22; z < 3; z += 2.5)
      roof.add(
        'hullBlack',
        turn(
          [
            [0.83, 0],
            [0.92, 0],
            [0.92, 0.19],
            [0.83, 0.19],
          ],
          20,
        )
          .rotateX(Math.PI / 2)
          .translate(-52 + s * 5, 26.8, z),
      );
  }
  roof.place(b, [0, 0, 0], 0, { shadow: false });
  return standing;
}

export function castingHall(b: LevelBuilder, openings: Opening[]) {
  Object.assign(
    b.data.zones.find((z) => z.id === 'cast')!,
    { amb: 0.4, sky: 0xd9e0ef, ground: 0x79849b, fog: 0x192230, fogDensity: 0.0011 },
  );
  const bays = castingBays(b);
  const benches = castingStations(b);
  castingLining(b, openings, bays.skip);
  castingRim(b, bays.skip, vault(b));
  castingWheel(b);
  castingCrane(b);
  castingPorts(b);
  lastShift(b);
  services(b);
  // Cold spill under the lip, and light returned by the work bridge onto the vault.
  const field = bounceVolume({
    min: [-94, -4, -68],
    max: [-10, 29, 8],
    cell: 1.5,
    color: 0xf5f6ff,
    strength: { value: 1 },
    sample(x, y, z) {
      const r = Math.hypot(x + 52, z + 30);
      const pit = 4 * Math.exp(-(((r - 11) / 5) ** 2 + ((y + 1) / 4) ** 2));
      const crown = 0.68 * Math.exp(-(((y - 26) / 5) ** 2 + ((z + 31) / 21) ** 2));
      // Diffuse return from the lit slots and the shaft on both faces.
      const gate = 2.1 * Math.exp(-(((x + 36.45) / 6) ** 2 + ((z + 59.74) / 4) ** 2 + ((y - 3.8) / 5) ** 2));
      const work = 2.5 * Math.exp(-((r / 16) ** 2));
      let fittings = 0;
      for (const [bx, by, bz] of bays.lights) fittings += 66 / (6 + (x - bx) ** 2 + (y - by + 1.1) ** 2 + (z - bz) ** 2);
      // The stations' own lamps: onto the tile and the work, much less onto the floor, which went to a flat tan disc.
      for (const [bx, by, bz] of benches) fittings += (44 * (0.22 + 0.78 * Math.min(1, Math.max(0, y / 1.5)))) / (6 + (x - bx) ** 2 + (y - by + 1.1) ** 2 + (z - bz) ** 2);
      // The service rail grazes the two skins. Measure from the ellipse
      // so that a steel bay gets the same reach along either axis.
      const u = (x + 52) / 37,
        v = (z + 30) / 33;
      const distance = 35 * (1 - Math.hypot(u, v));
      const wall = Math.exp(-(((distance - 1) / 5) ** 2));
      const upper = Math.exp(-(((y - 12) / 5.6) ** 2));
      const lower = Math.exp(-(((y - 5) / 4.8) ** 2));
      // Cut the return behind the loader where the service line ends.
      const lit = Math.min(1, Math.max(0, (v + 0.69) * 1.53));
      const rail = wall * (3.1 * upper + 1.65 * lower) * (0.05 + 0.95 * lit);
      const deckReturn = (0.05 + 3.85 * lit) * Math.exp(-(((r - 24) / 11) ** 2 + (y / 4) ** 2));
      // Spill across the approach beneath the shaft slots.
      const apron = 2.55 * Math.exp(-(((x + 41) / 7) ** 2 + ((z + 48) / 8) ** 2 + (y / 3) ** 2));
      return {
        light: pit + crown + work + gate + fittings + rail + deckReturn + apron,
        from: [0.35 * (1 - wall) - 0.61 * u * wall, y > 10 ? -0.56 : 0.55, 0.28 * (1 - wall) - 0.61 * v * wall],
      };
    },
  });
  b.derive(RING, 'steel', () => field.apply(ringMaterial()));
  const floor = steelDeck(
    b,
    {
      name: 'casting-deck',
      outline: L.shell,
      levels: [0, 2, 6, -3],
      traffic: [{ path: L.angles(0, 360).map((t) => L.wheel(t, 18)), width: 3.6, weight: 1 }],
      finish(m) {
        field.apply(m);
        // Project the opening onto the existing plates so their seams, dirt and scuffs break up the light.
        const lift = (m.userData.freightOpening = { value: 0 });
        const prepare = m.onBeforeCompile;
        m.onBeforeCompile = function (shader, renderer) {
          prepare.call(this, shader, renderer);
          shader.uniforms.uFreightOpening = lift;
          shader.fragmentShader =
            'uniform float uFreightOpening;\n' +
            shader.fragmentShader.replace(
              '#include <opaque_fragment>',
              `
            vec2 apron=vGlintW.xz+vec2(88.94,30.);
            float spread=max(apron.x,0.);
            float feather=0.065+0.034*spread;
            float side=abs(apron.y)-2.24-0.29*spread;
            float reach=18.*uFreightOpening;
            float pool=(1.-smoothstep(-feather,feather,side))*(1.-smoothstep(0.,3.8,spread-reach+3.8));
            pool*=smoothstep(0.,0.17,uFreightOpening)*smoothstep(-0.18,0.1,apron.x)/(1.+0.018*spread*spread);
            outgoingLight+=pool*(0.28+diffuseColor.rgb*11.)*vec3(1.24,1.17,1.05);
            #include <opaque_fragment>`,
            );
        };
      },
    },
    true,
  );
  deck(b, floor, L.shell, 0, 3.3, [L.plan(L.pit)]);
  const bank = new Part();
  bank.add('hullBlack', box(1.65, 0.3, 2.6).translate(-21.4, 14.5, -12));
  for (const z of [-12.8, -11.2])
    bank.add(
      'hullBlack',
      tube(
        [
          [-21.5, 14.55, z],
          [-21.5, 17.82, z],
        ],
        0.12,
        8,
      ),
    );
  for (const z of [-12.8, -11.2]) {
    const r = Math.hypot(30.5, z + 30);
    bank.add(
      'steelDark',
      tube(
        [
          [-21.5, 17.8, z],
          [-52 + (30.5 * 31.86) / r, 17.8, -30 + ((z + 30) * 31.86) / r],
        ],
        0.145,
        6,
      ),
    );
  }
  for (const dz of [-0.7, 0, 0.7]) bank.merge(foundryFlood(0.24), -22, 15.1, -12 + dz, -2.29);
  glint(bank, [-22, 15, -12.8], [-22, 15, -11.2], 0xfff7ed, 280);
  for (const a of [134, 198, 335, 254, 297]) {
    const [x, z] = L.hall(a, 3.56),
      yaw = Math.atan2(-52 - x, -30 - z);
    const fixture = new Part();
    // Twin channels share a swivel foot. Tie each cantilever back to the
    // wall shoe so that its load path is visible from below.
    fixture.add('steelDark', box(0.91, 0.12, 0.69, 0.024).translate(0, -0.53, -0.05));
    fixture.add('steel', box(0.98, 1.68, 0.31, 0.04).translate(0, -1.02, -3.35));
    for (const side of [-1, 1]) {
      const x = side * 0.31;
      fixture.add('steelDark', box(0.14, 0.23, 3.48, 0.015).translate(x, -0.66, -1.64));
      fixture.add('steel', box(0.21, 0.057, 3.52, 0).translate(x, -0.79, -1.64));
      fixture.add(
        'railSteel',
        tube(
          [
            [x, -1.66, -3.32],
            [x, -0.69, -0.63],
          ],
          0.076,
          8,
        ),
      );
      for (const z of [-3.1, -0.62]) fixture.add('foundryOrange', box(0.19, 0.36, 0.26, 0.02).translate(x, -0.69, z), { wear: 1.7 });
    }
    for (const z of [-2.98, -1.69, -0.53]) fixture.add('steel', box(0.62, 0.11, 0.13, 0).translate(0, -0.67, z));
    fixture.merge(foundryFlood(1.01), 0, 0, 0, 1.21);
    fixture.lamp(1.8, -3.6, 0.55, 0xfff6ec, a === 297 ? 67 : a === 254 ? 158 : 221, 22);
    glint(fixture, [-0.3, 0, 0.25], [0.3, 0, 0.25], 0xfff6ec, a === 297 ? 43 : a === 254 ? 94 : 232);
    const height = a === 297 ? 14 : 11;
    fixture.add('railSteel', box(0.55, 0.84, 0.48).translate(0, -0.45, -3.5));
    if (a === 134) fixture.add('steelDark', box(0.48, 0.58, 1.81, 0.021).translate(0, -0.23, -4.18));
    fixture.place(b, [x, height, z], yaw, { shadow: false });
  }
  for (const x of [-71, -49, -32]) {
    bank.add('steel', box(0.66, 0.14, 0.82).translate(x, 22.87, -32.14));
    bank.add('hullBlack', box(0.27, 0.16, 0.95).translate(x, 22.95, -32.02));
    bank.add(
      'steelDark',
      tube(
        [
          [x, 22.38, -31.84],
          [x, 22.91, -32.37],
        ],
        0.055,
        6,
      ),
    );
    bank.merge(foundryFlood(-0.64), x, 23.4, -32.32, Math.PI);
    bank.lamp(x, 24.5, -34.4, 0xe2edff, 136, 18);
  }
  for (const z of [-27.7, -32.3]) {
    bank.add('steel', box(0.17, 1.12, 0.24).translate(-58.15, 20.6, z));
    bank.add('steel', box(0.42, 0.19, 1.26).translate(-58.15, 21.15, z + (z < -30 ? 0.5 : -0.5)));
    bank.merge(foundryFlood(0.85), -58.15, 20.6, z, z === -27.7 ? Math.PI : 0);
    glint(bank, [-58.45, 20.6, z], [-57.85, 20.6, z], 0xfff6ec, 165);
  }
  // A louvred work light on the hall side casts bars through the unbroken glass.
  const dispatch = foundryFlood(0.28);
  // The flood travels with the bridge. Keep its suspension entirely below the southern web.
  for (const side of [-1, 1]) {
    const lug: [number, number, number] = [-36.29 + side * 0.18, 9.32, -25.21 - side * 0.21];
    const pin: [number, number, number] = [-36 + side * 1.35, 21.09, -28.32];
    bank.add('rubber', tube([lug, pin], 0.011, 5), { wear: 0 });
    bank.add('steelDark', box(0.28, 0.43, 0.26, 0.035).translate(...pin));
    bank.add('railSteel', box(0.09, 0.15, 0.084).translate(...lug));
  }
  dispatch.add('steel', box(0.54, 0.14, 0.7).translate(0, -0.54, -0.18));
  for (let i = -2; i <= 2; i++) dispatch.add('hullBlack', box(0.065, 1.4, 0.28, 0).translate(i * 0.14, -0.5, 2));
  for (const y of [-1.22, 0.22]) dispatch.add('steel', box(1.92, 0.08, 0.31).translate(0, y, 2));
  for (const x of [-0.24, 0.24]) dispatch.add('steel', box(0.054, 0.06, 2.3).translate(x, 0.22, 0.84));
  dispatch.place(b, [-36, 9.8, -25], 0.91);
  b.lamp([-35.61, 9.66, -24.7], 0xdceaff, 3300, 38, {
    spot: { dir: [0.76, -0.24, 0.59], angle: 0.43, len: 36, beam: 0 },
  });
  bank.place(b, [0, 0, 0]);
  // Light still reaches the far wall. Only the first 20 metres catch dust.
  const beam = buildBeam(new Vector3(-22.7, 15, -12.5), new Vector3(-0.75, -0.18, -0.63), 0.25, 20, 0xc8e1ff, 0.16);
  beam.userData.noShadow = true;
  b.live(beam, [-23, 15, -13], (dt) => {
    beam.material.uniforms.time.value += dt;
  });
  b.lamp([-22.7, 15, -12.5], 0xf6f8ff, 10400, 92, {
    spot: { dir: [-0.75, -0.18, -0.63], angle: 0.35, len: 76, beam: 0 },
  });
}

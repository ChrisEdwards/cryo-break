import { services } from './casting-services';
import { Vector3 } from 'three';
import { buildBeam } from '../../render/lighting';
import { lastShift } from './casting-shift';
import { bounceVolume } from '../../render/materials/bounce-volume';
import { RING, ringMaterial } from '../../render/materials/ring';
import { castingCrane } from './casting-crane';
import { castingPorts } from './casting-ports';
import { deck, floorPlan } from '../kit/floor';
import { glint } from '../kit/glints';
import { castingWheel } from './casting-wheel';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { box, plate, tube, turn, type V2 } from '../kit/shape';
import { foundryWall, hullFrame } from '../kit/foundry';
import { foundryFlood } from '../kit/foundry-fittings';
import { walls } from '../kit/walls';
import type { Opening } from '../kit/run';
import * as L from './layout';

const plan = (points: L.Point[]) => points.map(([x, z]): V2 => [x, -z]);

function vault(b: LevelBuilder) {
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
      hullFrame(28 - base, 3.5, 3.5, 1.84).place(b, [x, base, z], yaw - Math.PI / 2, { shadow: false });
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
        box(length - 6.5, 0.81, 0.15, 0)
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
        [1.95, 25.5],
        [3.45, 24.4],
        [3.45, 24.1],
        [3.7, 24.1],
        [3.7, 24.5],
        [2.2, 25.6],
        [2.2, 28],
      ],
      48,
    ).translate(-52, 0, -30),
    { shade: 0.56 },
  );
  for (let i = -5; i <= 5; i++) roof.add('hullBlack', box(0.14, 0.3, 2 * Math.sqrt(12 - i * i * 0.36), 0).translate(-52 + i * 0.6, 24.6, -30));
  for (const s of [-1, 1]) {
    roof.add(
      'steel',
      tube(
        [
          [-52 + s * 5, 26, 3],
          [-52 + s * 5, 26, -23],
          [-52 + s * 4.6, 26, -26],
          [-52 + s * 3, 26, -29],
          [-52, 26, -30],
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
          .translate(-52 + s * 5, 26, z),
      );
  }
  roof.place(b, [0, 0, 0], 0, { shadow: false });
}

export function castingHall(b: LevelBuilder, openings: Opening[]) {
  Object.assign(
    b.data.zones.find((z) => z.id === 'cast')!,
    { amb: 0.23, sky: 0xd9e0ef, ground: 0x79849b, fog: 0x192230, fogDensity: 0.0011 },
  );
  walls(b, {
    outline: L.shell,
    openings,
    floor: 0,
    roof: 28,
    style: foundryWall((edge) => (edge % 19 === 3 ? 'repair' : L.shell[edge][1] < -42 ? 'scorched' : 'clean'), { frames: false, block: 1.2 }),
  });
  vault(b);
  castingWheel(b);
  castingCrane(b);
  castingPorts(b);
  lastShift(b);
  services(b);
  // Cold spill under the lip, and light returned by the work bridge onto the vault.
  const field = bounceVolume({
    min: [-90, -4, -65],
    max: [-14, 29, 4],
    cell: 1.5,
    color: 0xf5f6ff,
    strength: { value: 1 },
    sample(x, y, z) {
      const r = Math.hypot(x + 52, z + 30);
      const pit = 4 * Math.exp(-(((r - 11) / 5) ** 2 + ((y + 1) / 4) ** 2));
      const crown = 0.68 * Math.exp(-(((y - 26) / 5) ** 2 + ((z + 31) / 21) ** 2));
      const work = 2.5 * Math.exp(-((r / 16) ** 2));
      return { light: pit + crown + work, from: [0.35, y > 23 ? -0.8 : 0.55, 0.28] };
    },
  });
  b.derive(RING, 'steel', () => field.apply(ringMaterial()));
  const floor = floorPlan(b, {
    name: 'casting-deck',
    outline: L.shell,
    levels: [0, 2, 6, -3],
    base: 'slate',
    colors: { slate: 0x413932 },
    traffic: [{ path: L.angles(0, 360).map((t) => L.wheel(t, 18)), width: 3.6, weight: 1 }],
    wet: { reach: 80, film: 0.72, rough: 0.235, sky: 0x716966, even: 0.19 },
    finish(m) {
      field.apply(m);
      // Stretch the slate's 2 by 4/3 metre plates to three metres, including their derivatives.
      const prepare = m.onBeforeCompile,
        key = m.customProgramCacheKey();
      m.onBeforeCompile = function (shader, renderer) {
        prepare.call(this, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(
          'vec3 cell = vec3(deckUV, layer);',
          `
          vec2 scalePlate = vec2(2.0/3.0,4.0/9.0);
          deckUV *= scalePlate; deckUVdx *= scalePlate; deckUVdy *= scalePlate;
          vec3 cell = vec3(deckUV, layer);`,
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <lights_physical_fragment>',
          `
          {
            vec2 pos = vGlintW.xz;
            vec2 q = deckUV * vec2(2.0,3.0);
            vec2 edge = min(fract(q),1.0-fract(q))*3.0;
            vec2 aa = max(fwidth(q)*1.5,vec2(0.001));
            vec2 joint = 1.0-smoothstep(vec2(0.012)-aa,vec2(0.012)+aa,edge);
            float seam = max(joint.x*min(1.0,0.023/aa.x),joint.y*min(1.0,0.023/aa.y));
            float d = length(edge-0.115);
            float da = clamp(fwidth(d)*0.5,0.002,0.09);
            float recess = 1.0-smoothstep(0.052-da,0.052+da,d);
            float head = 1.0-smoothstep(0.031-da,0.031+da,d);
            float lot = glintHash(floor(q));
            vec2 axis = lot>0.5 ? pos.yx : pos;
            float brush = glintNoise(axis*vec2(1.2,84.0)+lot*29.0);
            float fleck = glintNoise(pos*17.0);
            float spill = smoothstep(0.49,0.68,glintNoise(pos*0.83)+0.14*(fleck-0.5));
            float r = length(pos+vec2(52.0,30.0));
            float track = min(abs(r-16.8),min(abs(r-18.25),abs(r-21.9)));
            float polished = 1.0-smoothstep(0.055,0.23,track);
            float scuff = (brush-0.5)*(1.0-smoothstep(0.02,0.11,length(fwidth(pos))))+(fleck-0.5)*0.65;
            diffuseColor.rgb *= (0.72+lot*0.15+scuff*0.2+0.22*polished)*(1.0-seam*0.9)*(1.0-0.86*recess);
            diffuseColor.rgb += vec3(0.13*head);
            roughnessFactor = clamp(roughnessFactor+0.23*scuff+0.11*spill-0.065*polished+0.24*seam,0.11,0.82);
          }
          #include <lights_physical_fragment>`,
        );
      };
      m.customProgramCacheKey = () => key + ' casting plates';
    },
  });
  deck(b, floor, L.shell, 0, 3.3, [L.plan(L.pit)]);
  const bank = new Part();
  bank.add('hullBlack', box(1.65, 0.3, 2.6).translate(-21.4, 14.5, -12));
  for (const z of [-12.8, -11.2])
    bank.add(
      'hullBlack',
      tube(
        [
          [-21.5, 14.55, z],
          [-21.5, 27.9, z],
        ],
        0.12,
        8,
      ),
    );
  for (const dz of [-0.7, 0, 0.7]) bank.merge(foundryFlood(0.24), -22, 15.1, -12 + dz, -2.29);
  glint(bank, [-22, 15, -12.8], [-22, 15, -11.2], 0xfff7ed, 280);
  for (const a of [134, 198, 335, 254, 294]) {
    const [x, z] = L.hall(a, 1.45),
      yaw = Math.atan2(-52 - x, -30 - z);
    const fixture = new Part();
    fixture.add('hullBlack', box(0.78, 0.18, 1.92).translate(0, -0.56, -0.69));
    fixture.merge(foundryFlood(0.58));
    fixture.lamp(0, -1, 1.8, 0xfff6ec, 340, 23);
    glint(fixture, [-0.3, 0, 0.25], [0.3, 0, 0.25], 0xfff6ec, 232);
    fixture.place(b, [x, 11, z], yaw);
  }
  for (const x of [-71, -52, -32]) {
    bank.merge(foundryFlood(-0.64), x, 23.4, -35.4);
    bank.lamp(x, 24.5, -33.4, 0xe2edff, 136, 18);
  }
  for (const z of [-34.7, -39.3]) {
    bank.add('steel', box(0.17, 1.12, 0.24).translate(-52, 20.6, z));
    bank.add('steel', box(0.42, 0.19, 1.26).translate(-52, 21.15, z + (z < -37 ? 0.5 : -0.5)));
    bank.merge(foundryFlood(0.85), -52, 20.6, z, z === -34.7 ? Math.PI : 0);
    glint(bank, [-52.3, 20.6, z], [-51.7, 20.6, z], 0xfff6ec, 165);
  }
  bank.place(b, [0, 0, 0]);
  // Light still reaches the far wall. Only the first 20 metres catch dust.
  const beam = buildBeam(new Vector3(-22.7, 15, -12.5), new Vector3(-0.75, -0.18, -0.63), 0.25, 20, 0xc8e1ff, 0.16);
  beam.userData.noShadow = true;
  b.live(beam, [-23, 15, -13], (dt) => {
    beam.material.uniforms.time.value += dt;
  });
  b.lamp([-22.7, 15, -12.5], 0xf6f8ff, 10400, 92, { spot: { dir: [-0.75, -0.18, -0.63], angle: 0.35, len: 76, beam: 0 } });
}

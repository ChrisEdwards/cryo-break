// Q-10 pressure launcher. The split jacket exposes the next flask as the sleeve runs back.
import * as THREE from 'three';
import { Kit, at, cbox, prof, lathe, cyl, torus, rod } from './models';
import { ModelSkin, P } from './skin/model';
import { hoarfrost } from './materials/hoarfrost';
import { FIN, paintFin, spec } from './robots-skin';
import type { VMMats } from './viewmodels';

const half = Math.PI / 2;
const enamel = paintFin('#dddcd0', { rust: 0.05, dirt: 0.26 });
const blue = paintFin('#12577b', { rust: 0.06 });
const brass = { ...FIN.zinc, color: '#cd8439' };

// A pressure bottle with a brass fuse at the nose and a luminous button in the base.
// Local +Y is forward, both in the feed tray and in flight.
export function bottle(steel: THREE.Material, light: THREE.Material, cap: THREE.Material) {
  const k = new Kit(),
    group = new THREE.Group();
  k.add(light, cyl(0.029, 0.108, 20), at(cyl(0.018, 0.007, 16), 0, -0.067, 0));
  for (const y of [-0.053, 0.053]) {
    k.add(steel, at(cyl(0.034, 0.022, 20), 0, y, 0));
    k.add(cap, at(cyl(0.035, 0.005, 20), 0, y, 0));
  }
  for (let i = 0; i < 4; i++) {
    const a = i * half;
    k.add(steel, at(cbox(0.007, 0.095, 0.006, 0.001), Math.cos(a) * 0.029, 0, Math.sin(a) * 0.029, 0, -a));
  }
  k.add(
    cap,
    at(
      lathe(
        [
          [0.026, 0],
          [0.026, 0.006],
          [0.018, 0.014],
          [0, 0.014],
        ],
        20,
      ),
      0,
      0.064,
      0,
    ),
  );
  k.into(group);
  return group;
}

export const quenchSkin = new ModelSkin(
  'Q-10',
  1024,
  (root, m) => {
    const k = new Kit(),
      slide = new THREE.Group(),
      jacket = new Kit();
    root.add(slide);
    k.add(
      m.dark,
      P(
        prof(
          [
            [-0.093, -0.037],
            [0.24, -0.037],
            [0.28, -0.018],
            [0.26, 0.018],
            [0.095, 0.02],
            [0.068, 0.062],
            [-0.066, 0.062],
            [-0.1, 0.026],
          ],
          0.094,
          0.009,
        ),
        spec(FIN.frame),
      ),
    );
    k.add(
      m.rubber,
      P(
        prof(
          [
            [-0.04, -0.03],
            [0.035, -0.03],
            [0.01, -0.15],
            [-0.045, -0.16],
            [-0.06, -0.13],
          ],
          0.046,
          0.009,
        ),
        spec(FIN.rubber),
      ),
    );
    k.add(
      m.armor,
      at(
        P(
          cbox(0.102, 0.034, 0.152, 0.009),
          spec(blue, (p) => {
            if (p.axis === '+y') {
              p.text('Q-10', p.w * 0.62, 0.094, 0.026, '#f1f3e9', { align: 'center' });
              p.band(0.121, 0.128, '#e6a339');
              p.bolts(0.014, 0.024, 0.088, 0.024, 2, 0.004);
            }
          }),
        ),
        0,
        0.057,
        -0.005,
      ),
    );
    for (const side of [-1, 1]) {
      k.add(
        m.armor,
        at(
          P(
            prof(
              [
                [-0.084, -0.028],
                [0.13, -0.028],
                [0.16, 0.01],
                [0.074, 0.012],
                [0.05, 0.054],
                [-0.055, 0.054],
                [-0.084, 0.021],
              ],
              0.015,
              0.004,
            ),
            spec(enamel, (p) => {
              if (!p.axis.endsWith('x')) return;
              p.band(0.046, 0.059, '#175076');
              p.bolts(0.026, 0.065, 0.19, 0.065, 4, 0.004);
            }),
          ),
          side * 0.052,
          0,
          0,
        ),
      );
      k.add(
        m.steel,
        at(P(cyl(0.006, 0.31, 16), spec(FIN.chrome, undefined, { map: 'wrap' })), side * 0.048, 0.019, -0.232, half),
      );
    }
    // Machined bell, two service bands and a recessed throat.
    k.add(
      m.steel,
      at(
        P(
          lathe(
            [
              [0.037, 0],
              [0.043, 0],
              [0.043, 0.053],
              [0.057, 0.106],
              [0.057, 0.118],
              [0.052, 0.124],
              [0.036, 0.124],
              [0.036, 0.018],
            ],
            32,
          ),
          spec(
            FIN.steel,
            (p) => {
              if (p.axis === 'wrap') {
                p.brushed(0, 0, p.w, p.h, true, 65);
                p.band(0.019, 0.032, '#17364b');
              }
            },
            { map: 'wrap' },
          ),
        ),
        0,
        0.015,
        -0.406,
        -half,
      ),
    );
    for (const z of [-0.398, -0.443])
      k.add(m.steel, at(P(cyl(0.048, 0.016, 24), spec(brass, undefined, { map: 'wrap' })), 0, 0.015, z, half));
    jacket.add(
      m.armor,
      at(
        P(
          cyl(0.046, 0.129, 24),
          spec(
            blue,
            (p) => {
              if (p.axis === 'wrap') {
                p.band(0.013, 0.021, '#ecb34a');
                p.band(0.098, 0.115, '#e3e2d5');
                for (let j = 0; j < 12; j++) p.bolt((p.w * (j + 0.5)) / 12, 0.036, 0.003);
              }
            },
            { map: 'wrap' },
          ),
        ),
        0,
        0.015,
        -0.323,
        half,
      ),
    );
    for (const side of [-1, 1])
      jacket.add(
        m.armor,
        at(
          P(
            cbox(0.036, 0.019, 0.137, 0.006),
            spec(enamel, (p) => {
              if (p.axis === '+y') p.grille(0.007, 0.021, 0.022, 0.082, 7);
            }),
          ),
          side * 0.026,
          0.058,
          -0.323,
          0,
          0,
          -side * 0.48,
        ),
      );
    k.into(root);
    jacket.into(slide);
    return slide;
  },
  { edge: 0.055 },
);

export function quenchGun(m: VMMats) {
  const group = new THREE.Group(),
    muzzle = new THREE.Object3D(),
    coils = m.cyan.clone();
  const { paint, frame } = quenchSkin.materials();
  const slide = quenchSkin.build(group, { armor: paint, steel: frame, dark: frame, rubber: frame, eye: coils });
  const cap = new THREE.MeshStandardMaterial({ color: 0xc48940, roughness: 0.37, metalness: 0.7 });
  const cold = hoarfrost(new THREE.MeshStandardMaterial({ color: 0x415661, roughness: 0.47, metalness: 0.6 }), {
    cover: 0.25,
    up: 0.22,
    scale: 0.13,
  });
  const flask = bottle(cold, coils, cap);
  flask.rotation.x = -half;
  group.add(flask);
  const k = new Kit();
  // Stock tube and feed, with a pair of captive straps and a return line.
  k.add(cold, at(cyl(0.044, 0.27, 20), 0, -0.068, -0.22, half));
  for (const z of [-0.112, -0.316]) {
    k.add(m.steel, at(torus(0.045, 0.006, 8, 24), 0, -0.068, z));
    k.add(cap, at(cyl(0.009, 0.013, 12), -0.05, -0.068, z, 0, 0, half));
  }
  k.add(cap, rod([-0.05, -0.068, -0.112], [-0.05, -0.068, -0.316], 0.004, 10));
  for (const z of [-0.415, -0.471, -0.482]) k.add(cold, at(torus(0.046, 0.004, 8, 28), 0, 0.015, z));
  // Ten sight holes along the near shoulder, each backed by a light pipe.
  k.add(m.steel, at(cbox(0.021, 0.006, 0.132, 0.002), -0.037, 0.076, -0.005));
  // The bail wraps the rear of the breech. Keep it below the level of the sights.
  k.add(m.dark, at(cbox(0.11, 0.018, 0.019, 0.005), 0, 0.063, 0.078));
  for (const side of [-1, 1]) {
    k.add(m.steel, at(cbox(0.013, 0.068, 0.024, 0.004), side * 0.05, 0.036, 0.081, -0.31));
    k.add(cap, at(cyl(0.005, 0.005, 8), side * 0.05, 0.054, 0.091, half));
    k.add(m.dark, at(cbox(0.016, 0.024, 0.034, 0.004), side * 0.036, 0.077, -0.079, 0.18));
  }
  for (let i = 0; i < 4; i++) k.add(m.dark, at(cbox(0.062, 0.004, 0.009, 0.001), 0, 0.074, -0.063 + i * 0.012));
  const gauge = new Kit();
  const slot = new THREE.MeshBasicMaterial({ color: 0x060e13 });
  for (let i = 0; i < 10; i++) {
    const z = 0.05 - i * 0.012 - (i >= 5 ? 0.004 : 0);
    k.add(slot, at(new THREE.BoxGeometry(0.016, 0.001, 0.007), -0.037, 0.0793, z));
    gauge.add(coils, at(new THREE.BoxGeometry(0.013, 0.0006, 0.005), -0.037, 0.0801, z));
  }
  const bars = gauge.into(group)[0].geometry;
  const perBar = (bars.index?.count ?? bars.getAttribute('position').count) / 10;
  k.add(coils, at(torus(0.046, 0.003, 8, 32), 0, 0.015, -0.421), at(cyl(0.035, 0.006, 24), 0, 0.015, -0.51, half));
  k.into(group);
  // The firing transform also determines the trajectory. Keep it fixed while the sleeve travels.
  muzzle.position.set(0, 0.015, -0.53);
  group.add(muzzle);
  group.position.set(0.015, -0.02, 0.03);
  group.scale.setScalar(0.82);
  const cycle = (t: number, count: number) => {
    const smooth = THREE.MathUtils.smoothstep;
    const draw = smooth(t, 0, 0.2) - smooth(t, 0.47, 0.82);
    slide.position.z = draw * 0.105;
    slide.rotation.z = -0.21 * draw;
    bars.setDrawRange(0, perBar * count);
    flask.visible = count > 0 && t > 0.24;
    flask.position.set(0, 0.015 - 0.074 * (1 - smooth(t, 0.24, 0.5)), -0.188 - 0.13 * draw);
  };
  cycle(1, 10);
  return { group, muzzle, coils, cycle };
}

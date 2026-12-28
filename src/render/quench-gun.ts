// Q-10 pressure launcher. One canister at a time: the whole barrel hangs on a trunnion between the cheeks, and drops open to
// load. `quench-pose.ts` moves it, `quench-hands.ts` draws the arms that work it.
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
const paintCheek = spec(enamel, (p) => {
  if (!p.axis.endsWith('x')) return;
  p.band(0.046, 0.059, '#175076');
  p.bolts(0.026, 0.065, 0.19, 0.065, 4, 0.004);
});

/** The trunnion the barrel drops on, and the middle of a seated canister. In the gun's own frame. */
export const TRUNNION = new THREE.Vector3(0, -0.015, -0.145), SEAT = new THREE.Vector3(0, 0.015, -0.188);
/** From the middle of a canister to its button, and to the tip of its fuse. */
export const FLASK = { base: 0.0705, nose: 0.078, radius: 0.035 } as const;
export const GUN = { scale: 0.82, rest: new THREE.Vector3(0.015, -0.02, 0.03) } as const;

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
      front = new THREE.Group(),
      barrel = new THREE.Group(),
      slide = new THREE.Group(),
      jacket = new Kit(),
      b = new Kit();
    // Everything ahead of the breech face hangs from the trunnion, and is built where it lies when the gun is shut.
    front.position.copy(TRUNNION);
    barrel.position.copy(TRUNNION).negate();
    front.add(barrel);
    barrel.add(slide);
    root.add(front);
    b.add(
      m.dark,
      P(
        prof(
          [
            [0.112, -0.036],
            [0.24, -0.037],
            [0.28, -0.018],
            [0.26, 0.014],
            [0.236, -0.018],
            [0.126, -0.022],
          ],
          0.08,
          0.006,
        ),
        spec(FIN.frame),
      ),
    );
    k.add(
      m.dark,
      P(
        prof(
          [
            [-0.093, -0.037],
            [0.092, -0.037],
            [0.094, 0.02],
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
                [0.126, -0.034],
                [0.158, -0.034],
                [0.172, -0.02],
                [0.172, -0.004],
                [0.158, 0.008],
                [0.074, 0.012],
                [0.05, 0.054],
                [-0.055, 0.054],
                [-0.084, 0.021],
              ],
              0.015,
              0.004,
            ),
            paintCheek,
          ),
          side * 0.052,
          0,
          0,
        ),
      );
      b.add(
        m.steel,
        at(P(cyl(0.0042, 0.276, 16), spec(FIN.chrome, undefined, { map: 'wrap' })), side * 0.0405, 0.015, -0.249, half),
      );
      // The trunnion's cap: what the barrel's whole weight swings on.
      k.add(
        m.steel,
        at(
          P(
            lathe([[0, 0], [0.0155, 0], [0.0155, 0.004], [0.012, 0.008], [0.007, 0.008], [0.006, 0.0055], [0, 0.0055]], 24),
            spec(brass, undefined, { map: 'wrap' }),
          ),
          side * 0.0585,
          TRUNNION.y,
          TRUNNION.z,
          0,
          0,
          -side * half,
        ),
      );
    }
    // The collar a canister goes in through, bevelled to guide it, and the cup of the breech face that shuts on it.
    b.add(
      m.steel,
      at(
        P(
          lathe([[0.0365, 0], [0.0445, 0], [0.0445, 0.016], [0.0415, 0.021], [0.0385, 0.021], [0.0365, 0.017], [0.0365, 0]], 32),
          spec(brass, undefined, { map: 'wrap' }),
        ),
        0,
        SEAT.y,
        -0.137,
        half,
      ),
    );
    k.add(
      m.steel,
      at(
        P(
          lathe([[0, 0], [0.012, 0], [0.014, 0.004], [0.027, 0.004], [0.029, 0.008], [0.036, 0.008], [0.0375, 0]], 32),
          spec(FIN.steel, undefined, { map: 'wrap' }),
        ),
        0,
        SEAT.y,
        -0.0925,
        -half,
      ),
    );
    // Machined bell, two service bands and a recessed throat.
    b.add(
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
      b.add(m.steel, at(P(cyl(0.048, 0.016, 24), spec(brass, undefined, { map: 'wrap' })), 0, 0.015, z, half));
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
    b.into(barrel);
    jacket.into(slide);
    return { front, barrel, slide };
  },
  { edge: 0.055 },
);

/** What the pose asks of the gun's moving parts. `QUENCH_SHUT` is a loaded gun at rest. */
export interface QuenchParts {
  /** radians the barrel has dropped */
  hinge: number;
  /** metres the jacket has run back, and radians it has turned */
  jacket: number;
  twist: number;
  /** the canister in the chamber, and how far it stands out of it */
  flask: 'fresh' | 'spent' | null;
  out: number;
  /** how far each coil has charged, breech to muzzle, 0..1 (over 1: the flash as it is ready) */
  coils: readonly [number, number, number];
}
export const QUENCH_SHUT: QuenchParts = { hinge: 0, jacket: 0, twist: 0, flask: 'fresh', out: 0, coils: [1, 1, 1] };

let liquid: THREE.CanvasTexture | null = null;
/** Liquid nitrogen behind frosted glass: bright where it boils, dark in the folds. */
function nitrogen() {
  const m = new THREE.MeshStandardMaterial({ color: 0x0a2733, roughness: 0.16, metalness: 0, emissive: 0x9cecff, emissiveIntensity: 1.7 });
  if (typeof document === 'undefined') return m;
  if (!liquid) {
    const S = 256, c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d')!;
    x.fillStyle = '#1d5a72';
    x.fillRect(0, 0, S, S);
    x.globalCompositeOperation = 'lighter';
    // folds of boiling liquid, drawn out along the glass, then the bubbles in it
    for (let i = 0; i < 260; i++) {
      const u = (i * 97.3) % S, v = (i * 61.7) % S, bubble = i > 90, r = bubble ? 1.5 + ((i * 7) % 5) : 16 + ((i * 29) % 34);
      for (const a of [0, S, -S]) {
        const g = x.createRadialGradient(0, 0, bubble ? r * 0.45 : 0, 0, 0, r);
        g.addColorStop(0, bubble ? 'rgba(190,245,255,.3)' : i % 4 ? 'rgba(40,120,150,.22)' : 'rgba(170,240,255,.3)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.setTransform(1, 0, 0, bubble ? 1 : 1.7, u + a, v);
        x.fillStyle = g;
        x.fillRect(-r, -r, 2 * r, 2 * r);
      }
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
    liquid = new THREE.CanvasTexture(c);
    liquid.wrapS = liquid.wrapT = THREE.RepeatWrapping;
    liquid.repeat.setScalar(1 / 3); // kit shapes repeat three times
    liquid.anisotropy = 4;
    liquid.colorSpace = THREE.SRGBColorSpace;
  }
  m.emissiveMap = liquid;
  return m;
}

/** The materials of a canister held close to the eye: charged, and shot (boiled dry and furred white). */
export function flaskMaterials() {
  const cap = new THREE.MeshStandardMaterial({ color: 0xc48940, roughness: 0.37, metalness: 0.7 });
  const cold = hoarfrost(new THREE.MeshStandardMaterial({ color: 0x415661, roughness: 0.47, metalness: 0.6 }), { cover: 0.25, up: 0.22, scale: 0.13 });
  const rime = hoarfrost(new THREE.MeshStandardMaterial({ color: 0x5d6f79, roughness: 0.6, metalness: 0.4 }), { cover: 0.55, up: 0.22, scale: 0.13 });
  return { cap, cold, rime, liquid: nitrogen() };
}
export type FlaskMaterials = ReturnType<typeof flaskMaterials>;

export function quenchGun(m: VMMats, flasks = flaskMaterials()) {
  const group = new THREE.Group(),
    muzzle = new THREE.Object3D(),
    coils = m.cyan.clone();
  const { paint, frame } = quenchSkin.materials();
  const { front, barrel, slide } = quenchSkin.build(group, { armor: paint, steel: frame, dark: frame, rubber: frame, eye: coils });
  const { cap, cold } = flasks;
  const fresh = bottle(cold, flasks.liquid, cap), spent = bottle(flasks.rime, flasks.rime, flasks.rime);
  for (const f of [fresh, spent]) { f.rotation.x = -half; barrel.add(f); }
  spent.visible = false;
  const k = new Kit(), b = new Kit();
  // Stock tube and feed, with a pair of captive straps and a return line.
  b.add(cold, at(cyl(0.044, 0.2, 20), 0, -0.068, -0.254, half));
  for (const z of [-0.176, -0.33]) {
    b.add(m.steel, at(torus(0.045, 0.006, 8, 24), 0, -0.068, z));
    b.add(cap, at(cyl(0.009, 0.013, 12), -0.05, -0.068, z, 0, 0, half));
  }
  b.add(cap, rod([-0.05, -0.068, -0.176], [-0.05, -0.068, -0.33], 0.004, 10));
  for (const z of [-0.415, -0.471, -0.482]) b.add(cold, at(torus(0.046, 0.004, 8, 28), 0, 0.015, z));
  // Ten sight holes along the near shoulder, each backed by a light pipe.
  k.add(m.steel, at(cbox(0.021, 0.006, 0.132, 0.002), -0.037, 0.076, -0.005));
  // The bail wraps the rear of the breech. Keep it below the level of the sights.
  k.add(m.dark, at(cbox(0.11, 0.018, 0.019, 0.005), 0, 0.063, 0.078));
  for (const side of [-1, 1]) {
    k.add(m.steel, at(cbox(0.013, 0.068, 0.024, 0.004), side * 0.05, 0.036, 0.081, -0.31));
    k.add(cap, at(cyl(0.005, 0.005, 8), side * 0.05, 0.054, 0.091, half));
    k.add(m.dark, at(cbox(0.016, 0.024, 0.034, 0.004), side * 0.036, 0.077, -0.064, 0.18));
  }
  for (let i = 0; i < 4; i++) k.add(m.dark, at(cbox(0.062, 0.004, 0.009, 0.001), 0, 0.074, -0.063 + i * 0.012));
  const gauge = new Kit(), pips = coils.clone();
  pips.emissiveIntensity = 1;
  const slot = new THREE.MeshBasicMaterial({ color: 0x060e13 });
  for (let i = 0; i < 10; i++) {
    const z = 0.05 - i * 0.012 - (i >= 5 ? 0.004 : 0);
    k.add(slot, at(new THREE.BoxGeometry(0.016, 0.001, 0.007), -0.037, 0.0793, z));
    gauge.add(pips, at(new THREE.BoxGeometry(0.013, 0.0006, 0.005), -0.037, 0.0801, z));
  }
  const bars = gauge.into(group)[0].geometry;
  const perBar = (bars.index?.count ?? bars.getAttribute('position').count) / 10;
  b.add(coils, at(torus(0.046, 0.003, 8, 32), 0, 0.015, -0.421), at(cyl(0.035, 0.006, 24), 0, 0.015, -0.51, half));
  // Three windings round the chamber. They charge one after another, and all three alight is a gun that will fire.
  const wound = [-0.168, -0.2, -0.232].map((z) => {
    const mat = coils.clone();
    b.add(mat, at(torus(0.0395, 0.0028, 8, 36), 0, SEAT.y, z), at(torus(0.0395, 0.0028, 8, 36), 0, SEAT.y, z - 0.0068));
    b.add(m.dark, at(cbox(0.012, 0.01, 0.018, 0.002), 0, SEAT.y - 0.0415, z - 0.0034));
    return mat;
  });
  k.into(group);
  b.into(barrel);
  // The firing transform also determines the trajectory: a shut gun has it exactly here.
  muzzle.position.set(0, 0.015, -0.53);
  group.add(muzzle);
  group.position.copy(GUN.rest);
  group.scale.setScalar(GUN.scale);
  const work = (p: QuenchParts, count: number) => {
    front.rotation.x = -p.hinge;
    slide.position.z = p.jacket;
    slide.rotation.z = -p.twist;
    bars.setDrawRange(0, perBar * count);
    fresh.visible = p.flask === 'fresh';
    spent.visible = p.flask === 'spent';
    for (const f of [fresh, spent]) f.position.set(SEAT.x, SEAT.y, SEAT.z + p.out);
    wound.forEach((w, i) => { w.emissiveIntensity = 0.05 + 1.5 * p.coils[i]!; });
    coils.emissiveIntensity = 0.08 + 1.2 * p.coils[2];
  };
  work(QUENCH_SHUT, 10);
  return { group, muzzle, coils, work, barrel };
}

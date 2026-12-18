import * as THREE from 'three';
import { BLADES, type Blade } from './foliage-leaves';

export const SPECIES = ['lettuce', 'tomato', 'bean', 'citrus', 'fig', 'wheat', 'rice', 'herbs', 'fern', 'moss', 'seedlings'] as const;
export const HANGING_CROPS = ['hanging-bean', 'hanging-pea', 'hanging-cucumber', 'hanging-sweet-potato'] as const;
export type Species = typeof SPECIES[number] | 'romaine' | 'basil' | typeof HANGING_CROPS[number];
export const hangs = (species: Species) => species.startsWith('hanging-');
export type PlantPartKind = 'blade' | 'stem' | 'fruit';
export interface PlantPart {
  kind: PlantPartKind;
  a: THREE.Vector3;
  b: THREE.Vector3;
  width: number;
  roll: number;
  color: THREE.Color;
  blade: number;
  detail: boolean;
  parent: number;
  /** Grown only for the near, full-detail version of the plant (Foliage's hero tier). */
  hero?: boolean;
  /** Drawn only in the base tiers: the hero version replaces it with something better. */
  base?: boolean;
}

export function plantRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2, GOLDEN = 2.3999632;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const step = (p: THREE.Vector3, azimuth: number, run: number, rise: number) =>
  v(p.x + Math.cos(azimuth) * run, p.y + rise, p.z + Math.sin(azimuth) * run);

export const PLANT_HEIGHT: Record<Species, number> = {
  lettuce: 0.44, romaine: 0.65, tomato: 2.15, bean: 2.25, citrus: 2.1, fig: 2.2,
  wheat: 1.05, rice: 0.84, herbs: 0.55, fern: 0.94, moss: 0.13, seedlings: 0.16, basil: 0.53,
  'hanging-bean': 2.6, 'hanging-pea': 1.9, 'hanging-cucumber': 2.3, 'hanging-sweet-potato': 2.9,
};

/** Hand-authored growth habits, generated from each plant's seed.
 * Parent links make it possible to break a twig and drop the leaves and fruit it supports. */
export function growPlant(species: Species, seed: number, frozen: boolean, size: number, root: THREE.Vector3, yaw: number,
  spread = 1, hero = false) {
  const random = plantRandom(seed), parts: PlantPart[] = [];
  // Hero growth draws from its own stream, so the plant every tier shares is identical with or without it.
  const extra = plantRandom(seed ^ 0x5bd1e995), x = (lo: number, hi: number) => lo + extra() * (hi - lo);
  const heroFrom = () => parts.length;
  const r = (lo: number, hi: number) => lo + random() * (hi - lo);
  const origin = v(0, 0, 0), axis = v(0, 1, 0);
  const scale = v(size * spread, size, size * spread);
  const add = (kind: PlantPartKind, a: THREE.Vector3, b: THREE.Vector3, width: number, color: THREE.Color, parent: number, blade = 0, detail = false, roll = 0) => {
    const a1 = a.clone(), b1 = b.clone();
    a1.multiply(scale).applyAxisAngle(axis, yaw).add(root);
    b1.multiply(scale).applyAxisAngle(axis, yaw).add(root);
    parts.push({ kind, a: a1, b: b1, width: width * scale.x, color, blade, detail, parent, roll });
    return parts.length - 1;
  };
  const stem = (a: THREE.Vector3, b: THREE.Vector3, width: number, parent: number, woody = false) =>
    add('stem', a, b, width, new THREE.Color(woody ? (frozen ? 0x565e53 : 0x675647)
      : (frozen ? 0x537963 : 0x678046)).multiplyScalar(r(0.71, 1.28)), parent);
  const leaf = (kind: Blade, a: THREE.Vector3, b: THREE.Vector3, width: number, parent: number, detail = false) => {
    const color = new THREE.Color().setRGB(r(0.82, 1.18), r(0.81, 1.18), r(0.82, 1.12));
    return add('blade', a, b, width, color, parent, BLADES.indexOf(kind), detail, r(-0.68, 0.68));
  };
  const fruit = (a: THREE.Vector3, b: THREE.Vector3, width: number, color: number, parent: number, detail = false) =>
    add('fruit', a, b, width, new THREE.Color(color).lerp(new THREE.Color(0x8eaba6), frozen ? 0.46 : 0)
      .multiplyScalar(r(0.78, 1.17)), parent, 0, detail);
  const sprig = (a: THREE.Vector3, angle: number, kind: Blade, length: number, width: number, parent: number, rise = 0, detail = false) => {
    const base = step(a, angle, length * 0.22, 0.03);
    const petiole = stem(a, base, Math.min(0.013, width * 0.095), parent);
    leaf(kind, base, step(base, angle, length, rise), width, petiole, detail);
  };

  switch (species) {
    case 'hanging-bean':
    case 'hanging-pea':
    case 'hanging-cucumber':
    case 'hanging-sweet-potato': {
      const pea = species === 'hanging-pea', bean = species === 'hanging-bean';
      const kind: Blade = pea ? 'herb' : bean ? 'bean' : species === 'hanging-cucumber' ? 'cucumber' : 'heart';
      const span = PLANT_HEIGHT[species];
      const nodes = pea ? 10 : 13, phase = r(0, TAU), drift = r(-0.31, 0.31);
      let last = origin, parent = -1;
      for (let i = 0; i <= nodes; i++) {
        const t = i / nodes, side = i % 2 ? 1 : -1;
        // The stem first goes over the tray lip, then hangs; it never reverses back toward the roots.
        const at = v(Math.min(0.35, t * 2.5) + t * Math.sin(t * 9 + phase) * 0.08,
          0.12 * Math.sin(Math.min(1, t * 4) * Math.PI) - Math.max(0, (t - 0.15) / 0.85) * span * 0.94,
          drift * t + t * Math.sin(t * 12 + phase) * 0.18);
        if (i) parent = stem(last, at, 0.027 * (1 - t * 0.83), parent);
        last = at;
        const knee = at.clone().add(v(r(-0.08, 0.04), r(-0.06, 0.03), side * r(0.08, 0.15)));
        const petiole = stem(at, knee, 0.013 * (1 - t * 0.53), parent);
        const fullness = (1 - t * 0.54) * r(1.05, 1.42);
        for (let j = 0; j < (pea || bean ? 3 : 2); j++) {
          const spread = (j - 0.72) * r(0.12, 0.23);
          const edge = knee.clone().add(v(spread * fullness * 0.46, -(pea ? 0.21 : 0.40) * fullness,
            side * (0.27 + j * 0.057) * fullness));
          leaf(kind, knee, edge, (pea ? 0.21 : bean ? 0.36 : 0.51) * fullness, petiole, j === 2);
        }
        if (i > 2 && i % 4 === 0 && (pea || species === 'hanging-cucumber')) {
          let tip = knee, twig = petiole;
          for (let j = 1; j <= 6; j++) {
            const a = j * 1.2;
            const next = knee.clone().add(v(Math.cos(a) * j * 0.009, -j * 0.034, side * (j * 0.026 + Math.sin(a) * 0.046)));
            twig = stem(tip, next, 0.007 * (1 - j * 0.11), twig);
            tip = next;
          }
        }
        if (hero && i > 0) {
          const first = heroFrom();
          // Tendrils coil off the vine at most nodes, tighter toward the tip.
          if ((pea || species === 'hanging-cucumber' || bean) && i % 4 === 1) {
            let tip = at, twig = parent;
            const turns = x(1.2, 1.9), r0 = x(0.03, 0.05), drop = x(0.12, 0.22);
            for (let j = 1; j <= 5; j++) {
              const a = j / 5 * turns * TAU + phase, rr = r0 * (1 - j / 8);
              const next = at.clone().add(v(Math.cos(a) * rr + 0.02, -drop * j / 5, -side * (0.05 + j * 0.02) + Math.sin(a) * rr));
              twig = stem(tip, next, 0.005 * (1 - j * 0.1), twig);
              tip = next;
            }
          }
          if ((bean || pea) && i % 3 === 1 && t > 0.2) {
            // Slim pods on short stalks, and a few white blossoms further down the vine.
            for (let j = 0; j < (bean ? 2 : 3); j++) {
              const stalkEnd = knee.clone().add(v(x(-0.03, 0.03), -x(0.03, 0.05), side * x(0.02, 0.06)));
              const stalk = stem(knee, stalkEnd, 0.004, petiole);
              const length = (bean ? x(0.14, 0.2) : x(0.07, 0.1)) * span / PLANT_HEIGHT[species];
              add('stem', stalkEnd, stalkEnd.clone().add(v(x(-0.025, 0.025), -length, side * x(0.0, 0.035))),
                bean ? x(0.012, 0.015) : x(0.016, 0.02), new THREE.Color(frozen ? 0x5d8a6c : 0x6f9a44).multiplyScalar(x(0.85, 1.12)), stalk);
            }
          }
          if ((bean || pea) && i % 3 === 2 && t > 0.45) {
            const centre = knee.clone().add(v(0.02, -0.03, side * 0.05));
            const pedicel = stem(knee, centre, 0.003, petiole);
            for (let k = 0; k < 5; k++) {
              const a = k * TAU / 5 + x(-0.2, 0.2);
              add('blade', centre, centre.clone().add(v(Math.cos(a) * 0.028, -0.012, Math.sin(a) * 0.028)), 0.024,
                new THREE.Color().setRGB(x(0.92, 1.05), x(0.95, 1.05), x(0.9, 1.0)), pedicel, BLADES.indexOf('blossom'), false, a);
            }
          }
          if (species === 'hanging-cucumber' && i % 4 === 2) {
            const neck = knee.clone().add(v(0.01, -0.04, side * 0.03));
            const stalk = stem(knee, neck, 0.005, petiole);
            add('stem', neck, neck.clone().add(v(x(-0.02, 0.02), -x(0.09, 0.13), side * x(0.0, 0.03))), x(0.026, 0.034),
              new THREE.Color(frozen ? 0x45705a : 0x4d7a35).multiplyScalar(x(0.85, 1.1)), stalk);
          }
          for (let k = first; k < parts.length; k++) parts[k]!.hero = true;
        }
      }
      break;
    }
    case 'romaine':
    case 'lettuce':
    case 'seedlings': {
      const seedling = species === 'seedlings';
      const romaine = species === 'romaine';
      const n = seedling ? 5 : romaine ? 13 : 21;
      for (let i = 0; i < n; i++) {
        const a = i * GOLDEN + r(-0.18, 0.18), k = 1 - i / n;
        const base = step(origin, a, seedling ? 0.009 : 0.04, seedling ? 0.035 : 0.02 + (1 - k) * 0.09);
        const stalk = stem(origin, base, seedling ? 0.005 : 0.012, -1);
        leaf(seedling ? (i < 2 ? 'seed' : 'herb') : 'lettuce', base,
          step(base, a, (seedling ? 0.095 : romaine ? 0.32 : 0.46) * (0.36 + k * 0.64),
            r(0.06, 0.12) + (romaine ? 0.14 + (1 - k) * 0.32 : seedling ? 0 : (1 - k) * 0.16)),
          (seedling ? 0.053 : romaine ? 0.31 : 0.35) * (0.42 + k * 0.58), stalk, i > n * 0.72);
      }
      if (hero && !seedling) {
        // Up close the head grows from one pale core: its leaf stalks are hidden under the leaves anyway.
        for (const p of parts) if (p.kind === 'stem') p.base = true;
        // The tight heart of young leaves, cupped and upright in the middle of the head.
        const first = heroFrom();
        add('stem', v(0, -0.02, 0), v(0, 0.075, 0), 0.075, new THREE.Color(frozen ? 0x9fb8a6 : 0xb8cf9a), -1);
        for (let i = 0; i < 4; i++) {
          const a = i * GOLDEN * 1.6 + x(-0.2, 0.2), base = step(origin, a, 0.012, 0.06);
          leaf('lettuce', base, step(base, a, x(0.05, 0.09), x(0.16, 0.24) * (romaine ? 1.4 : 1)), x(0.11, 0.16), -1);
        }
        for (let k = first; k < parts.length; k++) parts[k]!.hero = true;
      }
      break;
    }
    case 'tomato':
    case 'bean': {
      const tomato = species === 'tomato';
      let p = origin, trunk = -1;
      for (let i = 0; i < 11; i++) {
        const a = i * GOLDEN, top = v(Math.cos(a) * 0.037, (i + 1) * 0.195, Math.sin(a) * 0.036);
        trunk = stem(p, top, (tomato ? 0.032 : 0.019) * (1 - i * 0.054), trunk);
        p = top;
        if (i === 10) break;
        const length = r(0.31, 0.52) * (1 - i * 0.033);
        const outer = step(p, a, length, r(-0.095, 0.17));
        const rachis = stem(p, outer, tomato ? 0.013 : 0.01, trunk);
        if (tomato) {
          for (let j = 0; j < 3; j++) for (const side of [-1, 1]) {
            const k = (j + 1) / 4;
            const start = p.clone().lerp(outer, k);
            sprig(start, a + side * r(0.62, 1.35), 'tomato', length * r(0.39, 0.61) * (1 - k * 0.25), length * 0.25, rachis, r(-0.14, 0.042), j === 2);
          }
          leaf('tomato', outer, step(outer, a, length * 0.55, -0.055), length * 0.28, rachis);
        } else {
          for (const side of [-1, 0, 1]) sprig(outer, a + side * 0.89, 'bean', length * r(0.46, 0.88), length * r(0.33, 0.49), rachis, r(-0.14, 0.09));
          // The climbing tip coils around the grow string.
          if (i > 5) {
            let last = p, curl = trunk;
            for (let j = 0; j < 6; j++) {
              const next = step(p, j * 0.89, 0.04, j * 0.018);
              curl = stem(last, next, 0.007 - j * 0.0006, curl);
              last = next;
            }
          }
        }
        if (i % 3 !== 1) continue;
        const cluster = step(p, a - 1.1, length * 0.63, -0.11);
        const peduncle = stem(p, cluster, 0.013, trunk);
        for (let j = 0; j < (tomato ? 4 : 2); j++) {
          const calyx = step(cluster, a + j * 1.8, r(0.045, 0.10), r(-0.12, -0.03));
          const stalk = stem(cluster, calyx, 0.009, peduncle);
          const tip = step(calyx, a + j * 1.2, tomato ? 0.02 : r(0.035, 0.095), tomato ? r(-0.13, -0.075) : r(-0.26, -0.18));
          const skin = tomato ? [0xd24325, 0xcb502d, 0xde7a2e, 0x8b9d41][(j + i) % 4] : 0x78983c;
          const fruitId = fruit(calyx, tip, tomato ? r(0.078, 0.128) : r(0.021, 0.03), skin, stalk);
          if (tomato) for (let m = 0; m < 5; m++) leaf('grain', calyx, step(calyx, m * TAU / 5, 0.052, -0.021), 0.022, fruitId, true);
        }
      }
      break;
    }
    case 'citrus':
    case 'fig': {
      const fig = species === 'fig', knee = v(-0.026, 0.26, 0.032);
      let leader = stem(origin, knee, fig ? 0.184 : 0.157, -1, true);
      let fork = v(-0.085, 0.55, 0.063);
      leader = stem(knee, fork, fig ? 0.146 : 0.118, leader, true);
      for (let i = 0; i < 8; i++) {
        const a = i * GOLDEN + r(-0.26, 0.26), k = i / 8, spread = (1 - k * k) * r(0.57, 0.92);
        const angle = a + r(-0.39, 0.39);
        const elbow = step(fork, a, spread * 0.29, r(0.07, 0.21));
        const crotch = step(elbow, angle, spread * 0.30, r(0.08, 0.27));
        const end = step(crotch, angle + r(-0.42, 0.42), spread * 0.44, r(0.15, 0.45));
        const branch = stem(fork, elbow, (0.079 - k * 0.037) * (fig ? 1.15 : 1), leader, true);
        const middle = stem(elbow, crotch, 0.058 - k * 0.027, branch, true);
        const extension = stem(crotch, end, 0.038 - k * 0.018, middle, true);
        for (let j = 0; j < 6; j++) {
          const theta = angle + (j % 2 ? 1.14 : -0.83) + r(-0.38, 0.31);
          const base = j === 0 ? elbow.clone().lerp(crotch, 0.75) : crotch.clone().lerp(end, (j + 1) / 6);
          const joint = step(base, theta, r(0.10, 0.18), r(0.045, 0.19));
          const crown = step(joint, theta + r(-0.3, 0.3), r(0.12, 0.27), r(0.02, 0.18));
          const lowerTwig = stem(base, joint, r(0.014, 0.023), j === 0 ? middle : extension, true);
          const twig = stem(joint, crown, r(0.008, 0.015), lowerTwig, true);
          for (let m = 0; m < (fig ? 4 : 6); m++) {
            const p = m === 0 ? base.clone().lerp(joint, 0.62) : joint.clone().lerp(crown, m / (fig ? 3 : 5));
            const len = r(0.24, 0.39) * (fig ? 1.1 : 0.83);
            sprig(p, theta + m * r(1.65, 2.27), fig ? 'fig' : 'citrus', len, len * (fig ? 0.85 : 0.53),
              m === 0 ? lowerTwig : twig, r(-0.16, 0.11), m > (fig ? 2 : 3));
          }
          if (j % 2 === 0 && i < 6 && random() < 0.54) {
            const at = step(crown, theta, 0.035, -0.064);
            const pedicel = stem(crown, at, 0.012, twig);
            fruit(at, step(at, theta, 0.011, fig ? -0.081 : -0.129), fig ? 0.063 : 0.125,
              fig ? (random() > 0.4 ? 0x684456 : 0x758344) : (random() > 0.23 ? 0xe99726 : 0x8d9a37), pedicel);
          }
        }
        if (i < 7) {
          const next = step(fork, a + 2, r(0.027, 0.098), r(0.105, 0.162));
          leader = stem(fork, next, 0.111 - i * 0.012, leader, true);
          fork = next;
        }
      }
      break;
    }
    case 'wheat':
    case 'rice': {
      const rice = species === 'rice';
      for (let i = 0; i < 4; i++) {
        const a = i * GOLDEN + r(0, 0.7), height = r(0.66, 0.91) * (rice ? 0.85 : 1);
        const joint = step(origin, a, r(0.028, 0.08), height * 0.49);
        const stemId = stem(origin, joint, 0.012, -1);
        const neck = step(joint, a, r(0.036, 0.11), height * 0.51);
        const upper = stem(joint, neck, 0.009, stemId);
        leaf('grain', joint, step(joint, a, r(0.17, 0.33), r(0.14, 0.31)), r(0.036, 0.054), stemId);
        const lower = origin.clone().lerp(joint, 0.52);
        leaf('grain', lower, step(lower, a + 2.1, r(0.2, 0.31), r(0.22, 0.41)), 0.046, stemId, true);
        const tip = step(neck, a, rice ? 0.18 : 0.018, rice ? -0.11 : 0.19);
        const spike = stem(neck, tip, 0.016, upper);
        if (!rice) fruit(neck, tip, 0.046, 0xb1a658, spike);
        for (let j = 0; j < (rice ? 6 : 7); j++) {
          const grain = neck.clone().lerp(tip, (j + 1) / 8), theta = j * GOLDEN;
          const hull = step(grain, theta, rice ? 0.045 : 0.026, rice ? -0.053 : 0.048);
          fruit(grain, hull, rice ? 0.018 : 0.024, rice ? 0xb0aa62 : 0xc3a971, spike, !rice || j % 2 === 1);
          if (!rice) leaf('grain', hull, step(hull, theta, 0.028, r(0.062, 0.11)), 0.005, spike, true);
        }
      }
      break;
    }
    case 'basil': {
      for (let i = 0; i < 4; i++) {
        const azimuth = i * GOLDEN + r(-0.35, 0.35);
        const base = step(origin, azimuth, r(0.10, 0.18), 0.14 + i * 0.08);
        const stalk = stem(origin, base, 0.017, -1);
        for (let j = 0; j < 3; j++) {
          const a = azimuth + (j - 1) * 1.11;
          leaf('herb', base, step(base, a, r(0.15, 0.29), r(0.02, 0.12)), r(0.12, 0.19), stalk, j === 1);
        }
      }
      break;
    }
    case 'herbs':
    case 'fern': {
      const fern = species === 'fern';
      for (let i = 0; i < (fern ? 8 : 9); i++) {
        const a = i * GOLDEN, reach = fern ? r(0.42, 0.87) : r(0.14, 0.33), rise = fern ? r(0.38, 0.69) : r(0.24, 0.48);
        const joint = step(origin, a, reach * 0.33, rise * 0.72);
        const top = step(origin, a, reach, rise);
        const lower = stem(origin, joint, fern ? 0.014 : 0.018, -1);
        const upper = stem(joint, top, 0.01, lower);
        for (let j = 0; j < (fern ? 11 : 5); j++) {
          const k = j / (fern ? 11 : 5);
          const base = origin.clone().lerp(joint, Math.min(1, k * 2)).lerp(top, Math.max(0, k * 2 - 1));
          const length = (fern ? 0.235 : 0.23) * (0.28 + Math.sin(k * Math.PI * 0.93 + 0.28) * 0.72);
          for (const side of [-1, 1]) leaf(fern ? 'fern' : 'herb', base,
            step(base, a + side * (1.07 - k * 0.47), length * r(0.88, 1.12), r(-0.025, 0.035)),
            length * (fern ? 0.29 : 0.62), k < 0.5 ? lower : upper, fern && j % 3 === 1);
        }
        leaf(fern ? 'fern' : 'herb', top, step(top, a, 0.12, 0.023), 0.054, upper);
      }
      break;
    }
    case 'moss': {
      for (let i = 0; i < 32; i++) {
        const base = v(r(-0.14, 0.14), r(-0.11, 0.11), r(-0.01, 0.043));
        const tip = v(base.x + r(-0.042, 0.042), base.y + r(0.03, 0.12), base.z + r(0.01, 0.076));
        leaf('moss', base, tip, r(0.028, 0.076), -1, i % 3 === 0);
      }
      break;
    }
  }
  if (frozen) {
    const n = parts.length;
    for (let i = 0; i < n; i++) {
      const p = parts[i];
      if (p.kind !== 'stem' || p.width < 0.014 || random() < 0.54) continue;
      const a = p.a.clone().lerp(p.b, r(0.38, 0.92));
      const b = step(a, r(0, TAU), p.width * r(0.6, 1.6), -p.width * r(1.3, 3.8));
      parts.push({ kind: 'blade', a, b, width: p.width * r(0.68, 1.27),
        color: new THREE.Color(0xe7f4ff), blade: BLADES.indexOf('rime'), detail: true, parent: i, roll: r(0, TAU), hero: p.hero });
    }
  }
  return parts;
}

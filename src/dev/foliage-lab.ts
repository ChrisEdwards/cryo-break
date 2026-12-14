// Both sides of a cultivation trial, available outside the campaign save at ?level=foliage-lab.
import { at, cbox, cyl, plan, rod, sphere, torus, taper } from '../render/models';
import { hullMonitor } from '../game/furniture';
import type { FoliageBedDef } from '../render/foliage';
import type { LevelBuilder, V3 } from '../game/level';
import type { LevelDef } from '../levels/types';

function reservoir(b: LevelBuilder, x: number, frozen: boolean) {
  const z = 5.63, fill = 1.01, depth = frozen ? 0.82 : 0.55, lightX = frozen ? -0.25 : 0.27;
  const p = (a: number, y: number, c: number): V3 => [x + a, y, z + c];
  const outline: [number, number][] = [[-0.71, -1.73], [0.66, -1.73], [1.11, -1.30], [1.11, 1.18],
    [0.76, 1.73], [-0.66, 1.73], [-1.11, 1.26], [-1.11, -1.30]];
  const paint = frozen ? 'paintTeal' : 'paintCream', id = frozen ? 'offline-reservoir' : 'irrigation-reservoir';
  b.solid('hullDark', at(plan(outline, fill - depth - 0.016, 0.045), ...p(0, 0, 0)), 'hull');
  b.waterTank({ id, pos: p(0, fill, 0), depth, outline, frozen, seed: frozen ? 17 : 23, light: [lightX, 1.49, -0.08],
    lightColor: frozen ? 0xb2d3e2 : 0xffecd1, tint: frozen ? 0x619bab : 0x7abc9a });
  if (frozen) b.solid('ice', at(plan(outline, 0.12, 0), ...p(0, fill - 0.126, 0)), 'hull');
  for (let i = 0; i < outline.length; i++) {
    const [a, c] = outline[i], [d, f] = outline[(i + 1) % outline.length];
    const dx = d - a, dz = f - c, yaw = Math.atan2(-dz, dx), len = Math.hypot(dx, dz);
    const edge = (offset: number, y: number) => p((a + d) / 2 + dz / len * offset, y, (c + f) / 2 - dx / len * offset);
    b.solid(paint, at(cbox(len + 0.10, 0.89, 0.115, 0.028), ...edge(0.066, 0.62), 0, yaw), 'hull');
    b.geo('steel', at(cbox(len + 0.125, 0.067, 0.15, 0.021), ...edge(0.025, 1.08), 0, yaw));
    b.geo('hull', at(cbox(len + 0.08, 0.11, 0.125, 0.022), ...edge(0.045, 0.30), 0, yaw));
    for (const t of [0.29, 0.71]) b.geo('steel', at(cyl(0.019, 0.017, 6), ...p(a + dx * t, 1.12, c + dz * t)));
  }
  for (const side of [-1, 1]) for (const rz of [-1.21, 1.21]) {
    b.geo('steel', rod(p(side * 0.74, 0.31, rz), p(side * 0.93, 0.04, rz), 0.065, 10));
    b.geo('hull', at(cbox(0.29, 0.093, 0.23, 0.030), ...p(side * 0.93, 0.05, rz)));
  }
  // Overhead wet-location light, with a matching reflection on the fill.
  b.geo('hull', at(cbox(0.40, 0.14, 2.29, 0.055), ...p(lightX, 2.58, -0.08)));
  b.glow(at(cbox(0.22, 0.030, 2.10, 0.012), ...p(lightX, 2.50, -0.08)), frozen ? 0xb2d3e2 : 0xffecd1, 2.65);
  b.lamp(p(lightX, 2.45, -0.08), frozen ? 0xa7dfe9 : 0xffe6bd, 12, 5);
  for (const rz of [-1, 0.84]) b.geo('pipe', rod(p(lightX, 2.61, rz), p(lightX, 5.9, rz), 0.022, 8));

  // Both tanks have the same return head. Only the warm tank is running.
  const waterHead = p(0.57, 1.74, -0.94);
  b.geo('pipe', rod(p(0.91, 0.18, -1.75), p(0.91, 1.88, -1.75), 0.082, 14));
  b.geo('pipe', rod(p(0.91, 1.88, -1.75), p(0.91, 1.88, -0.94), 0.079, 14));
  b.geo('pipe', rod(p(0.91, 1.88, -0.94), p(0.57, 1.88, -0.94), 0.079, 14));
  for (const head of [p(0.91, 1.88, -1.75), p(0.91, 1.88, -0.94), p(0.57, 1.88, -0.94)]) {
    b.geo('pipe', at(sphere(0.079, 14, 8), ...head));
  }
  b.geo('steel', rod(p(0.57, 1.88, -0.94), waterHead, 0.085, 15));
  b.geo('rubber', at(cyl(0.063, 0.023, 14), ...waterHead));
  b.geo('hazard', at(torus(0.105, 0.016, 8, 24), ...p(0.91, 1.43, -1.75), 0, Math.PI / 2));
  if (frozen) {
    for (const [a, c, len] of [[0.60, -0.95, 0.24], [0.53, -0.90, 0.12], [0.62, -1, 0.40]]) {
      b.geo('ice', at(cyl(0.003, len, 8, 0.024), ...p(a, 1.75 - len / 2, c), 0.06, 0, -0.071));
    }
    b.waterFlow({ kind: 'mist', from: p(0.54, 1.10, -0.91), to: p(-1.2, 1.26, 0.51), width: 1.02, tint: 0xabd9e5, phase: 2 });
  } else {
    const drip = p(0.08, 1.96, 0.66);
    b.geo('steel', rod(p(0.08, 2.61, 0.66), drip, 0.032, 10));
    b.waterFlow({ kind: 'trickle', from: waterHead, to: p(0.49, fill, -0.82), width: 0.045, tank: id });
    b.waterFlow({ kind: 'drip', from: drip, to: p(0.08, fill, 0.66), width: 0.031, tank: id, period: 1.9, phase: 1.2 });
    b.waterFlow({ kind: 'mist', from: p(0.42, 1.10, -0.77), to: p(-0.62, 1.35, 0.17), width: 0.84, tint: 0xe4f4c8, opacity: 0.63 });
  }
}

function section(b: LevelBuilder, frozen: boolean) {
  const dx = frozen ? 22 : 0, id = frozen ? 'cold-trial' : 'warm-trial', name = frozen ? 'OFFLINE CULTIVATION' : 'LIVING COLLECTION';
  const p = (x: number, y: number, z: number): V3 => [dx + x, y, z];
  const roof = (x: number, z: number) => 5.2 + (1 - Math.abs(x - dx) / 12) * 1.6 - z * 0.05;
  const op = frozen ? -10 : 10;
  b.data.zones.push({
    id, name, min: p(-11, -1, -14.5), max: p(11, 9, 11), checkpoint: p(0, 0, 7.8), yaw: 0,
    reverb: 'hall', sees: [frozen ? 'warm-trial' : 'cold-trial'], fog: frozen ? 0x192e3e : 0x263025,
    fogDensity: 0.013, cold: frozen ? 1 : 0, exposure: frozen ? 1.08 : 1.06,
    sky: frozen ? 0x9cc6df : 0xe5eccb, ground: frozen ? 0x213745 : 0x3c301c, amb: frozen ? 0.64 : 0.86,
  });
  b.shell([[-7, -13.5], [6.7, -13.5], [10, -9], [10, 6.7], [6.5, 10.2], [-6.5, 10.2], [-10, 6.7], [-10, -8]]
    .map(([x, z]): [number, number] => [dx + x, z]), 0, {
    wall: 'hullDark', floor: 'concrete', ceil: 'hullDark', ceilAt: roof,
    panels: ['paintTeal', 'concrete', 'hullDark', 'paintCream'], wainscot: 'hull', trimMat: 'steel',
    open: [{ at: [dx + op, 1.6], w: 3.1, h: 3.45 }, { at: [dx + op, 5.03], w: 2.97, h: 2.63, y0: 0.54 }],
    ribs: 2.65, conduit: true, stains: 15,
  });
  b.floorInset([dx - 1.4, -12.75], [dx + 1.4, 9.95], 0, 'grate');
  b.floorInset([dx - 9.8, 0.17], [dx + 9.8, 2.98], 0, 'deckPaint');

  const plant = (species: FoliageBedDef['species'], x: number, y: number, z: number, size: FoliageBedDef['size'],
    layout: FoliageBedDef['layout'], seed: number, extra: Partial<FoliageBedDef> = {}) =>
    b.foliage({ species, pos: p(x, y, z), size, layout, seed, frozen, wind: [0.12, -0.038], ...extra });

  const trough = (x: number, z: number, w: number, l: number, top: number, planter = false) => {
    const band = frozen ? 'paintTeal' : 'paintCream', bottom = top - 0.22;
    b.geo('hullDark', at(taper(w * 0.84, 0.27, l * 0.95, w, l, 0.075), ...p(x, top - 0.15, z)));
    b.geo(frozen ? 'ice' : 'rubberTile', at(cbox(w - 0.14, 0.046, l - 0.18, 0.02), ...p(x, top - 0.024, z)));
    for (const side of [-1, 1]) {
      b.geo(band, at(cbox(0.09, 0.15, l, 0.029), ...p(x + side * w * 0.49, top - 0.022, z)));
      b.geo('steel', at(cbox(w, 0.13, 0.09, 0.029), ...p(x, top - 0.021, z + side * l * 0.495)));
      const cap = z + side * l * 0.41;
      for (const leg of [-1, 1]) {
        const x0 = x + leg * w * 0.33;
        b.geo('hull', rod(p(x0, bottom, cap), p(x0 - leg * 0.15, 0.055, cap), 0.048, 8));
        b.geo('steel', at(cbox(0.18, 0.071, 0.17, 0.018), ...p(x0 - leg * 0.15, 0.035, cap)));
      }
    }
    b.geo('pipe', rod(p(x - w * 0.31, bottom, z - l * 0.39), p(x - w * 0.31, bottom, z + l * 0.44), 0.041));
    b.geo('paintTeal', rod(p(x - w * 0.31, bottom, z + l * 0.44), p(x - w * 0.31, 0.10, z + l * 0.44), 0.038, 10));
    const h = planter ? top - 0.11 : top - 0.16;
    b.physics_box(p(x, h, z), [w * 0.5, top - h, l * 0.5]);
  };

  for (const [x, z, species, seed] of [[-2.9, 5.6, 'lettuce', 933], [2.9, 5.6, 'herbs', 220], [-5.4, 5.5, 'seedlings', 404], [5.5, 5.6, 'fern', 366]] as const) {
    trough(x, z, 1.46, 2.75, 0.85);
    const layout: FoliageBedDef['layout'] = species === 'seedlings' ? [5, 10] : species === 'fern' ? [1, 3] : [2, 5];
    plant(species, x, 0.85, z, [1.21, 2.47], layout, seed, species === 'fern' ? { height: 0.76 } : {});
    if (species === 'seedlings') for (let i = 1; i < 10; i++) {
      const dz = (i - 5) * 0.247;
      b.geo('rubber', at(cbox(1.24, 0.021, 0.02, 0.004), ...p(x, 0.853, z + dz)));
    }
  }
  for (const [x, species] of [[-4.4, 'tomato'], [4.4, 'bean']] as const) {
    const z = -2.6;
    trough(x, z, 1.38, 5.8, 0.73);
    plant(species, x, 0.73, z, [0, 5.5], [1, 9], species === 'tomato' ? 984 : 623);
    for (const side of [-1, 1]) {
      b.geo('hull', rod(p(x - 0.56, 0.82, z + side * 2.76), p(x, 3.45, z + side * 2.76), 0.05));
      b.geo('steel', rod(p(x + 0.56, 0.82, z + side * 2.76), p(x, 3.45, z + side * 2.76), 0.032));
    }
    b.geo('steel', rod(p(x, 3.45, z - 2.76), p(x, 3.45, z + 2.76), 0.035));
    for (let i = 0; i < 9; i++) {
      const rz = z + (i + 0.5) / 9 * 5.5 - 2.75;
      b.geo('rubber', rod(p(x, 0.75, rz), p(x, 3.45, rz), 0.005, 5));
    }
  }
  for (const [x, z, species, seed] of [[-3.25, -8.2, 'citrus', 93], [3.4, -8.7, 'fig', 54], [-5.1, -10.03, 'fig', 201], [5.4, -10.35, 'citrus', 564]] as const) {
    trough(x, z, 1.64, 1.63, 0.38, true);
    plant(species, x, 0.39, z, [0, 0], [1, 1], seed, { height: 2.8, shadows: !frozen && Math.abs(x) < 4 });
  }

  // A clear stretch of floor planted shallowly, so player and robot push-through are easy to see.
  for (const [x, z, species, seed] of [[-7.25, -3.7, 'wheat', 345], [7.25, -4.4, 'rice', 533]] as const) {
    b.floorInset([dx + x - 0.95, z - 1.66], [dx + x + 0.95, z + 1.66], 0.004, frozen ? 'ice' : 'rubberTile', 'hull');
    plant(species, x, 0.008, z, [1.78, 3.16], [5, 9], seed);
  }
  b.geo('hull', at(cbox(5.2, 1.05, 0.22, 0.095), ...p(0, 0.77, -13.08)));
  b.geo('steel', rod(p(-2.65, 1.12, -12.87), p(2.65, 1.12, -12.87), 0.057, 12));
  plant('moss', 0, 0.75, -12.93, [4.85, 0.69], [19, 4], 812, { wind: [0.008, 0.01] });

  // Light bars hang from deep green ceramic housings and alternate full-spectrum and magenta growth channels.
  for (const [x, z] of [[-3.7, 5.55], [3.7, 5.55], [-4.8, -2.2], [4.8, -2.6], [-3, -9.3], [3, -9.2]] as const) {
    const y = z > 3 ? 3.75 : 4.65;
    for (const side of [-1, 1]) b.geo('steel', rod(p(x + 1.22 * side, y, z), p(x + 1.22 * side, roof(dx + x, z) + 0.08, z), 0.019));
    b.geo('hull', at(taper(3.15, 0.19, 0.49, 2.91, 0.29, 0.047), ...p(x, y, z)));
    for (const side of [-1, 1]) {
      const fixture = at(cbox(2.78, 0.034, 0.095, 0.016), ...p(x, y - 0.102, z + side * 0.13));
      if (frozen) b.geo('steel', fixture);
      else b.glow(fixture, side < 0 ? 0xffdcad : 0xff86cf, side < 0 ? 4.1 : 2.2);
    }
    b.lamp(p(x, y - 0.29, z + 0.28), frozen ? 0x80bfc6 : z > 3 ? 0xffe4ba : 0xffd2af,
      frozen ? 13 : 35, 8, { spot: { dir: [0, -1, -0.1], len: 6.5, angle: 0.7 } });
    b.lamp(p(x, 2.6, z + 1.02), frozen ? 0x74bacd : z > 3 ? 0xffbbc6 : 0xffdbcc, frozen ? 7 : 8, 6.5);
  }
  for (const x of [-4.45, 4.45]) {
    const z = -13.18, y = 3.7;
    b.geo('hull', at(torus(0.91, 0.112, 8, 36), ...p(x, y, z)));
    b.geo('steel', at(torus(0.81, 0.026, 8, 36), ...p(x, y, z + 0.11)));
    for (let i = -5; i <= 5; i++) {
      const h = i * 0.145, r = Math.sqrt(0.8 ** 2 - h ** 2);
      b.geo('steel', rod(p(x - r, y + h, z + 0.13), p(x + r, y + h, z + 0.13), 0.014, 7));
    }
  }
  b.lamp(p(0, 4.8, -11.5), frozen ? 0x9acede : 0xffdeb0, frozen ? 21 : 28, 10);
  hullMonitor(b, dx + op * 0.96, 2.55, -0.99, op > 0 ? -Math.PI / 2 : Math.PI / 2, 1.05, frozen ? 'OFFLINE' : 'CULTIVATION');
  reservoir(b, dx + op * 0.79, frozen);
}

export const foliageLab: LevelDef = {
  id: 'foliage-lab', number: 0, name: 'CULTIVATION LAB', blurb: 'Inspect live crops and their frost-killed counterparts.',
  status: 'blockout', par: 120, secrets: 0,
  coldLoadout: { weapons: ['wrench', 'pulse', 'scatter', 'lance'], current: 'pulse', cells: 240, lanceAmmo: 24 },
  build(b) {
    b.data.start = [0, 0, 7.8]; b.data.startYaw = 0;
    section(b, false); section(b, true);
    b.box([9.7, -0.4, 0.04], [12.34, 0, 3.16], 'grate');
    b.box([9.65, 3.45, 0.04], [12.35, 3.7, 3.16], 'hullDark');
    b.box([9.65, 0, -0.3], [12.35, 3.46, 0.04], 'hull');
    b.box([9.65, 0, 3.16], [12.35, 3.46, 3.51], 'hull');
    b.lamp([11, 3.2, 1.6], 0xb0ced8, 4, 5);
    // A single glazed barrier across the insulated wall, with the cold side on the east.
    b.box([9.65, 0.39, 3.51], [12.35, 0.57, 6.54], 'paintTeal');
    b.box([9.65, 3.12, 3.51], [12.35, 3.27, 6.54], 'hullDark');
    b.box([9.65, 0.54, 6.46], [12.35, 3.2, 6.65], 'hull');
    for (const z of [3.59, 5.04, 6.47]) b.box([10.90, 0.55, z - 0.027], [11.10, 3.16, z + 0.027], 'steel');
    b.physics_box([11, 1.85, 5.03], [0.035, 1.29, 1.47]);
    b.condensation({ pos: [11, 1.85, 4.31], size: [1.43, 2.57], yaw: Math.PI / 2, seed: 6, amount: 0.92 });
    b.condensation({ pos: [11, 1.85, 5.76], size: [1.43, 2.57], yaw: Math.PI / 2, seed: 9, amount: 0.80, growSeconds: 12 });
  },
  script: (g) => ({
    objective: () => g.zone?.id === 'cold-trial'
      ? 'Inspect the frozen return tank and fogged glass. The west passage leads back to the live collection.'
      : 'Inspect the irrigation tank by the east passage. Follow the passage to the frozen collection.',
  }),
};

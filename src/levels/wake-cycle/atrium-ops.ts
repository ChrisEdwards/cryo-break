import type { LevelBuilder, V3 } from '../../game/level';
import { cable, sign, terminal } from '../../game/furniture';
import { LIGHT } from '../../render/lighting';
import { at, cbox, cyl, front } from '../../render/models';

export const VAULT_BOARD: V3 = [0, 10.15, -100.48];

/** Vault census repeater over the spire sill, with the equipment feeding the display. Chris: "The board looked perfect as it
 * was. No change to it." That goes for its case, brackets, racks and the vault maps: they keep their own materials, so
 * never build this inside `inHall`, which repaints. */
export function buildVaultBoard(b: LevelBuilder) {
  const [, y, z] = VAULT_BOARD, w = 11.6, h = 4.1;
  const panel = (mat: string, x: number, y: number, z: number, w: number, h: number, d: number, bevel = 0.045) =>
    b.geo(mat, at(cbox(w, h, d, bevel), x, y, z));
  const metal = 'gunmetal', trim = 'medPanel';

  const xh = w / 2 + 0.28, yh = h / 2 + 0.27, c = 0.28;
  const caseOutline: [number, number][] = [
    [-xh + c, -yh], [xh - c, -yh], [xh, -yh + c], [xh, yh - c],
    [xh - c, yh], [-xh + c, yh], [-xh, yh - c], [-xh, -yh + c],
  ];
  b.geo(metal, at(front(caseOutline, 0.46, 0.04), 0, y, z - 0.27));
  b.physics_box([0, y + 0.04, z - 0.27], [xh, yh - 0.04, 0.23]); // 8 cm short at the foot: at its full height a body on the walkway under it jams
  b.data.screens.push({ kind: 'halcyon', pos: VAULT_BOARD, w, h, yaw: 0, brightness: 0.73 });

  // Recessed glass, steel mullions, curved-edge glare hood and a load-bearing rail tied into the hull.
  for (const s of [-1, 1]) {
    panel('hullDark', s * (w / 2 + 0.085), y, z + 0.025, 0.17, h, 0.21);
    panel('hullDark', 0, y + s * (h / 2 + 0.08), z + 0.025, w, 0.16, 0.22);
    b.physics_box([s * (w / 2 + 0.085), y, z + 0.025], [0.085, h / 2, 0.105]);
    b.physics_box([0, y + s * (h / 2 + 0.08), z + 0.025], [w / 2, 0.08, 0.11]);
    panel(trim, s * 6.25, y + 0.06, z - 0.13, 0.42, 3.76, 0.48, 0.075);
    for (const dy of [-1.55, 1.55]) {
      panel('steel', s * 6.32, y + dy, z - 0.11, 0.64, 0.28, 0.52);
      b.geo('robotDark', at(cyl(0.052, 0.055, 6), s * 6.4, y + dy, z + 0.168, Math.PI / 2));
    }
  }
  b.geo(metal, at(cbox(w + 0.36, 0.13, 0.58, 0.055), 0, y + yh - 0.02, z + 0.08, -0.11));
  b.physics_box([0, y + yh - 0.02, z + 0.08], [(w + 0.36) / 2, 0.09, 0.29]);
  panel('steel', 0, y - yh + 0.065, z + 0.006, w + 0.26, 0.12, 0.31);
  for (const [i, colour] of [0x85c4a5, 0x89b7cb, 0x685137].entries()) {
    b.glow(at(cbox(0.061, 0.024, 0.012, 0.006), 5.35 + i * 0.12, y - yh + 0.075, z + 0.168), colour, 1.25);
  }

  // A cable tray carries the census buses from the encoder and its reserve power bank.
  panel(metal, 0, 12.82, -100.71, 18.35, 0.21, 0.45);
  for (let i = -8; i <= 8; i++) {
    panel('steel', i + 0.24, 12.82, -100.46, 0.085, 0.29, 0.062, 0.014);
  }
  for (let i = 0; i < 3; i++) {
    const x = -4.2 + i * 0.22;
    cable(b, [[x, 12.35, -100.62], [x, 12.65, -100.52], [x - 0.18, 12.79, -100.47]], 0.024);
  }
  sign(b, 0, 13.48, -100.74, Math.PI, 'vaultWatch', 2.7);

  for (const s of [-1, 1]) {
    const x = s * 9.13;
    panel(metal, x, 9.5, -100.71, 2.88, 4.55, 0.53, 0.09);
    b.physics_box([x, 9.63, -100.71], [1.44, 2.39, 0.35]);
    panel(trim, x, 11.64, -100.42, 2.81, 0.24, 0.24);
    panel(metal, x - s * 1.13, 9.51, -100.35, 0.42, 3.91, 0.25);
    panel('steel', x, 7.42, -100.41, 2.8, 0.29, 0.37);
    for (let i = 0; i < 6; i++) {
      const y = 8.0 + i * 0.59;
      const face = x + s * 0.19;
      panel(i % 3 === 1 ? 'paintTeal' : trim, face, y, -100.39, 2.03, 0.52, 0.17);
      panel('vent', face + s * 0.09, y, -100.294, 1.45, 0.36, 0.045, 0.012);
      panel('steel', face - s * 0.85, y, -100.26, 0.13, 0.28, 0.13, 0.024);
      b.glow(at(cbox(0.045, 0.023, 0.014, 0.005), face + s * 0.88, y + 0.09, -100.296), i === 1 ? 0xc89155 : 0x82bb9b, 1.05);
    }
    for (const dx of [-0.28, 0.05, 0.38]) {
      const x0 = x + dx;
      b.pipe([x0, 11.73, -100.56], [x0, 12.75, -100.56], 0.078, dx < 0 ? 'paintTeal' : 'pipe');
      b.geo('steel', at(cyl(0.11, 0.21, 10), x0, 11.86, -100.56));
    }
    b.wallpack(s * 11.4, 11.02, -100.90, Math.PI, { color: LIGHT.halogen, intensity: 23, dist: 6 });

    // The diagnostic map is an arm's-length instrument at the catwalk, below the overhead services.
    const mx = s * 19.49, mapZ = -81;
    panel(metal, s * 19.77, 7.72, mapZ, 0.41, 1.84, 3.98, 0.085);
    b.physics_box([s * 19.77, 7.72, mapZ], [0.26, 0.96, 2]);
    for (const dz of [-1.85, 1.85]) panel(trim, s * 19.51, 7.76, mapZ + dz, 0.18, 1.60, 0.25);
    panel(metal, s * 19.43, 8.5, mapZ, 0.26, 0.14, 3.62);
    panel('steel', s * 19.48, 7.02, mapZ, 0.14, 0.10, 3.62);
    b.data.screens.push({ kind: 'pods', pos: [mx, 7.77, mapZ], w: 3.4, h: 1.36, yaw: -s * Math.PI / 2, brightness: 0.59 });
  }
}

/** The dais's watch desks. */
export function buildAtriumOperations(b: LevelBuilder) {
  // The staffed consoles sit back against the hull, leaving the lift approaches and center aisle open.
  terminal(b, -8.15, 1.2, -100.29, Math.PI, ['status', 'roster'], { chair: 'pushed' });
  terminal(b, 8.15, 1.2, -100.29, Math.PI, ['map', 'denied'], { chair: 'ok' });
  // The dais's service units: atrium-fittings.ts draws them.
  for (const x of [-10.85, 10.85]) b.physics_box([x, 1.89, -100.62], [1.05, 0.69, 0.35]);
}

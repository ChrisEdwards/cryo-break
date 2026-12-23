// The nook on top of the north racks. Somebody small enough to climb the drawers kept a place here, with a light.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { cards, speciesIndex } from '../../render/materials/accession';
import { FACES, TIERS } from './archive-layout';
import { frame } from './archive-racks';
import { AMBER, lantern } from '../kit/fixtures';
import { pick, Part } from '../kit/paint';
import { ball, box, Faces, rod, tube, turn, unit, type V3, type Vert } from '../kit/shape';
import { accessionTag, packet, type Print } from './seed-drawers';

/** A wool blanket, pushed down the bed: folds bunched at its foot, one corner over the edge. Centred on the bed. */
function blanket() {
  const f = new Faces(), n = 26, m = 20, W = 0.98, D = 0.86;
  const at = (i: number, j: number): V3 => {
    const u = i / n, v = j / m, z = (v - 0.5) * D, bunch = u * u, over = Math.max(0, Math.abs(z) - 0.33);
    const fold = Math.sin(u * 15 + v * 2.6 + Math.sin(v * 5) * 0.9) * 0.5 + 0.5, soft = Math.sin(v * 9 + u * 6) * 0.5 + 0.5;
    return [(0.5 - u) * W * (1 - 0.18 * bunch) + 0.03 * Math.sin(v * 7), 0.012 + (0.02 + 0.075 * bunch) * fold ** 1.4 + 0.018 * soft - Math.min(0.118, over * 1.4) * (0.7 + 0.3 * fold), z * (1 - 0.1 * bunch) + 0.02 * Math.sin(u * 11)];
  };
  const vert = (i: number, j: number): Vert => {
    const a = at(Math.max(0, i - 1), j), b = at(Math.min(n, i + 1), j), c = at(i, Math.max(0, j - 1)), d = at(i, Math.min(m, j + 1)), s = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, t = [d[0] - c[0], d[1] - c[1], d[2] - c[2]] as const;
    let k = unit([s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]); if (k[1] < 0) k = [-k[0], -k[1], -k[2]];
    const p = at(i, j);
    // Two woven stripes near the hem.
    return { p, n: k, uv: [i / n * 1.2, j / m], shade: (0.55 + 5 * Math.max(0, p[1]) ** 0.9) * (i === 3 || i === 5 ? 1.45 : 1) };
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) f.quad(vert(i, j + 1), vert(i, j), vert(i + 1, j), vert(i + 1, j + 1));
  return f.build();
}

export function buildNook(b: LevelBuilder) {
  // x runs along the racks' face from the west; the back wall is toward -z.
  const { m } = frame(FACES.north.from, FACES.north.to), y = TIERS[2]!, p = new Part(), prints: Print[] = [];
  const bx = 6.25, bz = -1.66;
  // A bed of folded insulation, its blanket thrown off, a rolled coat for a pillow.
  p.add('quiltDark', box(1.75, 0.07, 0.72, 0.03).translate(bx, y + 0.045, bz), { slide: true });
  p.add('jacketGrey', box(1.72, 0.05, 0.68, 0.024).translate(bx + 0.02, y + 0.1, bz), { slide: true, shade: 0.8 });
  p.add('jacketGrey', blanket().translate(bx - 0.3, y + 0.128, bz), { shade: 0.9 });
  p.add('jacket', tube([[bx + 0.7, y + 0.17, bz - 0.27], [bx + 0.72, y + 0.185, bz], [bx + 0.69, y + 0.17, bz + 0.28]], (t) => 0.075 + 0.02 * Math.sin(t * Math.PI), 12, { caps: true }), { slide: true, shade: 0.85 });
  // Books, a flask, and a jam jar with a bean in it that somebody was watching.
  for (const [i, paint] of (['teal', 'cream', 'vaultDark', 'copper'] as const).entries()) p.add(paint, box(0.21 - i * 0.012, 0.026 + (i % 2) * 0.008, 0.15 - i * 0.006, 0.003).rotateY(pick(-0.3, 0.3, i)).translate(bx - 1.22, y + 0.02 + i * 0.032, bz - 0.1), { slide: true });
  p.add('stainless', turn([[0, 0], [0.042, 0], [0.044, 0.006], [0.044, 0.2], [0.03, 0.23], [0.03, 0.245], [0.036, 0.248], [0.036, 0.3], [0.03, 0.306], [0, 0.306]], 20).translate(bx - 1.0, y + 0.006, bz + 0.12), { slide: true });
  const jx = bx - 1.32, jz = bz + 0.24;
  p.ice(turn([[0, 0], [0.036, 0], [0.04, 0.006], [0.04, 0.085], [0.034, 0.096]], 16, { soft: true }).translate(jx, y + 0.006, jz), 0.35);
  p.add('jacketGrey', rod(0.034, 0.03, 12).translate(jx, y + 0.012, jz), { shade: 0.5 });
  p.add('sageLight', tube([[jx, y + 0.04, jz], [jx + 0.006, y + 0.09, jz], [jx - 0.004, y + 0.14, jz + 0.006], [jx + 0.012, y + 0.165, jz + 0.01]], 0.0026, 5), { shade: 1.1 });
  for (const s of [-1, 1]) p.add('vaultGreen', ball(0.017, 8, 5).scale(1.5, 0.22, 1).rotateZ(s * 0.5).translate(jx + 0.012 + s * 0.022, y + 0.17, jz + 0.01), { shade: 1.5 });
  for (let i = 0; i < 5; i++) p.add('quilt', packet(700 + i).rotateX(-1.45).rotateY(pick(-0.8, 0.8, i)).translate(bx - 0.86 + i * 0.05, y + 0.012 + i * 0.007, bz + 0.32), { slide: true });
  p.place(b, m);
  lantern({ color: AMBER, strength: 1.7, lamp: [9, 8.5], wash: [0.9, 0.2] }, 0.27).place(b, m.clone().multiply(new THREE.Matrix4().makeTranslation(bx - 1.06, y + 0.004, bz + 0.33)));
  // Four tags they liked, hung over the bed.
  (['Phaseolus coccineus', 'Helianthus annuus', 'Fragaria vesca', 'Quercus robur'] as const).forEach((name, i) =>
    accessionTag(b, m.clone().multiply(new THREE.Matrix4().makeTranslation(bx - 0.5 + i * 0.3, y + 0.62 - (i % 2) * 0.2, -2.14)), { number: 400001 + i * 7, species: speciesIndex(name), note: [16, 26, 20, 23][i]!, age: 0.7 }, { print: prints }));
  const at = new THREE.Vector3(bx, y + 0.5, bz).applyMatrix4(m);
  b.live(cards(prints, 'nook tags'), [at.x, at.y, at.z]);
}

// The nook on top of the north racks. Somebody small enough to climb the drawers kept a place here, with a light.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { cards, speciesIndex } from '../../render/materials/accession';
import { FACES, TIERS } from './archive-layout';
import { frame } from './archive-racks';
import { AMBER, lantern } from './kit/fixtures';
import { pick, Part } from './kit/paint';
import { ball, box, rod, tube, turn, type V3 } from './kit/shape';
import { accessionTag, packet, type Print } from './seed-drawers';

export function buildNook(b: LevelBuilder) {
  // x runs along the racks' face from the west; the back wall is toward -z.
  const { m } = frame(FACES.north.from, FACES.north.to), y = TIERS[2]!, p = new Part(), prints: Print[] = [];
  const bx = 6.25, bz = -1.66;
  // A bed of folded insulation, its blanket thrown off, a rolled coat for a pillow.
  p.add('quiltDark', box(1.75, 0.07, 0.72, 0.03).translate(bx, y + 0.045, bz), { slide: true });
  p.add('jacketGrey', box(1.72, 0.05, 0.68, 0.024).translate(bx + 0.02, y + 0.1, bz), { slide: true, shade: 0.8 });
  for (let i = 0; i < 9; i++) {
    const x = bx - 0.12 - i / 8 * 0.62, fold = Array.from({ length: 8 }, (_, k): V3 => { const u = k / 7; return [x + 0.05 * Math.sin(u * 5 + i), y + 0.135 + 0.028 * Math.sin(u * 9 + i * 1.7) + 0.02 * Math.sin(i * 2.4), bz - 0.33 + u * 0.68]; });
    p.add('cladSage', tube(fold, 0.05 + 0.012 * Math.sin(i * 3), 8, { caps: true }), { slide: true, shade: 0.75 + 0.12 * (i % 2) });
  }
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
  lantern({ color: AMBER, strength: 3, lamp: [15, 9], wash: [0.9, 0.24] }, 0.27).place(b, m.clone().multiply(new THREE.Matrix4().makeTranslation(bx - 1.06, y + 0.004, bz + 0.33)));
  // Four tags they liked, hung over the bed.
  (['Phaseolus coccineus', 'Helianthus annuus', 'Fragaria vesca', 'Quercus robur'] as const).forEach((name, i) =>
    accessionTag(b, m.clone().multiply(new THREE.Matrix4().makeTranslation(bx - 0.5 + i * 0.3, y + 0.62 - (i % 2) * 0.2, -2.14)), { number: 400001 + i * 7, species: speciesIndex(name), note: [16, 26, 20, 23][i]!, age: 0.7 }, { print: prints }));
  const at = new THREE.Vector3(bx, y + 0.5, bz).applyMatrix4(m);
  b.live(cards(prints, 'nook tags'), [at.x, at.y, at.z]);
}

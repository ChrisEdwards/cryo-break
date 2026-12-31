import { Group, Mesh } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import type { SquadEntry } from '../../game/squad-port';
import { RING } from '../../render/materials/ring';
import { Part } from '../kit/paint';
import { box, rod } from '../kit/shape';

/** The hinge runs along the back edge. Swing clear before the first crawler lets go. */
export class Grille extends Group {
  port?: SquadEntry;
  constructor(readonly portId: string) {
    super();
    const leaf = new Part();
    for (const s of [-1, 1]) {
      leaf.add('steelDark', box(0.05, 0.07, 1.06, 0.008).translate(s * 0.51, 0, 0.55));
      leaf.add('galv', box(0.96, 0.065, 0.05, 0.006).translate(0, 0, 0.55 + s * 0.5));
    }
    for (let i = 0; i < 8; i++)
      leaf.add('railSteel', box(0.98, 0.019, 0.115, 0.004).rotateX(-0.53).translate(0, 0, 0.14 + i * 0.117), { shade: 0.56 + i * 0.035, wear: 1.5 });
    const mesh = new Mesh(leaf.bake());
    mesh.userData.mat = RING;
    mesh.userData.noShadow = true; // up at the ceiling: it cost IG1 30 draws and changed nothing you can see
    this.add(mesh);
  }
  tick(dt: number) {
    const target = this.port?.state === 'open' ? 1.67 : 0;
    this.children[0].rotation.x += Math.max(-dt * 3, Math.min(dt * 9, target - this.children[0].rotation.x));
  }
}

/** Flanged collector box with a dark throat. Feed is in world space, on the duct centreline. */
export function extract(b: LevelBuilder, zone: string, id: string, pos: V3, feed: V3) {
  const [x, y, z] = pos, dx = x - feed[0], dz = z - feed[2], run = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz), q = new Part(), h = feed[1] - y;
  if (run > 0.6) {
    q.add('galv', box(1.08, 0.78, run + 0.5, 0.06).translate(0, h, -run / 2), { shade: 0.6 });
    for (let d = 0.45; d < run; d += 1.4)
      q.add('steelDark', box(1.15, 0.85, 0.065, 0.014).translate(0, h, -d));
  }
  q.add('galv', box(1.19, h + 0.19, 1.19, 0.045).translate(0, h / 2 + 0.23, 0), { shade: 0.57, wear: 1.2 });
  q.add('sootBlack', box(1.15, 0.09, 1.15).translate(0, 0.11, 0));
  for (let d = 0.24; d < h; d += 1.25)
    q.add('steelDark', box(1.24, 0.054, 1.24, 0.012).translate(0, d, 0));
  for (const s of [-1, 1]) {
    q.add('foundryOrange', box(1.35, 0.15, 0.1, 0.012).translate(0, 0.06, s * 0.62), { wear: 1.8 });
    q.add('railSteel', box(0.1, 0.16, 1.13, 0.01).translate(s * 0.62, 0.06, 0), { wear: 2 });
    q.add('castDark', rod(0.052, 0.25, 10).rotateZ(Math.PI / 2).translate(s * 0.34, -0.02, -0.55));
    for (const t of [-1, 1]) q.add('steel', rod(0.029, 0.036, 6).translate(s * 0.6, -0.03, t * 0.61));
  }
  q.place(b, pos, yaw, { shadow: false });
  const grille = new Grille(id);
  grille.rotation.y = yaw;
  grille.position.set(x - 0.55 * Math.sin(yaw), y - 0.02, z - 0.55 * Math.cos(yaw));
  b.live(grille, pos, dt => grille.tick(dt));
  b.squadPort({ kind: 'vent', id, zones: [zone], pos });
}

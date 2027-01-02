// The dining hall in two halves: the divider rolls up, and the far half's lamps come on bank by bank.
import { CylinderGeometry, Mesh, MeshStandardMaterial } from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { divider, MESS, ROOF } from './low-layout';
import { at } from './polar';
import { Roller } from './roller';

const BANKS: [r: number, a: number, intensity: number][] = [[40, 180, 110], [20, 186, 30], [40, 199, 110], [20, 207, 30], [40, 217, 110], [40, 231, 90]], EVERY = 0.45;

export class Sittings {
  readonly leaf: Roller;
  private banks;
  private t = -1;
  private lit = 0;
  constructor(private g: Game) {
    this.leaf = new Roller(g, divider, { seconds: 3, color: 0x6a4a33 });
    this.banks = BANKS.map(([r, a, intensity]) => {
      const top = r > MESS.drum ? ROOF.hall : MESS.under, [x, , z] = at(r, a, 0);
      const mat = new MeshStandardMaterial({ color: 0x15120d, emissive: 0xffd9a8, emissiveIntensity: 0.02 });
      const disc = new Mesh(new CylinderGeometry(0.9, 0.9, 0.08, 20), mat); disc.position.set(x, top - 0.06, z); g.scene.add(disc); g.tagZone(disc, disc.position.clone().setY(top - 1), true);
      const lamp = g.addLamp({ pos: [x, top - 0.9, z], color: 0xffd9a8, intensity, dist: r > MESS.drum ? 28 : 13 });
      lamp.on = false;
      return { mat, lamp, pos: disc.position };
    });
  }
  /** Up it goes. `now`: as if it had long been up. */
  open(now = false) {
    if (this.t >= 0 && !now) return;
    this.t = now ? 99 : Math.max(this.t, 0);
    this.leaf.set(false, now);
    if (now) this.update(0);
  }
  update(dt: number) {
    this.leaf.tick(dt);
    if (this.t < 0) return;
    this.t += dt;
    while (this.lit < this.banks.length && this.t > 0.5 + this.lit * EVERY) {
      const { mat, lamp, pos } = this.banks[this.lit++];
      lamp.on = true; mat.emissiveIntensity = 3;
      if (this.t < 90) audio.play('breaker_throw', { pos, volume: 0.5 });
    }
  }
}

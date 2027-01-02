import { BoxGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { Game } from '../../game/game';
import { doorSound } from '../../game/door-sound';
import type { Point } from './layout';

/** A plain shutter across a chord of the plan. It runs up into the wall over the opening. */
export class Shutter {
  readonly middle: Vector3;
  readonly through: Vector3;
  private readonly leaf: Mesh;
  private readonly body;
  private at: number;
  private want: number;
  constructor(private g: Game, [a, b]: readonly [Point, Point], readonly base: number, readonly height: number, private o: { shut?: boolean; seconds?: number; color?: number } = {}) {
    const dx = b[0] - a[0], dz = b[1] - a[1], width = Math.hypot(dx, dz);
    this.middle = new Vector3((a[0] + b[0]) / 2, base, (a[1] + b[1]) / 2);
    this.through = new Vector3(-dz / width, 0, dx / width);
    this.at = this.want = o.shut === false ? 0 : 1;
    this.leaf = new Mesh(new BoxGeometry(width + 0.1, height, 0.2), new MeshStandardMaterial({ color: o.color ?? 0x8a4046, roughness: 0.8 }));
    this.leaf.rotation.y = -Math.atan2(dz, dx);
    this.leaf.position.copy(this.middle);
    // Slats, so that you can see it move.
    const slat = new MeshStandardMaterial({ color: 0x2c2024, roughness: 0.9 });
    for (let y = 0.4; y < height; y += 0.6) { const m = new Mesh(new BoxGeometry(width, 0.06, 0.24), slat); m.position.y = y - height / 2; this.leaf.add(m); }
    g.scene.add(this.leaf);
    this.body = g.physics.addStaticBox(this.middle.clone().setY(base + height / 2), new Vector3(width / 2 + 0.1, height / 2, 0.14), this.leaf.quaternion);
    this.lay();
  }
  /** How far open, 0 to 1. */
  get travel() { return 1 - this.at; }
  get shut() { return this.at > 0.98; }
  set(closed: boolean, now = false) {
    this.want = closed ? 1 : 0;
    if (now) this.at = this.want;
    if (now || (closed && this.at < 1)) this.lay();
  }
  tick(dt: number) {
    if (this.at === this.want) return;
    const was = this.at, seconds = this.want ? 0.45 : this.o.seconds ?? 1.1;
    this.at += Math.sign(this.want - this.at) * Math.min(Math.abs(this.want - this.at), dt / seconds);
    doorSound(1 - was, 1 - this.at, this.middle.clone().setY(this.base + 1.6), 'heavy');
    if (this.at === 1) this.g.fx.addTrauma(0.12);
    this.lay();
  }
  private lay() {
    const y = this.base + this.height * (0.5 + (1 - this.at) * 0.985);
    this.leaf.position.y = y;
    // Combat shutters are ordered down only once the player is clear. Seal the threshold
    // immediately: a reverse dash covers 6 m before the falling leaf reaches head height.
    this.body.setTranslation({ x: this.middle.x, y: this.want ? this.base + this.height / 2 : y, z: this.middle.z });
  }
}

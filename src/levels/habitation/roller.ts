import { Vector3, type Mesh } from 'three';
import type { Game } from '../../game/game';
import { doorSound } from '../../game/door-sound';
import { hangLeaf, slatted } from './leaf';
import { wayEnds, type Way } from './low-layout';

/** A shutter that rolls up into the beam over it. Unlike `Shutter`, its leaf never rises past the opening: on the mess deck there is a floor right above. */
export class Roller {
  readonly middle: Vector3;
  private readonly leaf: Mesh;
  private readonly body;
  private readonly width: number;
  private at = 1;
  private want = 1;
  constructor(private g: Game, private w: Way, private o: { shut?: boolean; seconds?: number; color?: number } = {}) {
    const [a, b] = wayEnds(w), dx = b[0] - a[0], dz = b[1] - a[1], width = Math.hypot(dx, dz);
    this.middle = new Vector3((a[0] + b[0]) / 2, w.y, (a[1] + b[1]) / 2);
    this.width = width;
    this.leaf = slatted(width, w.h, 0.16, o.color ?? 0x8a4046, 0.5);
    this.leaf.position.copy(this.middle);
    hangLeaf(g, this.leaf, this.middle, -Math.atan2(dz, dx));
    this.body = g.physics.addStaticBox(this.middle.clone().setY(w.y + w.h / 2), new Vector3(width / 2, w.h / 2, 0.14), this.leaf.quaternion);
    if (o.shut === false) this.at = this.want = 0;
    this.lay();
  }
  /** How far open, 0 to 1. */
  get travel() { return 1 - this.at; }
  get shut() { return this.at > 0.98; }
  set(closed: boolean, now = false) {
    this.want = closed ? 1 : 0;
    if (now) this.at = this.want;
    this.lay();
  }
  tick(dt: number) {
    if (this.at === this.want) return;
    const was = this.at;
    this.at += Math.sign(this.want - this.at) * Math.min(Math.abs(this.want - this.at), dt / (this.want ? 0.45 : this.o.seconds ?? 1.2));
    doorSound(1 - was, 1 - this.at, this.middle.clone().setY(this.w.y + 1.6), 'heavy');
    if (this.at === 1) this.g.fx.addTrauma(0.12);
    this.lay();
  }
  private lay() {
    const { y, h } = this.w, drawn = Math.max(0.03, this.at);
    this.leaf.scale.y = drawn; this.leaf.position.y = y + h * (1 - drawn);
    // Shut to bodies from the moment it is ordered down. On its way up it stops only what would touch the leaf you see.
    const solid = this.want ? 1 : this.at;
    this.body.setEnabled(solid > 0.03);
    this.body.setHalfExtents({ x: this.width / 2, y: h * Math.max(0.03, solid) / 2, z: 0.14 });
    this.body.setTranslation({ x: this.middle.x, y: y + h * (1 - solid / 2), z: this.middle.z });
  }
}

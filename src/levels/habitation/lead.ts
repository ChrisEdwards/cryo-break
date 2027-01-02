import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import type { V3 } from '../../game/level';

/** SPARK goes ahead along a path, a few metres in front of you, and waits when you stop. */
export class Lead {
  private pts: Vector3[] = [];
  private run: number[] = [];
  private s = 0;
  constructor(private g: Game) {}
  get on() { return this.pts.length > 0; }
  follow(path: V3[]) {
    this.pts = path.map(([x, y, z]) => new Vector3(x, y + 1.9, z));
    this.run = [0];
    for (let i = 1; i < this.pts.length; i++) this.run.push(this.run[i - 1] + this.pts[i].distanceTo(this.pts[i - 1]));
    this.s = this.along();
  }
  stop() { this.pts = []; }
  private point(s: number) {
    let i = 1;
    while (i < this.run.length - 1 && this.run[i] < s) i++;
    return this.pts[i - 1].clone().lerp(this.pts[i], Math.max(0, Math.min(1, (s - this.run[i - 1]) / (this.run[i] - this.run[i - 1]))));
  }
  /** How far along the path you are. Height counts double: the ramps pass over one another. */
  private along() {
    const p = this.g.player.pos, q = new Vector3(p.x, p.y + 1.9, p.z);
    let best = Infinity, at = 0;
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1], d = this.pts[i].clone().sub(a), t = Math.max(0, Math.min(1, q.clone().sub(a).dot(d) / d.lengthSq()));
      const off = a.clone().addScaledVector(d, t).sub(q), far = Math.hypot(off.x, off.y * 2, off.z);
      if (far < best) { best = far; at = this.run[i - 1] + d.length() * t; }
    }
    return at;
  }
  /** True when he has reached the end of it. */
  get there() { return this.on && this.g.spark.position.distanceTo(this.pts[this.pts.length - 1]) < 0.6; }
  tick(dt: number, ahead = 6.5) {
    if (!this.on) return false;
    const g = this.g, want = Math.min(this.run[this.run.length - 1], this.along() + ahead);
    this.s += Math.max(-9 * dt, Math.min(17 * dt, want - this.s));
    const to = this.point(this.s);
    to.y += Math.sin(g.time.now * 2) * 0.06;
    g.spark.position.lerp(to, 1 - Math.exp(-dt * 7));
    g.spark.lookAt(this.s >= want - 0.2 ? g.player.eye() : this.point(this.s + 2));
    return true;
  }
}

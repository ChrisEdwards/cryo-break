// The reactor tram: a round cabin that comes down the tube in the middle of the terminal, waits, and takes you up it.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, TorusGeometry, Vector3 } from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { at, P, TERMINAL, TRAM } from './layout';
import { Shutter } from './shutter';

/** Seconds for the last descent: long enough for the way up to the platform, whatever your speed. */
const DESCENT = 46, RISE = 5.2;

export class Tram {
  private cabin = new Group();
  readonly doors: Shutter;
  private t = -1;
  private rising = -1;
  private lamp;
  height: number = TRAM.top;
  constructor(private g: Game) {
    const steel = new MeshStandardMaterial({ color: 0xc9ccc4, roughness: 0.6, metalness: 0.2 }), glow = new MeshStandardMaterial({ color: 0x221a10, emissive: 0xffc680, emissiveIntensity: 3.4 });
    const seat = new MeshStandardMaterial({ color: 0x7a2f34, roughness: 0.9 });
    const add = (m: Mesh, y: number) => { m.position.y = y; this.cabin.add(m); return m; };
    add(new Mesh(new CylinderGeometry(TRAM.r, TRAM.r - 0.5, 0.4, 40), steel), -0.2);
    for (const y of [0.06, 3.5]) add(new Mesh(new TorusGeometry(TRAM.r - 0.05, 0.12, 8, 48).rotateX(Math.PI / 2), y > 1 ? glow : steel), y);
    for (let a = 15; a < 360; a += 30) {
      const [x, z] = P(TRAM.r - 0.05, a), post = new Mesh(new BoxGeometry(0.12, 3.5, 0.12), steel); post.position.set(x, 1.75, z); this.cabin.add(post);
      if (Math.abs(((a - 355 + 540) % 360) - 180) < 50) continue;
      const [u, v] = P(TRAM.r - 0.75, a), bench = new Mesh(new BoxGeometry(1.7, 0.5, 0.7), seat); bench.position.set(u, 0.45, v); bench.rotation.y = a * Math.PI / 180; this.cabin.add(bench);
    }
    const under = new Mesh(new CylinderGeometry(3.2, 3.2, 0.1, 32), glow); add(under, -0.45);
    g.scene.add(this.cabin);
    this.lamp = g.addLamp({ pos: [0, TRAM.top, 0], color: 0xffc680, intensity: 60, dist: 26 });
    const [a, b] = [P(TERMINAL.tube, TRAM.doors.a), P(TERMINAL.tube, TRAM.doors.b)];
    this.doors = new Shutter(g, [a, b], TRAM.floor, 4, { color: 0xb07a38, seconds: 1.4 });
    // The floor you board on to, sill and all. Nobody can reach it until the doors open.
    g.physics.addStaticBox(new Vector3(0, TRAM.floor - 0.25, 0), new Vector3(3.6, 0.25, 3.6));
    g.physics.addStaticBox(new Vector3(...at(4.2, 355, TRAM.floor - 0.25)), new Vector3(1.8, 0.25, 1.2));
    this.lay(TRAM.top);
  }
  private lay(y: number) { this.height = y; this.cabin.position.y = y; this.lamp.pos.set(0, y + 2.6, 0); this.lamp.def.pos = [0, y + 2.6, 0]; }
  get docked() { return this.t >= DESCENT; }
  get called() { return this.t >= 0; }
  /** The last stretch of its run. It starts as you come into the terminal. */
  call() { if (this.t < 0) this.t = 0; }
  /** At once, for a level taken up half-way. */
  dock() { this.t = DESCENT; this.lay(TRAM.floor); }
  leave() { this.rising = 0; audio.play('land_heavy'); }
  /** Metres it has risen since leaving. */
  get risen() { return this.rising < 0 ? 0 : 34 * Math.pow(Math.min(1, this.rising / RISE), 2); }
  get gone() { return this.rising >= RISE; }
  update(dt: number) {
    this.doors.tick(dt);
    if (this.rising >= 0) { this.rising += dt; this.lay(TRAM.floor + this.risen); return; }
    if (this.t < 0 || this.docked) return;
    this.t = Math.min(DESCENT, this.t + dt);
    const k = this.t / DESCENT;
    this.lay(TRAM.floor + (TRAM.top - TRAM.floor) * Math.pow(1 - k, 1.7));
    if (this.docked) { audio.play('gate_stop', { pos: new Vector3(0, TRAM.floor + 1, 0) }); this.g.fx.addTrauma(0.12); }
  }
}

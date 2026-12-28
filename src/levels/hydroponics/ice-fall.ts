// The one section of the lake that gives way, once, under whoever is first to cross it. A creak and a crack like a cannon;
// white cracks race out from their feet and the slabs sag under them; half a second later all of it goes into the shelf
// below, with whatever stood on it. Everything the player sees and hears of it is here. Who sets it off, and when, is
// pump-script.ts's business.
import { Box3, Color, Vector3 } from 'three';
import { audio } from '../../audio';
import { Eel } from '../../game/eel';
import type { Game } from '../../game/game';
import { Q_WORLD } from '../../game/physics';
import { T } from '../../tuning';
import type { BreakingIce } from './pump-ice';
import { ICE_BOUNDS, ICE_MIDDLE, PUMP_FLOOR, PUMP_ICE, SHELF_FLOOR } from './pump-layout';

const K = T.iceFall;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const { x0, x1, z0, z1 } = ICE_BOUNDS, THICK = 0.3;
const POWDER = new Color(0.8, 0.92, 0.94), MIST = new Color(0.56, 0.72, 0.7), GLINT = new Color(0xbff4e4), SLUSH = new Color(0x9fd8c4);
/** Is this on the section, at least `edge` metres in from its rim? */
export const onIce = ({ x, z }: { x: number; z: number }, edge = 0) => x > x0 + edge && x < x1 - edge && z > z0 + edge && z < z1 - edge;

export class IceFall {
  state: 'whole' | 'cracking' | 'gone' = 'whole';
  readonly middle = new Vector3(ICE_MIDDLE[0], PUMP_FLOOR, ICE_MIDDLE[1]);
  private from = this.middle.clone();
  private t = 0; private letting = false; private reports: number[] = []; private seen = 0;
  private dropping: { pickup: Game['pickups'][number]; speed: number; aside: number }[] = [];
  private fract: Game['fracts'][number];
  private ice: BreakingIce;

  constructor(private g: Game) {
    this.fract = g.fracts.find(({ def }) => def.id === PUMP_ICE)!;
    this.ice = this.fract.def.own!.object.userData.ice as BreakingIce;
    this.ice.panel.onLand = (at, size, broke) => this.slab(at, size, broke);
  }

  /** Nothing but this breaks it: not a shot, not a blast. */
  allows(id: string) { return id !== PUMP_ICE || this.letting; }

  /** Has the player had their eyes on it (or on `what`, out on it) for a moment? Ask once a frame. */
  watched(dt: number, what?: Vector3) {
    this.seen = this.inView(what) ? this.seen + dt : 0;
    return this.seen >= K.watchFor;
  }
  private inView(what?: Vector3) {
    const { player: p, physics } = this.g;
    if (p.dead) return false;
    const eye = p.eye(), under = eye.y < PUMP_FLOOR - THICK, at = this.middle.clone().setY(PUMP_FLOOR + (under ? -0.6 : 0.35));
    const look = Math.atan2(-Math.sin(p.yaw), -Math.cos(p.yaw));
    const sees = (q: Vector3) => {
      const d = q.clone().sub(eye), flat = Math.hypot(d.x, d.z);
      if (d.length() > K.watchRange) return false;
      // Right under or over it, which way you face hardly matters: how high you look does.
      const off = Math.atan2(d.x, d.z) - look, side = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) * Math.min(1, flat / 3), rise = Math.abs(Math.atan2(d.y, flat) - p.pitch);
      return side < K.watchAngle && rise < (flat < 5 ? 1.05 : 0.6) && !physics.ray(eye, d.clone().normalize(), d.length() - 0.3, Q_WORLD);
    };
    // Any third of it will do.
    return [0, -3, 3].some((x) => sees(at.clone().setX(at.x + x))) && (under || !what || sees(what));
  }

  /** It cracks under a weight at `at`. */
  start(at: { x: number; z: number }) {
    if (this.state !== 'whole') return;
    this.state = 'cracking'; this.t = 0;
    this.from.set(at.x, PUMP_FLOOR, at.z);
    this.reports = [0.17, 0.33, 0.44];
    this.ice.cracks.spread([at.x, at.z], K.reach, K.runs, Math.random);
    audio.play('ice_strain', { pos: this.from });
    audio.play('ice_report', { pos: this.from });
    this.g.fx.addTrauma(0.3);
    this.g.fx.shards(this.from.clone().setY(PUMP_FLOOR + 0.05), 14, this.g.fx.iceMat, 0.07, 4, 0.6);
    for (let i = 0; i < 22; i++) this.puff(this.from, rnd(0, 6.28), rnd(1.6, 4.4), 0.2);
  }
  private puff(at: Vector3, a: number, speed: number, size: number) {
    this.g.fx.smoke.spawn(at.clone().setY(PUMP_FLOOR + 0.04), new Vector3(Math.cos(a) * speed, rnd(0.2, 1.3), Math.sin(a) * speed), POWDER, rnd(0.5, 1.1) * size, rnd(0.35, 0.9), 1.2, 3, 0.9, 0.1);
  }

  update(dt: number) {
    const { g, ice } = this;
    for (const tip of ice.cracks.advance(dt)) {
      if (Math.random() > 0.2) continue;
      // Powder jumps out of a crack as it opens: from low over the ice, that is what you see of it.
      const at = new Vector3(tip.x, PUMP_FLOOR + 0.03, tip.z);
      g.fx.smoke.spawn(at, new Vector3(rnd(-0.4, 0.4), rnd(0.7, 2.4), rnd(-0.4, 0.4)), POWDER, rnd(0.03, 0.09), rnd(0.35, 0.8), 2.4, 1.4, 1.2, 0.13);
      g.fx.glow.spawn(at, new Vector3(rnd(-1.4, 1.4), rnd(1.5, 4.2), rnd(-1.4, 1.4)), GLINT, rnd(0.02, 0.05), rnd(0.25, 0.6), 9, 1);
    }
    if (this.state === 'cracking') {
      const was = this.t, k = Math.min(1, (this.t += dt) / K.crackTime);
      ice.panel.strain(this.from, k ** 1.5, k > 0.45 ? (k - 0.45) / 0.55 : 0);
      ice.cracks.sag(this.from, k ** 1.5);
      for (const at of this.reports) if (was < at && this.t >= at) {
        const a = rnd(0, 6.28), r = K.crackSpeed * at * 0.6, pos = this.from.clone().add(new Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
        audio.play('ice_report', { pos, volume: 0.62 + at * 0.5, pitch: rnd(0.86, 1.22) });
        g.fx.addTrauma(0.12);
      }
      if (k >= 1) this.go();
    } else if (this.state === 'gone' && this.t < 8) this.settle(dt);
    ice.panel.update(dt);
  }

  private go() {
    const { g, middle } = this;
    this.state = 'gone'; this.t = 0;
    this.letting = true;
    g.hitFract(this.fract, { amount: 1, kind: 'blast', point: middle.clone(), dir: new Vector3(0, -1, 0) });
    this.letting = false;
    this.ice.cracks.open();
    audio.play('ice_collapse', { pos: this.from });
    const near = Math.max(0.35, 1 - g.player.pos.distanceTo(middle) / 42);
    g.fx.addTrauma(0.72 * near); audio.duck(-5, 1.4);
    g.fx.flash(middle.clone().setY(PUMP_FLOOR + 0.6), 0xd8fff0, 90, 15, 0.35);
    for (let i = 0; i < 12; i++) g.fx.shards(this.somewhere(0.4), 6, g.fx.iceMat, rnd(0.1, 0.24), rnd(7, 13), 0.7);
    // Air driven out of the hole as the sheet comes down: a skirt of powder over the ice, and a column up the middle.
    for (let i = 0; i < 46; i++) {
      const side = i % 4, k = rnd(0, 1), at = new Vector3(side < 2 ? x0 + (x1 - x0) * k : side === 2 ? x0 : x1, PUMP_FLOOR + 0.05, side < 2 ? (side ? z1 : z0) : z0 + (z1 - z0) * k);
      const out = at.clone().sub(middle).setY(0).normalize();
      g.fx.smoke.spawn(at, out.multiplyScalar(rnd(1.5, 5)).setY(rnd(0.6, 2.6)), POWDER, rnd(0.1, 0.24), rnd(0.5, 1.1), 1.4, 2.2, 1, 0.05);
    }
    for (let i = 0; i < 34; i++) {
      const at = this.somewhere(1.4).lerp(this.from, 0.5).setY(PUMP_FLOOR - 0.2);
      g.fx.smoke.spawn(at, new Vector3(rnd(-1.2, 1.2), rnd(2.5, 9.5), rnd(-1.2, 1.2)), POWDER, rnd(0.1, 0.26), rnd(0.7, 1.5), 3.4, 2, 1.3, 0.1);
    }
    for (const e of g.enemies) if (e instanceof Eel && !e.dead && e.pos.y > PUMP_FLOOR - 0.6 && onIce(e.pos, -0.2)) e.drop(K.stunned);
    // Whatever lay on it goes with it.
    g.fx.dropDebris(new Box3(new Vector3(x0 - 0.1, PUMP_FLOOR - 0.3, z0 - 0.1), new Vector3(x1 + 0.1, PUMP_FLOOR + 1.6, z1 + 0.1)));
    for (const pickup of g.pickups) if (!pickup.taken && !pickup.drop && pickup.pos.y > PUMP_FLOOR - 0.2 && pickup.pos.y < PUMP_FLOOR + 1 && onIce(pickup.pos)) this.dropping.push({ pickup, speed: 0, aside: pickup.pos.x + (pickup.pos.x > this.from.x ? 1.7 : -1.7) });
  }
  private somewhere(edge: number) { return new Vector3(rnd(x0 + edge, x1 - edge), PUMP_FLOOR, rnd(z0 + edge, z1 - edge)); }

  private slab(at: Vector3, size: number, broke: boolean) {
    const { g } = this, floor = at.clone().setY(SHELF_FLOOR + 0.12);
    audio.play('ice_slab', { pos: at, volume: Math.min(1, 0.4 + size * 0.28), pitch: rnd(0.82, 1.1) });
    g.fx.addTrauma(0.05);
    if (broke) g.fx.shards(floor, 8, g.fx.iceMat, 0.1 + size * 0.05, 5, size * 0.5);
    for (let i = 0; i < 5; i++) { const a = rnd(0, 6.28), v = rnd(1, 3.4); g.fx.smoke.spawn(floor, new Vector3(Math.cos(a) * v, rnd(0.4, 1.9), Math.sin(a) * v), MIST, rnd(0.25, 0.5), rnd(0.9, 1.9), 0.2, 2, 0.8, 0.05); }
    for (let i = 0; i < 4; i++) g.fx.glow.spawn(floor, new Vector3(rnd(-3, 3), rnd(1.5, 5), rnd(-3, 3)), GLINT, rnd(0.03, 0.07), rnd(0.4, 0.9), 9, 0.6);
  }

  /** The seconds after: mist welling up out of the hole, slush running off its edge, and the rest of the lake complaining. */
  private settle(dt: number) {
    const { g } = this, was = this.t, passed = (at: number) => was < at && this.t >= at;
    this.t += dt;
    if (passed(0.5)) audio.play('ice_slush', { pos: this.middle });
    if (passed(1.7)) audio.play('ice_slush', { pos: this.somewhere(0).setY(SHELF_FLOOR), volume: 0.6 });
    for (const at of [1.5, 2.9, 4.6]) if (passed(at)) audio.play('ice_creak', { pos: this.middle.clone().add(new Vector3(rnd(-9, 9), 0, rnd(-9, 9))), volume: 0.8, pitch: 0.7 });
    if (this.t < 2.4 && Math.random() < dt * 26 * (1 - this.t / 2.4)) {
      g.fx.smoke.spawn(this.somewhere(1.6).setY(SHELF_FLOOR + rnd(0.4, 2.2)), new Vector3(rnd(-0.5, 0.5), rnd(1, 2.8), rnd(-0.5, 0.5)), MIST, rnd(0.5, 1), rnd(1.4, 2.8), -0.1, 1.5, 0.7, 0.035);
    }
    if (this.t < K.pour) for (let n = dt * 150 * (1 - this.t / K.pour); n > 0; n--) {
      if (n < 1 && Math.random() > n) break;
      const side = Math.floor(rnd(0, 4)), k = 0.5 + 0.5 * Math.sin(Math.floor(rnd(0, 7)) * 2.3 + side) + rnd(-0.03, 0.03); // it finds a few low places
      const at = side < 2 ? new Vector3(x0 + (x1 - x0) * k, 0, side ? z1 - 0.1 : z0 + 0.1) : new Vector3(side === 2 ? x0 + 0.1 : x1 - 0.1, 0, z0 + (z1 - z0) * k);
      g.fx.glow.spawn(at.setY(PUMP_FLOOR - rnd(0.05, 0.3)), new Vector3(rnd(-0.3, 0.3), rnd(-0.6, 0.1), rnd(-0.3, 0.3)), SLUSH, rnd(0.025, 0.06), 0.62, 16, 0.2);
    }
    this.dropping = this.dropping.filter((one) => {
      const { pickup } = one, floor = SHELF_FLOOR + 0.28;
      if (pickup.taken) return false;
      one.speed += 19 * dt;
      pickup.pos.x += (one.aside - pickup.pos.x) * (1 - Math.exp(-4 * dt)); // clear of whoever went down with it
      pickup.baseY = pickup.pos.y = Math.max(floor, pickup.pos.y - one.speed * dt);
      return pickup.pos.y > floor || Math.abs(one.aside - pickup.pos.x) > 0.02;
    });
  }
}

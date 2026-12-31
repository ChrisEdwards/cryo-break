// Something very heavy has just hit the building (a boss landing, a fist through a deck): what the room and the player's body
// do about it. The strike (impact.ts) is the whole station being rammed; this is one blow you can point at.
//   hanging lamps swing away from it, creaking; dust sifts off the ceiling; wreckage on the floor hops;
//   your knees take it, your head goes with it and your gun drops, by how near it was; the pad thumps;
//   on a walkway a ripple runs along the grating both ways, and lifts you as it passes unless you jump it;
//   the level does the rest (`LevelScript.onQuake`: the atrium's coolant is blown back in a ring).
import * as THREE from 'three';
import type { Game } from './game';
import { audio } from '../audio';
import { T } from '../tuning';
import { Q_WORLD } from './physics';
import { dustSheet, joltFixture } from './impact';
import { rumble } from './rumble';

const K = T.quake, UP = new THREE.Vector3(0, 1, 0);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const { clamp } = THREE.MathUtils;

export interface QuakeOpts {
  /** 0..1: 1 is thirty tons from ten metres up */
  power: number;
  /** level unit vector along the walkway it hit: the ripple runs both ways along it */
  along?: THREE.Vector3;
}
interface Ripple { at: THREE.Vector3; along: THREE.Vector3; power: number; r: number; ends: [boolean, boolean]; lifted: boolean }
interface Sift { at: THREE.Vector3; t: number; power: number; left: number }

/** how much of a blow reaches you: all of it at arm's length, a tremor across the hall */
export const felt = (d: number, power: number) => power * clamp(1.12 - d / K.reach, 0.08, 1);

class Quakes {
  private ripples: Ripple[] = []; private sifts: Sift[] = [];
  constructor(private g: Game) {}

  strike(at: THREE.Vector3, o: QuakeOpts) {
    const g = this.g, pl = g.player, P = o.power, away = pl.pos.clone().sub(at), d = away.length(), k = felt(d, P);
    for (const l of g.lamps) {
      if (!l.hang) continue;
      const dx = l.pos.x - at.x, dz = l.pos.z - at.z, r = Math.hypot(dx, dz);
      if (r < K.lamps) joltFixture(g, l, -dx / Math.max(r, 0.5), -dz / Math.max(r, 0.5), K.swing * P * (1 - 0.7 * r / K.lamps) * rnd(0.8, 1.2));
    }
    for (const w of g.fx.debris) {
      const r = w.body ? w.mesh.position.distanceTo(at) : Infinity;
      if (r > K.hop) continue;
      const v = w.body!.linvel(), up = rnd(1.5, 4) * P * (1 - r / K.hop);
      w.body!.setLinvel({ x: v.x, y: v.y + up, z: v.z }, true); w.body!.setAngvel({ x: rnd(-6, 6), y: rnd(-6, 6), z: rnd(-6, 6) }, true);
    }
    if (P > 0.4) this.sifts.push({ at: at.clone(), t: 0, power: P, left: Math.round(K.dust * P) });
    if (o.along) {
      this.ripples.push({ at: at.clone(), along: o.along.clone(), power: P, r: 0, ends: [true, true], lifted: false });
      for (const s of [-1, 1]) audio.play('walk_ripple', { pos: at.clone().addScaledVector(o.along, s * 6), volume: 0.9 * P });
    }
    this.body(away, k);
    rumble.hit(k, k * 0.7, 0.3 + 0.35 * k);
    g.script.onQuake?.(at, P);
  }
  /** what it does to you. Off your feet you only see it */
  private body(away: THREE.Vector3, k: number) {
    const { player: pl, weapons } = this.g;
    if (pl.dead || !pl.grounded) return;
    const h = Math.hypot(away.x, away.z) || 1, x = away.x / h, z = away.z / h, sin = Math.sin(pl.yaw), cos = Math.cos(pl.yaw);
    pl.landVel -= K.knees * k;
    pl.nodVel += (x * sin + z * cos) * K.nod * k; pl.rollKick = clamp(pl.rollKick - (x * cos - z * sin) * K.roll * k, -0.08, 0.08);
    weapons.jolt(k);
  }

  update(dt: number) {
    const g = this.g, pl = g.player;
    this.sifts = this.sifts.filter((s) => {
      s.t += dt;
      for (let n = s.left * Math.min(1, dt / Math.max(0.05, K.dustFor - s.t)); n > 0; n--) {
        if (n < 1 && Math.random() > n) break;
        s.left--;
        const a = rnd(0, Math.PI * 2), r = 2 + Math.sqrt(Math.random()) * 11, from = new THREE.Vector3(s.at.x + Math.cos(a) * r, s.at.y + 1.8, s.at.z + Math.sin(a) * r);
        const roof = g.physics.ray(from, UP, 24, Q_WORLD);
        if (!roof) continue;
        dustSheet(g, roof.point.setY(Math.min(roof.point.y - 0.1, s.at.y + 9)));
      }
      return s.t < K.dustFor && s.left > 0;
    });
    this.ripples = this.ripples.filter((w) => {
      const was = w.r; w.r += K.rippleSpeed * dt;
      const fade = 1 - w.r / K.rippleReach, p = new THREE.Vector3(), side = new THREE.Vector3(-w.along.z, 0, w.along.x);
      for (const i of [0, 1] as const) {
        const s = i ? 1 : -1;
        for (let r = Math.ceil(was / 0.5) * 0.5; r < w.r && w.ends[i]; r += 0.5) {
          const floor = g.physics.ray(p.copy(w.at).addScaledVector(w.along, s * r).setY(w.at.y + 0.6), UP.clone().negate(), 1.2, Q_WORLD);
          if (!floor || floor.dist < 0.1) { w.ends[i] = false; break; } // the end of the walk, or a wall
          for (let n = 0; n < 9; n++) g.fx.smoke.spawn(floor.point.clone().addScaledVector(side, rnd(-0.95, 0.95)), new THREE.Vector3(w.along.x * s * 1.5, rnd(1.2, 4.2) * fade * w.power, w.along.z * s * 1.5), new THREE.Color(0.3, 0.3, 0.3), rnd(0.02, 0.05), rnd(0.3, 0.65), 9, 0.8, 0.12, 0.32 * fade);
          if (Math.random() < 0.35 * fade) g.fx.sparkBurst(floor.point.clone().addScaledVector(side, rnd(-0.95, 0.95)), UP, 5, 0xffc080, 4);
        }
      }
      const dx = pl.pos.x - w.at.x, dz = pl.pos.z - w.at.z, on = Math.abs(dx * w.along.x + dz * w.along.z), off = Math.abs(dx * side.x + dz * side.z);
      if (!w.lifted && on <= w.r && on > was - 1) {
        w.lifted = true;
        if (!pl.dead && pl.grounded && off < 2.2 && Math.abs(pl.pos.y - w.at.y) < 0.7) { pl.impulse(new THREE.Vector3(0, K.lift * fade * w.power, 0)); rumble.hit(0.45 * fade, 0.5 * fade, 0.18); this.g.weapons.jolt(0.5 * fade); }
      }
      return w.r < K.rippleReach && (w.ends[0] || w.ends[1]);
    });
  }
  clear() { this.ripples = []; this.sifts = []; }
}
export function quake(g: Game, at: THREE.Vector3, o: QuakeOpts) { g.system('quakes', () => new Quakes(g)).strike(at, o); }
/** a boss's footfall: the pad and the level feel it, nothing shakes loose */
export function footfall(g: Game, at: THREE.Vector3, scale: number) {
  const k = clamp(1 - at.distanceTo(g.player.pos) / K.stepReach, 0, 1) ** 1.6 * Math.min(1, scale / 2.6);
  rumble.hit(0.55 * k, 0.2 * k, 0.16);
  g.script.onQuake?.(at, 0.06);
}

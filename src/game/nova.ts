// NOVA MORTAR shells and the radial blast every heavy weapon in the game shares (the mortar, the Slag Hauler's
// crucible spilling, the Titan). A shell lobs on a ballistic arc, bounces once off the world and detonates on the
// second touch, on any robot, or when it runs out of fuse. Fired at your feet (it touches down within the arming
// window) it bursts at once: that's the rocket jump.
import * as THREE from 'three';
import { Q_SHOT_PLAYER, Q_WORLD } from './physics';
import type { Game } from './game';
import type { DamageInfo } from './enemies';
import { audio } from '../audio';
import { T } from '../tuning';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const _v = new THREE.Vector3(), _d = new THREE.Vector3();
export const NOVA = { speed: 30, lift: 2.2, gravity: 16, radius: 5.2, damage: 120, arm: 0.22, fuse: 0.85, life: 4, color: 0x9fd8ff };

export interface BlastOpts {
  /** damage at the centre (falls off to a quarter at the edge) */
  damage: number; radius: number;
  color?: number;
  /** player knockback at the centre, m/s (rocket jumps) */
  knock?: number;
  /** damage to the player at the centre, before difficulty scaling */
  self?: number;
  /** who caused it: robots don't hurt each other with their own slag unless this is false */
  byPlayer?: boolean;
  /** station heat it makes (default: T.heat.blast when the player caused it, none otherwise) */
  heat?: number;
}

/** a blast: damage and part-stripping on robots, bursts canisters and breakables, knocks the player about */
export function blast(g: Game, p: THREE.Vector3, o: BlastOpts) {
  const R = o.radius, fall = (d: number) => Math.max(0, 1 - Math.max(0, d) / R);
  const coolant = g.canisters.filter((c) => !c.dead && c.pos.distanceTo(p) < R * 0.8), shot = o.byPlayer ? { coolant } : undefined;
  for (const e of g.enemies) {
    if (e.dead || e.suspended) continue;
    const { c, r } = e.nearestPart(p), d = c.distanceTo(p) - r;
    if (d > R || !g.physics.los(p, c)) continue;
    const k = 0.25 + 0.75 * fall(d) ** 1.2;
    const info: DamageInfo = { amount: o.damage * k, point: c.clone().lerp(p, 0.35), dir: _d.copy(c).sub(p).normalize().clone(), kind: 'blast', shot };
    e.onBlast(p, k);
    e.damage(info);
    if (!e.dead) e.stagger = Math.max(e.stagger, 0.3 + k * 0.5);
  }
  for (const c of coolant) g.after(0.06 + c.pos.distanceTo(p) * 0.02, () => g.burstCanister(c));
  for (const f of g.fracts) {
    if (f.broken) continue;
    _v.set((f.def.min[0] + f.def.max[0]) / 2, (f.def.min[1] + f.def.max[1]) / 2, (f.def.min[2] + f.def.max[2]) / 2);
    const d = _v.distanceTo(p) - 0.6;
    if (d < R) g.hitFract(f, { amount: o.damage * (0.4 + 0.6 * fall(d)), point: _v.clone(), dir: _v.clone().sub(p).normalize(), kind: 'blast' });
  }
  // the player: shoved away from the centre (up when it's under you), a little hurt
  const pl = g.player, body = _v.set(pl.pos.x, pl.pos.y + 0.9, pl.pos.z), pd = body.distanceTo(p);
  if (pd < R * 0.85 && g.physics.los(p, pl.eye())) {
    const k = fall(pd / 0.85);
    if (o.knock) {
      const dir = body.clone().sub(p); if (dir.lengthSq() < 1e-4) dir.set(0, 1, 0); dir.normalize();
      dir.y = Math.max(dir.y, 0.35); dir.normalize();
      pl.impulse(dir.multiplyScalar(o.knock * (0.35 + 0.65 * k)));
    }
    if (o.self) pl.damage(o.self * k * (g.difficulty === 'operator' ? 0.5 : 1), p);
  }
  // the show: a white-blue flash, a shock ring of sparks, smoke rolling out, a scorch on whatever it hit
  const col = new THREE.Color(o.color ?? NOVA.color);
  g.fx.explosion(p, col, R);
  g.stationHeat.add(o.heat ?? (o.byPlayer ? T.heat.blast : 0), 'blast');
  for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2; g.fx.glow.spawn(p, _v.set(Math.cos(a), rnd(0, 0.15), Math.sin(a)).multiplyScalar(rnd(9, 13)), col, rnd(0.15, 0.3), rnd(0.25, 0.4), 0, 4, -0.2); }
  const down = g.physics.ray(p.clone().add(_v.set(0, 0.3, 0)), _v.set(0, -1, 0), R * 0.6, Q_WORLD);
  if (down) g.fx.decal(down.point, down.normal, 2.6);
  const near = Math.max(0, 1 - pl.eye().distanceTo(p) / 30);
  g.fx.addTrauma(0.2 + near * 0.5); g.post.aberration(0.3 + near * 0.6);
  audio.play('explosion', { pos: p, volume: 0.9 }); audio.play('nova_blast', { pos: p });
  g.alertNear(p, 28);
}

interface Shell { mesh: THREE.Object3D; pos: THREE.Vector3; vel: THREE.Vector3; age: number; bounced: boolean; fuse: number; live: boolean; trail: number }

/** the mortar's shells in flight (pooled meshes) */
export class NovaShells {
  private list: Shell[] = [];
  private geo = new THREE.IcosahedronGeometry(0.11, 2);
  private halo = new THREE.SphereGeometry(0.2, 12, 8);
  private core = new THREE.MeshBasicMaterial({ color: new THREE.Color(NOVA.color).multiplyScalar(5), toneMapped: false });
  private glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(NOVA.color).multiplyScalar(0.9), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  constructor(private g: Game) {}

  fire(from: THREE.Vector3, vel: THREE.Vector3) {
    let s = this.list.find((x) => !x.live);
    if (!s) {
      const m = new THREE.Mesh(this.geo, this.core); m.add(new THREE.Mesh(this.halo, this.glow));
      s = { mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), age: 0, bounced: false, fuse: 0, live: false, trail: 0 };
      this.list.push(s); this.g.scene.add(m);
    }
    s.pos.copy(from); s.vel.copy(vel); s.age = 0; s.bounced = false; s.fuse = 0; s.live = true; s.trail = 0;
    s.mesh.visible = true; s.mesh.position.copy(from);
  }

  update(dt: number) {
    const g = this.g;
    for (const s of this.list) {
      if (!s.live) continue;
      s.age += dt;
      if (s.bounced) { s.fuse -= dt; if (s.fuse <= 0) { this.detonate(s, s.pos.clone()); continue; } }
      if (s.age > NOVA.life) { this.detonate(s, s.pos.clone()); continue; }
      s.vel.y -= NOVA.gravity * dt;
      const step = s.vel.length() * dt, dir = _d.copy(s.vel).normalize();
      const hit = g.physics.ray(s.pos, dir, step + 0.11, Q_SHOT_PLAYER, g.player.collider);
      if (hit) {
        const owner = g.physics.owners.get(hit.collider.handle);
        // robots, a second touch, or a touch inside the arming window (point blank: rocket jumps) set it off
        if (g.isEnemy(owner) || s.bounced || s.age < NOVA.arm) { this.detonate(s, hit.point.clone().addScaledVector(hit.normal, 0.25)); continue; }
        // the one bounce: reflect, lose most of the energy, light the fuse
        s.pos.copy(hit.point).addScaledVector(hit.normal, 0.12);
        const vn = s.vel.dot(hit.normal);
        s.vel.addScaledVector(hit.normal, -2 * vn).multiplyScalar(0.55);
        s.bounced = true; s.fuse = NOVA.fuse;
        g.fx.sparkBurst(hit.point, hit.normal, 14, NOVA.color, 6);
        audio.play('nova_bounce', { pos: hit.point });
        continue;
      }
      s.pos.addScaledVector(s.vel, dt);
      s.mesh.position.copy(s.pos);
      const pulse = s.bounced ? 1 + Math.sin(s.fuse * 40) * 0.35 : 1;
      s.mesh.scale.setScalar(pulse);
      s.trail += dt;
      if (s.trail > 0.012) { s.trail = 0; g.fx.glow.spawn(s.pos, _v.set(rnd(-0.3, 0.3), rnd(0, 0.4), rnd(-0.3, 0.3)), new THREE.Color(NOVA.color), rnd(0.12, 0.2), rnd(0.2, 0.35), 0, 0.5, -0.4, 0.9); }
    }
  }
  private detonate(s: Shell, p: THREE.Vector3) {
    s.live = false; s.mesh.visible = false;
    blast(this.g, p, { damage: NOVA.damage * (this.g.overclock > 0 ? 1.15 : 1), radius: NOVA.radius, knock: 17, self: 9, byPlayer: true });
  }
  clear() { for (const s of this.list) { s.live = false; s.mesh.visible = false; } }
}

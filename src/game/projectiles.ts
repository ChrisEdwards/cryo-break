import * as THREE from 'three';
import { Q_SHOT_ENEMY, Q_SHOT_PLAYER, Q_WORLD, RAPIER } from './physics';
import type { Game } from './game';
import type { DamageInfo, Enemy, Shot } from './enemies';
import { canisterOf } from './coolant';
import { VoltHits } from './volt-hit';

const _end = new THREE.Vector3();
const _foliageEnd = new THREE.Vector3();
import { audio } from '../audio';

interface Proj {
  /** heard on its way past (audio/emitters.ts) */
  readonly whirr: 'flight';
  shape: ProjectileShape; pos: THREE.Vector3; vel: THREE.Vector3; life: number; dmg: number;
  enemy: boolean; kind: DamageInfo['kind']; color: number; size: number; active: boolean; trail: number; whooshed: boolean; shot?: Shot;
}
type ProjectileShape = 'bolt' | 'pellet' | 'orb';
type ProjectileBatch = { mesh: THREE.InstancedMesh; capacity: number };

export class Projectiles {
  list: Proj[] = [];
  private boltGeo = new THREE.CapsuleGeometry(0.035, 0.7, 4, 8);
  private pelletGeo = new THREE.CapsuleGeometry(0.025, 0.35, 3, 6);
  private orbGeo = new THREE.SphereGeometry(1, 16, 12);
  private material = new THREE.MeshBasicMaterial({ toneMapped: false });
  private batches = new Map<ProjectileShape, ProjectileBatch>();
  private pose = new THREE.Object3D();
  private target = new THREE.Vector3();
  private color = new THREE.Color();
  beams: { mesh: THREE.Mesh; life: number }[] = [];
  private volt: VoltHits;
  constructor(private g: Game) {
    this.volt = new VoltHits(g);
    this.boltGeo.rotateX(Math.PI / 2); this.pelletGeo.rotateX(Math.PI / 2);
    // Made with the level, tint and all: the first robot to shoot had their shader compiled in view (60 ms).
    for (const [shape, geometry] of [['bolt', this.boltGeo], ['pellet', this.pelletGeo], ['orb', this.orbGeo]] as const) this.batches.set(shape, { mesh: this.createBatch(geometry, 32), capacity: 32 });
  }
  private get(shape: ProjectileShape) {
    let p = this.list.find((x) => !x.active && x.shape === shape);
    if (!p) {
      p = { whirr: 'flight', shape, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, dmg: 0, enemy: false,
        kind: 'bolt', color: 0, size: 0, active: false, trail: 0, whooshed: false };
      this.list.push(p);
    }
    p.active = true; p.trail = 0; p.shot = undefined;
    return p;
  }

  playerShot(from: THREE.Vector3, vel: THREE.Vector3, dmg: number, kind: 'bolt' | 'pellet', color: number, shot?: Shot) {
    const p = this.get(kind);
    p.pos.copy(from); p.vel.copy(vel); p.life = 1.2; p.dmg = dmg; p.enemy = false; p.kind = kind; p.color = color; p.size = 0.05; p.shot = shot;
  }
  enemyOrb(from: THREE.Vector3, vel: THREE.Vector3, dmg: number, color: number, size: number) {
    const p = this.get('orb');
    p.pos.copy(from); p.vel.copy(vel); p.life = 5; p.dmg = dmg; p.enemy = true; p.kind = 'bolt'; p.color = color; p.size = size;
  }

  private createBatch(geometry: THREE.BufferGeometry, capacity: number) {
    const mesh = new THREE.InstancedMesh(geometry, this.material, capacity);
    mesh.name = 'Projectile batch';
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, this.color);
    this.g.scene.add(mesh);
    return mesh;
  }

  private syncProjectiles() {
    for (const batch of this.batches.values()) batch.mesh.count = 0;
    for (const p of this.list) {
      if (!p.active) continue;
      const batch = this.batches.get(p.shape)!;
      if (batch.mesh.count === batch.capacity) {
        const old = batch.mesh;
        batch.capacity *= 2;
        batch.mesh = this.createBatch(old.geometry, batch.capacity);
        batch.mesh.instanceMatrix.array.set(old.instanceMatrix.array);
        batch.mesh.count = old.count;
        for (let i = 0; i < old.count; i++) {
          old.getColorAt(i, this.color);
          batch.mesh.setColorAt(i, this.color);
        }
        old.removeFromParent();
        old.dispose();
      }
      this.pose.position.copy(p.pos);
      this.pose.scale.setScalar(p.enemy ? p.size : 1);
      this.pose.lookAt(this.target.copy(p.pos).add(p.vel));
      this.pose.updateMatrix();
      const i = batch.mesh.count++;
      batch.mesh.setMatrixAt(i, this.pose.matrix);
      batch.mesh.setColorAt(i, this.color.set(p.color).multiplyScalar(p.enemy ? 5 : 6));
    }
    for (const { mesh } of this.batches.values()) if (mesh.count) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }

  /** the lance lands: on a robot, or on whatever stopped it */
  private strike(at: THREE.Vector3, n: THREE.Vector3, on: Enemy | null) {
    this.volt.hit(at, n, on);
    audio.play(on ? 'lance_hit' : 'lance_wall', { pos: at });
  }

  /** Volt-Lance: instant piercing rail */
  lance(from: THREE.Vector3, dir: THREE.Vector3, dmg: number, pierce: number) {
    let origin = from.clone(); const hitColliders: RAPIER.Collider[] = []; let end = from.clone().addScaledVector(dir, 120);
    const pierced = new Set<Enemy>();
    // it goes through robots and stops at a canister
    const can = canisterOf(this.g, this.g.physics.ray(from, dir, 120, Q_WORLD)?.collider), shot: Shot = { coolant: can ? [can] : [] };
    // a long body can lie along the rail: it is hurt once, and its other links neither stop the rail nor use up its reach
    let through = 0;
    for (let i = 0; i < pierce + 1; i++) {
      const hit = this.g.physics.ray(origin, dir, 120, Q_SHOT_PLAYER, hitColliders[hitColliders.length - 1]);
      const owner = hit && this.g.physics.owners.get(hit.collider.handle);
      // a robot grazed by the rail (inside its pad) before whatever the ray struck: it takes the hit and the rail goes on
      const stop = hit ? hit.point : _end.copy(origin).addScaledVector(dir, 120);
      const ph = this.g.padHit(origin, stop, 0, pierced);
      if (ph && ph.e !== owner) {
        this.g.foliage?.shred(origin, _foliageEnd.copy(origin).lerp(stop, ph.s), 0.05);
        this.g.script.onPlayerShot?.(origin, ph.point);
        this.hitOwner(ph.e, { amount: dmg, point: ph.point, dir, kind: 'lance', shot }, dir.clone().negate()); this.strike(ph.point, dir.clone().negate(), ph.e); pierced.add(ph.e);
        origin = origin.clone().lerp(stop, ph.s).addScaledVector(dir, 0.05); continue;
      }
      this.g.foliage?.shred(origin, stop, 0.05);
      this.g.script.onPlayerShot?.(origin, stop);
      if (!hit) break;
      if (this.g.isEnemy(owner)) {
        if (pierced.has(owner) && through++ < 48) { hitColliders.push(hit.collider); origin = hit.point.clone().addScaledVector(dir, 0.05); i--; continue; }
        pierced.add(owner);
      }
      if (this.hitOwner(owner, { amount: dmg, point: hit.point, dir, kind: 'lance', shot }, hit.normal)) {
        this.strike(hit.point, hit.normal, this.g.isEnemy(owner) ? owner : null);
        hitColliders.push(hit.collider); origin = hit.point.clone().addScaledVector(dir, 0.05); continue;
      }
      end = hit.point; this.strike(hit.point, hit.normal, null); break;
    }
    // ionized trail
    const L = from.distanceTo(end);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, L, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x9fe8ff).multiplyScalar(6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.position.copy(from).add(end).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    this.g.scene.add(m); this.beams.push({ mesh: m, life: 0.6 });
    for (let t = 0; t < L; t += 0.6) this.g.fx.glow.spawn(from.clone().addScaledVector(dir, t), new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.3, (Math.random() - 0.5) * 0.4), new THREE.Color(0.5, 0.85, 1), 0.08, 0.5 + Math.random() * 0.5, -0.2, 1);
  }

  /** returns true if the owner absorbed the hit as a target (so a lance may keep going) */
  hitOwner(owner: unknown, d: DamageInfo, normal: THREE.Vector3): boolean {
    const g = this.g;
    if (!owner) return false;
    if (g.isEnemy(owner)) { owner.damage(d); g.fx.impact(d.point, normal, 0xffb060, d.kind === 'pellet' ? false : true, false); audio.play('impact_metal', { pos: d.point, volume: 0.5 }); return true; }
    const o = owner as { segmentOf?: { segmentHit(i: number, d: DamageInfo): void }; index?: number; onHit?: (d: DamageInfo, n: THREE.Vector3) => void };
    if (o.segmentOf) { o.segmentOf.segmentHit(o.index!, d); g.fx.sparkBurst(d.point, normal, 10, 0xffb040, 7); return true; }
    if (o.onHit) { o.onHit(d, normal); return false; }
    return false;
  }

  update(dt: number) {
    const g = this.g;
    for (const p of this.list) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { this.kill(p); continue; }
      const step = p.vel.length() * dt;
      const dir = p.vel.clone().normalize();
      const hit = g.physics.ray(p.pos, dir, step + p.size, p.enemy ? Q_SHOT_ENEMY : Q_SHOT_PLAYER);
      // your shots: a near miss on a robot (inside its difficulty pad, short of any wall) counts as a hit
      if (!p.enemy) {
        const stop = hit ? hit.point : _end.copy(p.pos).addScaledVector(dir, step + p.size);
        const ph = !g.isEnemy(hit && g.physics.owners.get(hit.collider.handle)) && g.padHit(p.pos, stop, p.size);
        g.foliage?.shred(p.pos, ph ? _foliageEnd.copy(p.pos).lerp(stop, ph.s) : stop, p.size);
        g.script.onPlayerShot?.(p.pos, ph ? ph.point : stop);
        if (ph) { this.hitOwner(ph.e, { amount: p.dmg, point: ph.point, dir, kind: p.kind, shot: p.shot }, dir.clone().negate()); this.kill(p); continue; }
      } else g.foliage?.shred(p.pos, hit ? hit.point : _end.copy(p.pos).addScaledVector(dir, step), p.size * 0.5);
      if (hit) {
        const owner = g.physics.owners.get(hit.collider.handle);
        const d: DamageInfo = { amount: p.dmg, point: hit.point, dir, kind: p.kind, shot: p.shot };
        if (p.enemy) {
          if (owner === g.player) { g.player.damage(p.dmg, p.pos.clone().sub(p.vel)); g.fx.sparkBurst(hit.point, hit.normal, 8, p.color, 5); }
          else { const o = owner as { onHit?: (d: DamageInfo, n: THREE.Vector3) => void } | undefined; o?.onHit?.(d, hit.normal); g.fx.impact(hit.point, hit.normal, p.color, false); audio.play('enemy_projectile_impact', { pos: hit.point, volume: 0.6 }); }
        } else if (!this.hitOwner(owner, d, hit.normal)) {
          g.fx.impact(hit.point, hit.normal, p.color, p.kind !== 'pellet');
          audio.play(owner ? 'impact_glass' : 'impact_wall', { pos: hit.point, volume: p.kind === 'pellet' ? 0.25 : 0.45 });
        }
        this.kill(p); continue;
      }
      p.pos.addScaledVector(p.vel, dt);
      // trails
      p.trail += dt;
      if (p.enemy) {
        if (p.trail > 0.016) { p.trail = 0; g.fx.glow.spawn(p.pos, new THREE.Vector3(), new THREE.Color(p.color), p.size * 2.6, 0.22, 0, 0, -0.5, 0.8); }
        // near-miss whoosh
        const ep = g.player.eye();
        if (!p.whooshed && p.pos.distanceTo(ep) < 1.6) { p.whooshed = true; audio.play('dash', { pos: p.pos, volume: 0.2, pitch: 1.8 }); }
      } else if (p.trail > 0.02) { p.trail = 0; g.fx.glow.spawn(p.pos, new THREE.Vector3(), new THREE.Color(p.color).multiplyScalar(0.6), 0.06, 0.12, 0, 0, 0, 0.8); }
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i]; b.life -= dt;
      (b.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, b.life / 0.6) ** 5; // gone before it can hide the hit
      b.mesh.scale.x = b.mesh.scale.z = 1 - (0.6 - b.life) * 1.2;
      if (b.life <= 0) { b.mesh.removeFromParent(); b.mesh.geometry.dispose(); this.beams.splice(i, 1); }
    }
    this.volt.update(dt);
    this.syncProjectiles();
  }
  kill(p: Proj) { p.active = false; p.whooshed = false; }
  clearEnemy() {
    for (const p of this.list) if (p.enemy) this.kill(p);
    this.syncProjectiles();
  }
}

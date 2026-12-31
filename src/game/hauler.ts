// SLAG HAULER: HALCYON's tracked crucible carrier, now heavy artillery. It keeps its distance and lobs arcing blobs of
// molten slag that leave burning pools for 4 s. Telegraph: the crucible tips back, its coils and melt go white-hot and
// gurgle (0.8 s), and the landing spot is marked on the floor. Coolant or a charged wrench freezes a pool into a safe
// slag plate. Shoot out the crucible mount and the melt spills over its own deck; then it can only ram.
import * as THREE from 'three';
import { T } from '../tuning';
import { Enemy, type DamageInfo } from './enemies';
import { Q_SHOT_ENEMY, Q_WORLD } from './physics';
import type { Game } from './game';
import { audio } from '../audio';
import type { HaulerRig } from '../render/robots-foundry';
import { ROBOT_SKINS } from '../render/robot-skins';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const GRAV = 20, POOL_LIFE = 4, PLATE_LIFE = 14, BURN_DPS = 16;
const HOT = new THREE.Color(0xff7a20), WHITE = new THREE.Color(0xfff0d0);
const _v = new THREE.Vector3();

// ------------------------------------------------------------------ slag in flight, landing marks, pools and plates
interface Blob { mesh: THREE.Mesh; pos: THREE.Vector3; vel: THREE.Vector3; age: number; mark: THREE.Object3D | null; size: number }
interface Pool { mesh: THREE.Mesh; pos: THREE.Vector3; r: number; t: number; frozen: boolean; tick: number; owner?: Enemy; mat: THREE.MeshStandardMaterial }

let poolTex: { mask: THREE.CanvasTexture; crust: THREE.CanvasTexture; seams: THREE.CanvasTexture } | null = null;
/**
 * Three maps from one random crust: `mask` (the ragged splash outline, for alpha), `crust` (mid-grey plates with bright
 * seams and a running centre: what a burning pool emits) and `seams` (the same with black plates: a cooled plate's glow)
 */
function slagTextures() {
  if (poolTex) return poolTex;
  const outline: [number, number][] = [];
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = 112 + Math.sin(i * 2.7) * 8 + Math.sin(i * 5.3) * 6; outline.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); }
  const plates: { pts: [number, number][]; d: number; v: number }[] = [];
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * 118, px = 128 + Math.cos(a) * d, py = 128 + Math.sin(a) * d, r = 6 + Math.random() * 9 + d * 0.04;
    const pts: [number, number][] = []; for (let k = 0; k < 6; k++) { const t = (k / 6) * Math.PI * 2 + Math.random() * 0.6; pts.push([px + Math.cos(t) * r, py + Math.sin(t) * r]); }
    plates.push({ pts, d, v: Math.random() });
  }
  const paint = (plate: (v: number, d: number) => number, centre: boolean, soft: boolean) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!;
    if (soft) { const g = x.createRadialGradient(128, 128, 10, 128, 128, 124); g.addColorStop(0, '#fff'); g.addColorStop(0.75, '#eee'); g.addColorStop(1, '#000'); x.fillStyle = g; } else x.fillStyle = '#fff';
    x.beginPath(); for (const [px, py] of outline) x.lineTo(px, py); x.fill();
    if (plate(0, 0) >= 0) {
      x.globalCompositeOperation = 'source-atop';
      for (const p of plates) { const v = plate(p.v, p.d); x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); for (const [px, py] of p.pts) x.lineTo(px, py); x.fill(); }
      if (centre) { const h = x.createRadialGradient(128, 128, 0, 128, 128, 50); h.addColorStop(0, 'rgba(255,255,255,.95)'); h.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = h; x.fillRect(0, 0, 256, 256); }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  poolTex = {
    mask: paint(() => -1, false, true),
    crust: paint((v, d) => 120 + v * 50 - (d / 118) * 40, true, false),
    seams: paint((v) => v * 12, false, false),
  };
  return poolTex;
}

let glowTex: THREE.CanvasTexture | null = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (glowTex = new THREE.CanvasTexture(c));
}

export class SlagSystem {
  private blobs: Blob[] = []; private pools: Pool[] = []; private marks: THREE.Mesh[] = [];
  private blobGeo = new THREE.IcosahedronGeometry(0.26, 1);
  private blobMat = new THREE.MeshStandardMaterial({ color: 0x1a0a04, emissive: 0xff8a30, emissiveIntensity: 4, roughness: 0.8, toneMapped: false });
  private disc = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
  private markGeo = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2);
  private markMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff6a20).multiplyScalar(2.5), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  private fillMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff5a18).multiplyScalar(0.7), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  constructor(private g: Game) {}

  /** where a throw will land: an orange ring on the floor, pulsing faster as the slag comes down */
  mark(at: THREE.Vector3, r: number) {
    let m = this.marks.find((x) => !x.visible);
    if (!m) { m = new THREE.Mesh(this.markGeo, this.markMat); m.add(new THREE.Mesh(this.disc, this.fillMat)); m.children[0]!.scale.setScalar(0.3); this.marks.push(m); this.g.scene.add(m); }
    m.position.copy(at).add(_v.set(0, 0.04, 0)); m.scale.setScalar(r); m.visible = true; m.userData.t = 0;
    return m;
  }
  unmark(m: THREE.Object3D | null) { if (m) m.visible = false; }

  lob(from: THREE.Vector3, to: THREE.Vector3, T: number, mark: THREE.Object3D | null, size = 1) {
    const vel = new THREE.Vector3((to.x - from.x) / T, (to.y - from.y + 0.5 * GRAV * T * T) / T, (to.z - from.z) / T);
    let b = this.blobs.find((x) => !x.mesh.visible);
    if (!b) { b = { mesh: new THREE.Mesh(this.blobGeo, this.blobMat), pos: new THREE.Vector3(), vel, age: 0, mark: null, size }; this.blobs.push(b); this.g.scene.add(b.mesh); }
    b.pos.copy(from); b.vel.copy(vel); b.age = 0; b.mark = mark; b.size = size; b.mesh.visible = true; b.mesh.scale.setScalar(size);
  }

  /** a burning pool (owner: a robot it was spilled on burns too) */
  pool(at: THREE.Vector3, r: number, owner?: Enemy) {
    const tx = slagTextures(), mat = new THREE.MeshStandardMaterial({ color: 0x120a06, map: tx.crust, alphaMap: tx.mask, transparent: true, emissive: HOT.clone(), emissiveMap: tx.crust, emissiveIntensity: 3.2, roughness: 0.85, metalness: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, toneMapped: false });
    const mesh = new THREE.Mesh(this.disc, mat); mesh.position.copy(at).add(_v.set(0, 0.03, 0)); mesh.rotation.y = Math.random() * 6.28; mesh.scale.setScalar(0.3);
    this.g.scene.add(mesh);
    this.pools.push({ mesh, pos: at.clone(), r, t: 0, frozen: false, tick: 0, owner, mat });
    audio.play('slag_sizzle', { pos: at });
  }

  /** coolant or a charged wrench: every burning pool touching this sphere sets into a cold, walkable plate */
  freezeNear(p: THREE.Vector3, r: number) {
    let n = 0;
    for (const q of this.pools) {
      if (q.frozen || q.t > POOL_LIFE) continue;
      if (Math.hypot(q.pos.x - p.x, q.pos.z - p.z) > r + q.r || Math.abs(q.pos.y - p.y) > r + 1.5) continue;
      q.frozen = true; q.t = 0; n++;
      q.mat.color.setHex(0x6a6460); q.mat.emissiveMap = slagTextures().seams; q.mat.emissive.setHex(0xff4a10); q.mat.emissiveIntensity = 2.2; q.mat.roughness = 0.95; q.mat.metalness = 0.35; q.mat.depthWrite = true; q.mat.needsUpdate = true;
      for (let i = 0; i < 24; i++) this.g.fx.smoke.spawn(q.pos.clone().add(_v.set(rnd(-1, 1) * q.r * 0.7, 0.1, rnd(-1, 1) * q.r * 0.7)), _v.set(rnd(-0.6, 0.6), rnd(1.5, 3.5), rnd(-0.6, 0.6)), new THREE.Color(0.85, 0.88, 0.9), rnd(0.4, 0.9), rnd(1, 2), -0.2, 2, 1.2, 0.35);
      audio.play('slag_freeze', { pos: q.pos });
    }
    return n;
  }
  /** is this floor point inside a live pool? (AI avoids them, nothing else) */
  burning(p: THREE.Vector3) { return this.pools.some((q) => !q.frozen && q.t < POOL_LIFE && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < q.r); }

  update(dt: number) {
    const g = this.g, pl = g.player;
    // blobs: ballistic, trailing embers and smoke; burst into a pool where they land
    for (const b of this.blobs) {
      if (!b.mesh.visible) continue;
      b.age += dt; b.vel.y -= GRAV * dt;
      const step = b.vel.length() * dt, dir = _v.copy(b.vel).normalize().clone();
      const hit = g.physics.ray(b.pos, dir, step + 0.25 * b.size, Q_SHOT_ENEMY);
      if (hit || b.age > 4) { this.land(b, hit ? hit.point : b.pos.clone(), hit ? g.physics.owners.get(hit.collider.handle) === pl : false); continue; }
      b.pos.addScaledVector(b.vel, dt); b.mesh.position.copy(b.pos); b.mesh.rotation.x += dt * 5; b.mesh.rotation.z += dt * 3;
      if (Math.random() < dt * 60) g.fx.glow.spawn(b.pos, _v.set(rnd(-0.5, 0.5), rnd(-0.2, 0.6), rnd(-0.5, 0.5)), new THREE.Color(1, 0.45, 0.12), rnd(0.12, 0.25), rnd(0.3, 0.6), 4, 1, -0.3);
      if (Math.random() < dt * 14) g.fx.smoke.spawn(b.pos, _v.set(0, 0.6, 0), new THREE.Color(0.16, 0.14, 0.13), rnd(0.3, 0.5), rnd(0.8, 1.4), -0.2, 1.6, 0.8, 0.4);
      // the near-miss roar
      if (!b.mesh.userData.near && b.pos.distanceTo(pl.eye()) < 3) { b.mesh.userData.near = true; audio.play('dash', { pos: b.pos, volume: 0.3, pitch: 0.6 }); }
    }
    for (const m of this.marks) if (m.visible) { m.userData.t += dt; const k = m.userData.t as number; (m.children[0] as THREE.Mesh).scale.setScalar(0.3 + 0.7 * Math.min(1, k / 1.8)); m.rotation.y += dt * 0.8; }
    this.markMat.opacity = 0.55 + Math.sin(g.time.now * 18) * 0.3;
    // pools: spread, burn whatever stands in them, cool; plates linger then fade
    const feet = pl.pos;
    for (let i = this.pools.length - 1; i >= 0; i--) {
      const q = this.pools[i]!; q.t += dt;
      const grow = Math.min(1, q.t / 0.25), r = q.r * (q.frozen ? 1 : 0.3 + 0.7 * grow);
      q.mesh.scale.setScalar(r);
      if (!q.frozen) {
        const cool = Math.max(0, (q.t - POOL_LIFE) / 0.8);
        q.mat.emissiveIntensity = (3.2 + Math.sin(q.t * 9 + i) * 0.4) * (1 - cool); q.mat.opacity = 1 - cool;
        if (q.t < POOL_LIFE) {
          if (Math.random() < dt * 22) g.fx.glow.spawn(q.pos.clone().add(_v.set(rnd(-1, 1) * r * 0.6, 0.1, rnd(-1, 1) * r * 0.6)), _v.set(rnd(-0.3, 0.3), rnd(1, 2.5), rnd(-0.3, 0.3)), new THREE.Color(1, 0.5, 0.15), rnd(0.06, 0.14), rnd(0.4, 0.9), 0, 0.6, -0.2);
          if (Math.random() < dt * 4) g.fx.smoke.spawn(q.pos.clone().add(_v.set(rnd(-1, 1) * r * 0.5, 0.2, rnd(-1, 1) * r * 0.5)), _v.set(0, rnd(0.6, 1.2), 0), new THREE.Color(0.2, 0.17, 0.15), rnd(0.4, 0.8), rnd(1.4, 2.4), -0.1, 1.6, 1, 0.3);
          q.tick -= dt;
          if (q.tick <= 0) {
            q.tick = 0.2;
            const inside = (p: THREE.Vector3, h: number) => Math.hypot(p.x - q.pos.x, p.z - q.pos.z) < r * 0.92 && p.y - q.pos.y > -0.4 && p.y - q.pos.y < h;
            if (!pl.dead && inside(feet, 0.6)) { pl.damage(BURN_DPS * 0.2, q.pos); if (Math.random() < 0.4) audio.play('slag_sizzle', { pos: feet, volume: 0.4 }); }
            if (q.owner && !q.owner.dead && inside(q.owner.pos, 1)) q.owner.damage({ amount: 18 * 0.2 * 4, point: q.owner.chest, dir: new THREE.Vector3(0, 1, 0), kind: 'blast' });
          }
        }
        if (cool >= 1) this.drop(i);
      } else {
        q.mat.emissiveIntensity = Math.max(0.15, 2.2 - q.t * 0.35); // the seams cool from orange to a dull glow
        if (q.t > PLATE_LIFE) { q.mat.opacity = Math.max(0, 1 - (q.t - PLATE_LIFE) / 1.5); if (q.mat.opacity <= 0) this.drop(i); }
      }
    }
  }
  private land(b: Blob, at: THREE.Vector3, onPlayer: boolean) {
    const g = this.g; b.mesh.visible = false; b.mesh.userData.near = false; this.unmark(b.mark); b.mark = null;
    g.fx.sparkBurst(at, { x: 0, y: 1, z: 0 } as THREE.Vector3, 30, 0xff9a40, 8);
    for (let i = 0; i < 18; i++) g.fx.glow.spawn(at, _v.set(rnd(-1, 1), rnd(0.4, 1.4), rnd(-1, 1)).multiplyScalar(rnd(2, 6)), new THREE.Color(1, 0.5, 0.15), rnd(0.1, 0.22), rnd(0.4, 0.9), 14, 1.5, -0.3);
    g.fx.flash(at, 0xff7a20, 60, 9, 0.3);
    // the splash hurts close by; a direct hit hurts more
    const d = g.player.pos.clone().add(_v.set(0, 0.9, 0)).distanceTo(at);
    if (onPlayer) g.player.damage(20 * b.size, at); else if (d < 2.2 * b.size) g.player.damage(10 * b.size * (1 - d / (2.2 * b.size)) + 3, at);
    // it pools where it lands: on the floor under it if it hit a wall or you
    const down = g.physics.ray(at.clone().add(_v.set(0, 0.4, 0)), new THREE.Vector3(0, -1, 0), 8, Q_WORLD);
    if (down && down.normal.y > 0.6) this.pool(down.point, 2.1 * b.size);
    else audio.play('slag_sizzle', { pos: at });
  }
  private drop(i: number) { const q = this.pools[i]!; q.mesh.removeFromParent(); q.mat.dispose(); this.pools.splice(i, 1); }
  clear() { for (const b of this.blobs) { b.mesh.visible = false; this.unmark(b.mark); } for (const m of this.marks) m.visible = false; while (this.pools.length) this.drop(this.pools.length - 1); }
}
export const slag = (g: Game) => g.system('slag', () => new SlagSystem(g));

// ------------------------------------------------------------------ the Hauler
export class Hauler extends Enemy {
  type = 'hauler' as const; radius = 1.05; halfH = 0.3; centerY = 1.15;
  rig: HaulerRig;
  hmode: 'drive' | 'tip' | 'throw' | 'ram' | 'shove' = 'drive'; mt = 0;
  mountHp = 70; spilled = false; burn = 0; burnTick = 0;
  private target = new THREE.Vector3(); private mark: THREE.Object3D | null = null; private speed = 0; private trackT = 0; private smokeT = 0; private strafe = Math.random() < 0.5 ? 1 : -1; private lunged = false;
  constructor(g: Game) {
    super(g, 260, ROBOT_SKINS.hauler.materials().paint, ROBOT_SKINS.hauler.materials().frame);
    this.threat = 0.7; this.dropValue = 6;
    this.rig = ROBOT_SKINS.hauler.build(this.root, this.rm);
    // the heat over the open crucible: you can't see into it from the floor, so the air above it glows
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff8a30, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.glow.position.set(0, 0.55, 0); this.glow.scale.setScalar(1.4); this.rig.crucible.add(this.glow);
  }
  private glow: THREE.Sprite;
  onFreeze() { this.cancelThrow(); }
  private cancelThrow() { if (this.hmode === 'tip' || this.hmode === 'throw') { this.hmode = this.spilled ? 'ram' : 'drive'; this.releaseToken(); } slag(this.g).unmark(this.mark); this.mark = null; }

  private travelSpeed = 0;
  think(dt: number) {
    const x = this.pos.x, z = this.pos.z, yaw = this.yaw;
    let shove = 0;
    const g = this.g, pl = g.player, rig = this.rig;
    this.mt += dt; this.cooldown -= dt;
    const toP = pl.pos.clone().sub(this.pos).setY(0), dist = toP.length();
    const gravity = new THREE.Vector3(0, -8 * dt, 0);
    let want = 0; // forward speed it wants (negative: reverse)
    // the crucible's resting attitude, and its heat
    let tilt = 0, heat = 0;
    switch (this.hmode) {
      case 'drive': {
        if (!this.alerted) { this.move(gravity); break; }
        const face = this.faceToward(pl.pos, 1.1, dt);
        want = dist > 20 ? 2.6 : dist < 9 ? -1.8 : 0;
        if (want === 0 && face < 0.4) { this.strafeT(dt); want = 1.2 * this.strafe; this.yaw += this.strafe * 0.5 * dt; }
        if (this.cooldown <= 0 && dist < 34 && face < 0.35 && this.canSee() && this.wantToken()) {
          this.hmode = 'tip'; this.mt = 0;
          // aim where you'll be, read off the floor under it, and mark it
          const lead = new THREE.Vector3(pl.vel.x, 0, pl.vel.z).multiplyScalar(0.9).clampLength(0, 3.5);
          const aim = pl.pos.clone().add(lead), down = g.physics.ray(aim.clone().add(new THREE.Vector3(0, 1.5, 0)), new THREE.Vector3(0, -1, 0), 6, Q_WORLD);
          this.target.copy(down ? down.point : pl.pos);
          this.mark = slag(g).mark(this.target, 2.1);
          audio.play('slag_gurgle', { follow: this.mid });
        }
        break;
      }
      case 'tip': {
        // telegraph: tip back, glow white, gurgle
        this.faceToward(this.target, 1.4, dt);
        const k = Math.min(1, this.mt / 0.8); tilt = 0.75 * k; heat = k;
        if (Math.random() < dt * 30) g.fx.glow.spawn(rig.lip.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(rnd(-0.4, 0.4), rnd(1, 2.4), rnd(-0.4, 0.4)), new THREE.Color(1, 0.7, 0.3), rnd(0.08, 0.16), rnd(0.3, 0.6), 3, 1, -0.2);
        if (this.mt >= 0.8) {
          this.hmode = 'throw'; this.mt = 0;
          const from = rig.lip.getWorldPosition(new THREE.Vector3()), T = THREE.MathUtils.clamp(from.distanceTo(this.target) / 15, 0.9, 1.7);
          slag(g).lob(from, this.target, T, this.mark); this.mark = null;
          if (g.difficulty === 'ironclad') { const side = new THREE.Vector3(-toP.z, 0, toP.x).normalize().multiplyScalar(rnd(2.5, 4) * (Math.random() < 0.5 ? -1 : 1)); const t2 = this.target.clone().add(side); slag(g).lob(from, t2, T * 1.1, slag(g).mark(t2, 1.5), 0.7); }
          audio.play('slag_lob', { pos: from }); g.fx.flash(from, 0xffa050, 50, 8, 0.2);
          g.fx.addTrauma(Math.max(0, 0.25 - dist * 0.01));
        }
        this.move(gravity);
        break;
      }
      case 'throw': {
        // snap forward, then settle back
        tilt = this.mt < 0.12 ? 0.75 - (this.mt / 0.12) * 1.4 : -0.65 * Math.max(0, 1 - (this.mt - 0.12) / 0.6); heat = Math.max(0, 1 - this.mt * 2);
        if (this.mt > 0.75) { this.hmode = 'drive'; this.releaseToken(); this.cooldown = rnd(2.6, 3.6) * (g.difficulty === 'operator' ? 1.3 : 1); }
        this.move(gravity);
        break;
      }
      case 'ram': {
        this.faceToward(pl.pos, 1.6, dt);
        want = dist > 2.4 ? 3.6 : 0;
        if (this.cooldown <= 0 && dist < 3.2 && this.wantToken()) { this.hmode = 'shove'; this.mt = 0; this.lunged = false; audio.play('bulwark_windup', { follow: this.mid, pitch: 0.6 }); }
        break;
      }
      case 'shove': {
        // rock back on the tracks, then lurch forward a metre
        this.faceToward(pl.pos, 2, dt);
        if (this.mt < 0.5) { shove = 0.1 * THREE.MathUtils.smoothstep(this.mt, 0, 0.42); this.move(gravity); }
        else {
          shove = -0.13 * Math.exp(-6 * (this.mt - 0.5));
          if (!this.lunged) {
            this.lunged = true; this.move(this.forward().multiplyScalar(1.1).add(gravity));
            audio.play('bulwark_slam', { follow: this.mid, pitch: 0.7 }); g.fx.addTrauma(0.3);
            const rel = pl.pos.clone().sub(this.pos).setY(0);
            if (rel.length() < 3.2 && rel.normalize().dot(this.forward()) > 0.3) { pl.damage(20, this.chest); pl.impulse(rel.multiplyScalar(9).setY(4)); }
          }
          if (this.mt > 0.9) { this.hmode = 'ram'; this.releaseToken(); this.cooldown = 2; }
        }
        break;
      }
    }
    // tracks: accelerate toward the wanted speed, roll the wheels, steer clear of burning slag
    if (want !== 0) {
      this.speed += (want * (this.stagger > 0 ? 0.3 : 1) - this.speed) * Math.min(1, dt * 2.5);
      const ahead = this.pos.clone().addScaledVector(this.forward(), Math.sign(this.speed) * 2);
      if (slag(g).burning(ahead) && !this.spilled) this.speed *= 0.5;
    } else this.speed *= Math.max(0, 1 - dt * 4);
    this.stagger -= dt;
    if (Math.abs(this.speed) > 0.05 || want !== 0) this.move(this.forward().multiplyScalar(this.speed * dt).add(gravity));
    // Integrate each track at its own radius about the turn centre, including a pivot in place.
    const turn = Math.atan2(Math.sin(this.yaw - yaw), Math.cos(this.yaw - yaw));
    const distance = (x - this.pos.x) * Math.sin(this.yaw) + (z - this.pos.z) * Math.cos(this.yaw);
    for (const w of rig.wheels) w.rotation.x -= (distance + turn * w.position.x) / w.userData.radius;
    const k = T.motion.hauler, response = 1 - Math.exp(-dt * k.suspension);
    const speed = THREE.MathUtils.clamp(distance / Math.max(dt, 0.001), -4, 4);
    const pitch = shove + k.pitch * Math.tanh(speed - this.travelSpeed) + tilt * 0.042;
    const roll = -k.roll * Math.tanh(turn * speed / Math.max(dt, 0.001));
    this.travelSpeed += (speed - this.travelSpeed) * response;
    rig.chassis.rotation.x += (pitch - rig.chassis.rotation.x) * response;
    rig.chassis.rotation.z += (roll - rig.chassis.rotation.z) * response;
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    this.trackT -= Math.abs(distance) + Math.abs(turn) * 0.86; if (this.trackT <= 0) { this.trackT = 1.6; audio.play('hauler_track', { follow: this.mid, volume: 0.6 }); }
    // the crucible: tilt and heat (coils and melt run from orange to white while it loads a throw)
    if (!this.spilled) {
      rig.crucible.rotation.x += (tilt - rig.crucible.rotation.x) * Math.min(1, dt * (this.hmode === 'throw' ? 30 : 8));
      rig.coilMat.emissiveIntensity = 0.8 + heat * 6 + Math.sin(g.time.now * 7 + this.id) * 0.15;
      rig.meltMat.emissive.copy(HOT).lerp(WHITE, heat); rig.meltMat.emissiveIntensity = 3 + heat * 5;
      const gm = this.glow.material; gm.color.copy(HOT).lerp(WHITE, heat * 0.7); gm.opacity = 0.45 + heat * 0.5 + Math.sin(g.time.now * 11 + this.id) * 0.05; this.glow.scale.setScalar(1.3 + heat * 0.9);
      if (Math.random() < dt * (4 + heat * 20)) g.fx.glow.spawn(this.glow.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(rnd(-0.3, 0.3), rnd(0.8, 1.8), rnd(-0.3, 0.3)), new THREE.Color(1, 0.55, 0.2), rnd(0.05, 0.1), rnd(0.5, 1), 0, 0.4, -0.2);
    }
    // exhaust: puffs, black when it works hard
    this.smokeT -= dt;
    if (this.smokeT <= 0) { this.smokeT = 0.18; const dark = Math.abs(this.speed) > 1 || this.hmode === 'throw' ? 0.08 : 0.3; for (const s of rig.stacks) g.fx.smoke.spawn(s.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(rnd(-0.2, 0.2), rnd(1.2, 2), rnd(-0.2, 0.2)), new THREE.Color(dark, dark, dark * 1.05), rnd(0.2, 0.35), rnd(1.2, 2), -0.2, 1.6, 0.9, 0.35); }
    // the sensor head tracks you
    const local = rig.chassis.worldToLocal(pl.eye()).sub(rig.head.position);
    const aim = THREE.MathUtils.clamp(Math.atan2(-local.x, -local.z), -1.2, 1.2);
    rig.head.rotation.y += (aim - rig.head.rotation.y) * (1 - Math.exp(-dt * k.sensor));
    // burning in its own slag
    if (this.burn > 0) {
      this.burn -= dt;
      if (Math.random() < dt * 30) g.fx.glow.spawn(this.chest.add(new THREE.Vector3(rnd(-0.8, 0.8), rnd(0, 0.6), rnd(-1, 1))), new THREE.Vector3(rnd(-0.3, 0.3), rnd(1.5, 3), rnd(-0.3, 0.3)), new THREE.Color(1, 0.5, 0.15), rnd(0.1, 0.2), rnd(0.4, 0.8), 0, 1, -0.3);
    }
  }
  private strafeT(dt: number) { if (Math.random() < dt * 0.25) this.strafe = -this.strafe; }

  modifyDamage(d: DamageInfo) {
    if (!this.spilled && d.kind !== 'blast') { // blasts work on the mount through onBlast
      const c = this.rig.crucible.getWorldPosition(new THREE.Vector3());
      if (d.point.distanceTo(c) < 1.0) {
        this.mountHp -= d.amount;
        this.g.fx.sparkBurst(d.point, d.dir.clone().negate(), 12, 0xffb060, 6);
        if (this.mountHp <= 0) this.g.after(0, () => this.spill());
        return d.amount * 1.4;
      }
    }
    return d.amount;
  }
  onBlast(at: THREE.Vector3, k: number) { void at; if (!this.spilled && k > 0.45) { this.mountHp -= 50 * k; if (this.mountHp <= 0) this.g.after(0, () => this.spill()); } }

  /** the mount gives: the crucible lurches forward and dumps its melt over the hauler's own deck */
  spill() {
    if (this.spilled || this.dead) return;
    this.spilled = true; this.cancelThrow(); this.hmode = 'ram'; this.cooldown = 1.5;
    const g = this.g, rig = this.rig, c = rig.crucible.getWorldPosition(new THREE.Vector3());
    audio.play('enemy_part_break', { pos: c }); audio.play('slag_lob', { pos: c, pitch: 0.8 }); audio.play('slag_sizzle', { pos: c });
    g.hud.hitmarker('weak');
    g.fx.flash(c, 0xff8a30, 140, 12, 0.4); g.fx.sparkBurst(c, { x: 0, y: 1, z: 0 } as THREE.Vector3, 60, 0xffa040, 10);
    for (let i = 0; i < 40; i++) g.fx.glow.spawn(c, new THREE.Vector3(rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1)).multiplyScalar(rnd(1, 5)), new THREE.Color(1, 0.5, 0.15), rnd(0.12, 0.25), rnd(0.5, 1.1), 12, 1.4, -0.3);
    slag(g).pool(this.pos.clone(), 2.6, this);
    this.burn = 3;
    g.fx.breakApart(rig.crucible, c, 5);
    this.damage({ amount: 50, point: c, dir: new THREE.Vector3(0, 1, 0), kind: 'blast' });
  }
  destroy() {
    slag(this.g).unmark(this.mark); this.mark = null;
    // its melt goes where it dies
    if (!this.spilled) slag(this.g).pool(this.pos.clone(), 2.2);
    super.destroy();
  }
}

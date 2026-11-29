import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Game } from './game';
import type { Input } from './player';
import { audio } from '../audio';
import { Q_SHOT_PLAYER, Q_WORLD } from './physics';

export type WeaponId = 'wrench' | 'pulse' | 'scatter' | 'lance';
export const WEAPON_NAMES: Record<WeaponId, string> = { wrench: 'ARC-WRENCH', pulse: 'PULSE REPEATER', scatter: 'SCATTER-BLASTER', lance: 'VOLT-LANCE' };
const ORDER: WeaponId[] = ['wrench', 'pulse', 'scatter', 'lance'];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

class Spring {
  v = new THREE.Vector3(); x = new THREE.Vector3();
  constructor(public k = 160, public d = 16) {}
  step(dt: number) { this.v.addScaledVector(this.x, -this.k * dt).multiplyScalar(Math.max(0, 1 - this.d * dt)); this.x.addScaledVector(this.v, dt); }
}

interface VM { group: THREE.Group; muzzle: THREE.Object3D; heat?: THREE.Mesh; coils?: THREE.MeshStandardMaterial; pump?: THREE.Object3D }

export class Weapons {
  owned = new Set<WeaponId>();
  current: WeaponId | null = null;
  cells = 60; lanceAmmo = 0; maxCells = 200; maxLance = 20;
  heat = 0; overheated = 0; cooldown = 0; burst = 0;
  switchT = 0; vms = new Map<WeaponId, VM>();
  holder = new THREE.Group();
  pos = new Spring(180, 18); rot = new Spring(200, 18);
  swing = -1; charge = 0; held = 0;
  flash: THREE.Mesh; flashT = 0;
  // casings: instanced, simple ballistic sim with a pre-traced floor height
  casings: THREE.InstancedMesh; casingData: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; floor: number; rest: boolean }[] = []; casingIdx = 0;

  constructor(private g: Game, mats: Record<string, THREE.Material>) {
    g.vmCam.add(this.holder);
    this.holder.position.set(0.15, -0.135, -0.33);
    const steel = mats.steel, dark = mats.robotDark, rubber = mats.rubber, hull = mats.hullDark;
    const cyan = new THREE.MeshStandardMaterial({ color: 0x021014, emissive: 0x5fe3f0, emissiveIntensity: 1.4, toneMapped: false });
    const rb = (w: number, h: number, d: number, r = 0.008) => new RoundedBoxGeometry(w, h, d, 2, r);
    const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
    };
    const cyl = (r: number, h: number, s = 16) => new THREE.CylinderGeometry(r, r, h, s);
    // ---- Arc-Wrench
    {
      const gr = new THREE.Group(); const muzzle = new THREE.Object3D();
      add(gr, cyl(0.022, 0.16), rubber, 0, -0.04, 0.05, 0.3, 0, 0);
      add(gr, rb(0.03, 0.04, 0.32, 0.01), steel, 0, 0.02, -0.12, 0.3, 0, 0);
      const head = new THREE.Group(); head.position.set(0, 0.08, -0.28); head.rotation.x = 0.3; gr.add(head);
      add(head, rb(0.09, 0.05, 0.08, 0.01), steel, 0, 0, 0);
      add(head, rb(0.025, 0.05, 0.07, 0.006), dark, -0.045, 0, -0.06);
      add(head, rb(0.025, 0.05, 0.07, 0.006), dark, 0.045, 0, -0.06);
      add(head, cyl(0.008, 0.06, 8), cyan, -0.045, 0.03, -0.09); add(head, cyl(0.008, 0.06, 8), cyan, 0.045, 0.03, -0.09);
      muzzle.position.set(0, 0.08, -0.38); gr.add(muzzle);
      gr.position.set(0.03, -0.02, 0.06); gr.rotation.set(0, 0, -0.25);
      this.vms.set('wrench', { group: gr, muzzle, coils: cyan });
    }
    // ---- Pulse Repeater
    {
      const gr = new THREE.Group(); const muzzle = new THREE.Object3D();
      const coil = cyan.clone();
      add(gr, rb(0.07, 0.08, 0.3, 0.012), dark, 0, 0, -0.08);
      add(gr, rb(0.05, 0.03, 0.22, 0.008), hull, 0, 0.05, -0.1);
      add(gr, rb(0.04, 0.11, 0.05, 0.01), rubber, 0, -0.08, 0.02, -0.25);
      add(gr, cyl(0.02, 0.22, 14), steel, 0, 0.005, -0.32, Math.PI / 2);
      for (let i = 0; i < 4; i++) add(gr, new THREE.TorusGeometry(0.026, 0.006, 6, 16), coil, 0, 0.005, -0.26 - i * 0.04);
      for (let i = 0; i < 5; i++) add(gr, rb(0.085, 0.012, 0.012, 0.003), steel, 0, 0.02 - i * 0.012, 0.04 - 0 * i);
      const heat = add(gr, new THREE.BoxGeometry(0.006, 0.018, 0.12), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x5cf0a0, emissiveIntensity: 0.9, toneMapped: false }), -0.037, 0.02, -0.08);
      muzzle.position.set(0, 0.005, -0.44); gr.add(muzzle);
      this.vms.set('pulse', { group: gr, muzzle, heat, coils: coil });
    }
    // ---- Scatter-Blaster
    {
      const gr = new THREE.Group(); const muzzle = new THREE.Object3D();
      add(gr, rb(0.11, 0.1, 0.34, 0.015), dark, 0, 0, -0.08);
      add(gr, cyl(0.026, 0.34, 16), steel, -0.028, 0.02, -0.3, Math.PI / 2); add(gr, cyl(0.026, 0.34, 16), steel, 0.028, 0.02, -0.3, Math.PI / 2);
      add(gr, rb(0.12, 0.02, 0.05, 0.005), mats.hazard, 0, 0.055, -0.4);
      const pump = new THREE.Group(); gr.add(pump);
      add(pump, rb(0.09, 0.05, 0.12, 0.01), rubber, 0, -0.045, -0.3);
      add(gr, rb(0.05, 0.12, 0.06, 0.01), rubber, 0, -0.1, 0.03, -0.3);
      add(gr, new THREE.BoxGeometry(0.1, 0.012, 0.08), cyan, 0, 0.052, -0.05);
      muzzle.position.set(0, 0.02, -0.5); gr.add(muzzle);
      this.vms.set('scatter', { group: gr, muzzle, pump, coils: cyan });
    }
    // ---- Volt-Lance
    {
      const gr = new THREE.Group(); const muzzle = new THREE.Object3D(); const coil = cyan.clone(); coil.emissive.set(0x9fe8ff);
      add(gr, rb(0.08, 0.09, 0.26, 0.012), hull, 0, 0, 0);
      add(gr, rb(0.018, 0.035, 0.5, 0.006), steel, -0.03, 0.01, -0.3); add(gr, rb(0.018, 0.035, 0.5, 0.006), steel, 0.03, 0.01, -0.3);
      add(gr, new THREE.BoxGeometry(0.03, 0.012, 0.46), coil, 0, 0.01, -0.3);
      add(gr, rb(0.045, 0.12, 0.05, 0.01), rubber, 0, -0.09, 0.06, -0.25);
      muzzle.position.set(0, 0.01, -0.56); gr.add(muzzle);
      this.vms.set('lance', { group: gr, muzzle, coils: coil });
    }
    for (const vm of this.vms.values()) { vm.group.visible = false; this.holder.add(vm.group); vm.group.traverse((o) => { o.frustumCulled = false; }); }
    // muzzle flash sprite
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
    const gd = x.createRadialGradient(32, 32, 0, 32, 32, 32); gd.addColorStop(0, '#fff'); gd.addColorStop(0.25, 'rgba(160,240,255,0.9)'); gd.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gd; x.fillRect(0, 0, 64, 64);
    this.flash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.flash.visible = false; this.holder.add(this.flash);
    // casings
    this.casings = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.045, 8), new THREE.MeshStandardMaterial({ color: 0x223, emissive: 0x5fe3f0, emissiveIntensity: 1.2, metalness: 0.8, roughness: 0.3 }), 120);
    this.casings.count = 0; this.casings.frustumCulled = false;
    g.scene.add(this.casings);
  }

  give(id: WeaponId) {
    const fresh = !this.owned.has(id);
    this.owned.add(id);
    if (id === 'lance') this.lanceAmmo = Math.min(this.maxLance, this.lanceAmmo + 6);
    if (fresh || !this.current) this.select(id);
    return fresh;
  }
  select(id: WeaponId) {
    if (!this.owned.has(id) || this.current === id) return;
    if (this.current) this.vms.get(this.current)!.group.visible = false;
    this.current = id; this.vms.get(id)!.group.visible = true;
    this.switchT = 0.18; this.swing = -1; this.charge = 0; this.held = 0;
    audio.play('weapon_switch', { volume: 0.6 });
    this.g.hud.weapon(WEAPON_NAMES[id]);
  }
  ammoText() {
    if (!this.current) return '—';
    if (this.current === 'wrench') return '∞';
    if (this.current === 'lance') return String(this.lanceAmmo);
    return String(this.cells);
  }

  update(dt: number, input: Input) {
    const g = this.g;
    for (let i = 0; i < 4; i++) if (input.hit('Digit' + (i + 1))) this.select(ORDER[i]);
    if (input.wheel !== 0 && this.current) {
      const owned = ORDER.filter((w) => this.owned.has(w));
      const idx = owned.indexOf(this.current);
      this.select(owned[(idx + (input.wheel > 0 ? 1 : -1) + owned.length) % owned.length]);
    }
    this.cooldown -= dt; this.switchT = Math.max(0, this.switchT - dt);
    this.overheated = Math.max(0, this.overheated - dt);
    this.heat = Math.max(0, this.heat - dt * (this.overheated > 0 ? 0.9 : 0.55));
    if (!input.fire) this.burst = Math.max(0, this.burst - dt * 12);
    const oc = g.overclock > 0;
    const id = this.current;
    if (!id && input.firePressed && g.inputEnabled && this.cooldown <= 0) this.punch();
    if (id && this.switchT <= 0 && !g.player.dead && g.inputEnabled) {
      if (id === 'wrench') this.updateWrench(dt, input);
      else if (input.fire && this.cooldown <= 0) {
        if (id === 'pulse' && this.overheated <= 0 && this.cells > 0) {
          this.cells--; this.cooldown = 1 / (oc ? 12 : 9); this.burst++;
          if (!oc) { this.heat += 0.1; if (this.heat >= 1) { this.overheated = 1.2; audio.play('overheat'); g.hud.toast('OVERHEAT', 0.8); } }
          const spread = Math.max(0, this.burst - 6) * 0.004;
          this.fireBolt(12, 140, spread, 'bolt', oc ? 0xffffff : 0x5fe3f0);
          audio.play('pulse_fire', { volume: 0.7 });
          this.kick(0.018, 0.035); g.fx.addTrauma(0.03);
          this.ejectCasing();
        } else if (id === 'scatter' && this.cells >= 4) {
          this.cells -= 4; this.cooldown = 1 / (oc ? 1.9 : 1.4);
          for (let i = 0; i < 9; i++) this.fireBolt(10, 120, 0, 'pellet', oc ? 0xffffff : 0x8fefff, (i / 8 - 0.5) * 0.3 + rnd(-0.02, 0.02), rnd(-0.04, 0.04));
          this.muzzleFlash(0x8fefff, 2.2);
          audio.play('scatter_fire');
          this.kick(0.09, 0.16); g.fx.addTrauma(0.2); g.fx.fovPunch = 3;
          const vm = this.vms.get('scatter')!; vm.pump!.position.z = 0.06;
          this.g.alertNear(g.player.pos, 30);
        } else if (id === 'lance' && this.lanceAmmo > 0) {
          this.lanceAmmo--; this.cooldown = 1;
          const from = g.player.eye(); const dir = g.player.forward();
          g.projectiles.lance(this.muzzleWorld(), dir, 90, 4);
          void from;
          audio.play('lance_fire');
          this.kick(0.07, 0.12); g.fx.addTrauma(0.25); g.fx.fovPunch = -5;
          this.muzzleFlash(0x9fe8ff, 1.6);
        } else if (input.firePressed) audio.play('ui_click', { volume: 0.5 });
      }
    }
    // pulse heat display / coil glow
    const pv = this.vms.get('pulse')!;
    (pv.heat!.material as THREE.MeshStandardMaterial).emissive.setHSL(0.38 - this.heat * 0.38, 1, 0.5);
    pv.heat!.scale.z = Math.max(0.05, 1 - this.heat);
    pv.coils!.emissiveIntensity = 0.9 + this.heat * 6 + (this.overheated > 0 ? Math.sin(g.time.real * 40) * 3 : 0);
    const sv = this.vms.get('scatter')!; sv.pump!.position.z *= Math.max(0, 1 - dt * 8);

    // view model motion: sway (mouse), bob (walk), recoil (springs), switch
    const p = g.player;
    this.rot.x.x += input.mouseDY * 0.00025; this.rot.x.y += input.mouseDX * 0.00025;
    this.pos.step(dt); this.rot.step(dt);
    const sp = Math.min(1, Math.hypot(p.vel.x, p.vel.z) / 11) * (p.grounded ? 1 : 0.2);
    const bx = Math.sin(p.bobPhase * 0.7) * 0.012 * sp, by = -Math.abs(Math.cos(p.bobPhase * 0.7)) * 0.01 * sp;
    const sw = this.switchT / 0.18;
    this.holder.position.set(0.15 + bx + this.pos.x.x, -0.135 + by + this.pos.x.y - sw * 0.25 + p.landDip * 0.25, -0.33 + this.pos.x.z);
    this.holder.rotation.set(this.rot.x.x, this.rot.x.y + 0.06, this.rot.x.z + bx * 2);
    // wrench swing animation
    const wv = this.vms.get('wrench')!;
    if (this.swing >= 0) {
      this.swing += dt / (this.charge >= 1 ? 0.32 : 0.26);
      const s = Math.min(1, this.swing), e = Math.sin(s * Math.PI);
      wv.group.rotation.set(-e * 1.3, e * 0.5, -0.25 - e * 0.9); wv.group.position.set(0.03 - e * 0.12, -0.02 + e * 0.05, 0.06 - e * 0.1);
      if (s >= 1) { this.swing = -1; this.charge = 0; }
    } else {
      const c = this.charge;
      wv.group.rotation.set(c * 0.6, -c * 0.3, -0.25 + c * 0.3); wv.group.position.set(0.03 + c * 0.03, -0.02 - c * 0.03, 0.06 + c * 0.08);
    }
    wv.coils!.emissiveIntensity = 1.2 + this.charge * 10 + (this.charge >= 1 ? Math.sin(g.time.real * 60) * 4 : 0);
    if (this.charge > 0.2 && Math.random() < dt * 30) g.fx.sparks.spawn(this.muzzleWorld(), new THREE.Vector3(rnd(-1, 1), rnd(0, 2), rnd(-1, 1)), new THREE.Color(0x9fe8ff), 0.2, -99);
    // muzzle flash fade
    this.flashT -= dt; this.flash.visible = this.flashT > 0;
    this.g.vmLight.intensity *= Math.max(0, 1 - dt * 25);
    this.updateCasings(dt);
  }

  private updateWrench(dt: number, input: Input) {
    if (input.firePressed && this.swing < 0) { this.held = 0; }
    if (input.fire && this.swing < 0) {
      this.held += dt;
      if (this.held > 0.25) {
        const was = this.charge;
        this.charge = Math.min(1, (this.held - 0.25) / 1.0);
        if (was < 0.05 && this.charge >= 0.05) audio.play('wrench_charge');
        if (was < 1 && this.charge >= 1) { this.g.hud.toast('CHARGED', 0.5); audio.play('ui_confirm', { volume: 0.4 }); }
      }
    }
    if (!input.fire && this.held > 0 && this.swing < 0 && this.cooldown <= 0) {
      const charged = this.charge >= 1;
      this.held = 0;
      if (this.charge > 0 && !charged) { this.charge = 0; return; }
      this.swing = 0; this.cooldown = charged ? 0.6 : 1 / 2.2;
      audio.play(charged ? 'wrench_release' : 'wrench_swing');
      setTimeout(() => this.meleeHit(charged), 70);
    }
  }

  private punch() {
    const g = this.g, eye = g.player.eye(), f = g.player.forward();
    this.cooldown = 0.35;
    g.fx.addTrauma(0.18); this.kick(0.03, 0.05);
    const h = g.physics.ray(eye, f, 1.7, Q_SHOT_PLAYER);
    if (!h) { audio.play('wrench_swing', { volume: 0.4, pitch: 1.3 }); return; }
    const owner = g.physics.owners.get(h.collider.handle) as { onHit?: (d: unknown, n: THREE.Vector3) => void } | undefined;
    if (g.isEnemy(owner)) owner.damage({ amount: 12, point: h.point, dir: f, kind: 'melee' });
    else owner?.onHit?.({ amount: 12, point: h.point, dir: f, kind: 'melee' }, h.normal);
    audio.play('wrench_hit', { pos: h.point, pitch: 0.8 });
  }
  private meleeHit(charged: boolean) {
    const g = this.g, eye = g.player.eye(), f = g.player.forward();
    let hitAny = false;
    for (const e of g.enemies) {
      if (e.dead) continue;
      const c = e.chest; const to = c.clone().sub(eye); const d = to.length() - e.radius;
      if (d > 2.4 || to.normalize().dot(f) < 0.55 || !g.physics.los(eye, c)) continue;
      const point = eye.clone().addScaledVector(to, Math.max(0.5, d));
      e.damage({ amount: charged ? 80 : 40, point, dir: f.clone(), kind: charged ? 'charged' : 'melee' });
      if (charged && !e.dead) e.freeze();
      g.fx.sparkBurst(point, f.clone().negate(), charged ? 50 : 18, charged ? 0x9fe8ff : 0xffc080, charged ? 12 : 7);
      g.fx.flash(point, charged ? 0x9fe8ff : 0xffc080, charged ? 60 : 20, 6, 0.12);
      hitAny = true;
    }
    if (!hitAny) {
      const h = g.physics.ray(eye, f, 2.3, Q_SHOT_PLAYER);
      if (h) {
        const owner = g.physics.owners.get(h.collider.handle) as { onHit?: (d: unknown, n: THREE.Vector3) => void } | undefined;
        if (owner?.onHit) owner.onHit({ amount: charged ? 80 : 40, point: h.point, dir: f, kind: charged ? 'charged' : 'melee' }, h.normal);
        g.fx.impact(h.point, h.normal, 0xffc080, false);
        audio.play('wrench_hit', { pos: h.point });
        hitAny = true;
      }
    } else audio.play('wrench_hit');
    if (hitAny) { g.fx.addTrauma(charged ? 0.35 : 0.15); this.kick(0.04, 0.08); g.hitstop(charged ? 0.06 : 0.03); }
  }

  muzzleWorld() {
    const vm = this.vms.get(this.current!)!;
    this.g.vmCam.updateMatrixWorld(true);
    // viewmodel space (camera at origin) -> world space of the real camera
    const p = vm.muzzle.getWorldPosition(new THREE.Vector3());
    return p.applyMatrix4(this.g.camera.matrixWorld);
  }

  private fireBolt(dmg: number, speed: number, spread: number, kind: 'bolt' | 'pellet', color: number, yawOff = 0, pitchOff = 0) {
    const g = this.g;
    const eye = g.player.eye();
    // aim from the eye so shots go where the crosshair is, spawn visually at muzzle
    const cam = g.camera;
    const dir = new THREE.Vector3(yawOff + rnd(-spread, spread), pitchOff + rnd(-spread, spread), -1).normalize().applyQuaternion(cam.quaternion);
    const aimHit = g.physics.ray(eye, dir, 200, Q_SHOT_PLAYER, g.player.collider);
    const target = aimHit ? aimHit.point : eye.clone().addScaledVector(dir, 200);
    let from = this.muzzleWorld();
    // if the muzzle is inside a wall, fire from the eye
    if (!g.physics.los(eye, from)) from = eye.clone().addScaledVector(dir, 0.2);
    const v = target.sub(from).normalize().multiplyScalar(speed);
    g.projectiles.playerShot(from, v, dmg * (g.overclock > 0 ? 1.15 : 1), kind, color);
    if (kind === 'bolt') this.muzzleFlash(color, 1);
    void Q_WORLD;
  }
  private muzzleFlash(color: number, scale: number) {
    const vm = this.vms.get(this.current!)!;
    this.flash.position.copy(vm.muzzle.position).applyMatrix4(vm.group.matrix);
    this.flash.rotation.z = Math.random() * 6.28; this.flash.scale.setScalar(scale * rnd(0.8, 1.3));
    (this.flash.material as THREE.MeshBasicMaterial).color.set(color);
    this.flashT = 0.035;
    this.g.fx.flash(this.muzzleWorld(), color, 12 * scale, 7, 0.06);
    this.g.vmLight.color.set(color); this.g.vmLight.intensity = 4 * scale;
  }
  private kick(back: number, up: number) {
    this.pos.v.z += back * 60; this.pos.v.y += up * 8;
    this.rot.v.x += up * 22; this.rot.v.z += rnd(-1, 1) * up * 6;
  }
  private ejectCasing() {
    const g = this.g;
    const p = this.muzzleWorld().addScaledVector(g.player.forward(), -0.3);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(g.camera.quaternion);
    const v = right.multiplyScalar(rnd(2, 3.5)).add(new THREE.Vector3(0, rnd(2, 3.5), 0)).add(g.player.vel.clone().multiplyScalar(0.8));
    const h = g.physics.ray(p, new THREE.Vector3(0, -1, 0), 10, Q_WORLD);
    const data = { p, v, r: new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6)), w: new THREE.Vector3(rnd(-20, 20), rnd(-20, 20), rnd(-20, 20)), floor: h ? h.point.y + 0.012 : p.y - 10, rest: false };
    this.casingData[this.casingIdx] = data;
    this.casingIdx = (this.casingIdx + 1) % 120;
    this.casings.count = Math.max(this.casings.count, this.casingData.length);
  }
  private updateCasings(dt: number) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    this.casingData.forEach((c, i) => {
      if (!c.rest) {
        c.v.y -= 20 * dt; c.p.addScaledVector(c.v, dt);
        c.r.x += c.w.x * dt; c.r.y += c.w.y * dt; c.r.z += c.w.z * dt;
        if (c.p.y < c.floor) {
          c.p.y = c.floor; c.v.y *= -0.35; c.v.x *= 0.5; c.v.z *= 0.5; c.w.multiplyScalar(0.5);
          if (Math.abs(c.v.y) < 0.6) { c.rest = true; c.r.x = Math.PI / 2; }
          else if (Math.random() < 0.5) audio.play('pickup_ammo', { pos: c.p, volume: 0.05, pitch: 2.2 });
        }
      }
      m.compose(c.p, q.setFromEuler(c.r), new THREE.Vector3(1, 1, 1));
      this.casings.setMatrixAt(i, m);
    });
    this.casings.instanceMatrix.needsUpdate = true;
  }
}

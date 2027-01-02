import * as THREE from 'three';
import { buildViewmodels, type VMParts } from '../render/viewmodels';
import { ClimbHands } from '../render/climb-hands';
import { suitMaterials } from '../render/pressure-suit';
import { flaskMaterials, GUN, SEAT, type QuenchParts } from '../render/quench-gun';
import { QuenchHands } from '../render/quench-hands';
import { reloadPose, type ReloadPose } from '../render/quench-pose';
import type { Game } from './game';
import type { Shot } from './enemies';
import { canisterOf } from './coolant';
import type { Input } from './player';
import { audio } from '../audio';
import { Q_SHOT_PLAYER, Q_WORLD } from './physics';
import { NovaShells, NOVA } from './nova';
import { Quench } from './quench';
import { QuenchReload, type Beat } from './quench-reload';
import { SpentCanisters } from './spent-canisters';
import { slag } from './hauler';
import { WrenchCharge } from './wrench-charge';
import { T } from '../tuning';
import { scatterPattern } from './scatter-pattern';

export type WeaponId = 'wrench' | 'pulse' | 'scatter' | 'lance' | 'quench' | 'nova';
export const WEAPON_NAMES: Record<WeaponId, string> = { wrench: 'ARC-WRENCH', pulse: 'PULSE REPEATER', scatter: 'SCATTER-BLASTER', lance: 'VOLT-LANCE', quench: 'QUENCH GUN', nova: 'NOVA MORTAR' };
const ORDER: WeaponId[] = ['wrench', 'pulse', 'scatter', 'lance', 'quench', 'nova'];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

class Spring {
  v = new THREE.Vector3(); x = new THREE.Vector3();
  constructor(public k = 160, public d = 16) {}
  step(dt: number) { this.v.addScaledVector(this.x, -this.k * dt).multiplyScalar(Math.max(0, 1 - this.d * dt)); this.x.addScaledVector(this.v, dt); }
}

interface VM extends VMParts { glow?: THREE.MeshBasicMaterial; vents?: THREE.Object3D[] }

export class Weapons {
  owned = new Set<WeaponId>();
  current: WeaponId | null = null;
  cells = 60; lanceAmmo = 0; maxCells = 200; maxLance = 20; novaAmmo = 0; maxNova = 12;
  /** the quench gun's canisters, and what they do once they have left it */
  coolant = 0; maxCoolant = 10;
  readonly quench: Quench;
  /** one canister at a time: its clock, the hands that work it, and the empties on the floor */
  readonly reload = new QuenchReload();
  readonly loader: QuenchHands;
  readonly spent: SpentCanisters;
  /** s since the reload ended; how far the gun has sagged for want of a canister; how far the hands have left it; s a hasty trigger still counts */
  private sinceReady = Infinity; private slack = 0; private handsGone = 1; private hasty = 0;
  private reloadPose: ReloadPose = reloadPose(Infinity);
  /** the reload's sounds still playing: they stop with the gun */
  private hushReload: (() => void)[] = [];
  /** Nova Mortar shells in flight, and the launcher's moving parts (drum index, barrel recoil) */
  shells: NovaShells; private drumA = 0; private drumTo = 0; private barrelKick = 0;
  attacks = 0; // actual shots and swings, including misses
  heat = 0; overheated = 0; cooldown = 0; burst = 0;
  switchT = 0; vms = new Map<WeaponId, VM>();
  holder = new THREE.Group();
  private hands: ClimbHands;
  private handsLow = 0;
  pos = new Spring(180, 18); rot = new Spring(200, 18);
  swing = -1;
  /** the Arc-Wrench's held swing; let go at full and `struck` carries the freeze into the swing */
  readonly wind = new WrenchCharge();
  private swingPull = 0;
  private struck = false;
  /** cuts the charging sound, whose tail must never outlive the charge */
  private hushCharge: (() => void) | undefined;
  flash: THREE.Mesh; flashT = 0;
  // casings: instanced, simple ballistic sim with a pre-traced floor height
  casings: THREE.InstancedMesh; casingData: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; floor: number; rest: boolean }[] = []; casingIdx = 0;

  constructor(private g: Game, mats: Record<string, THREE.Material>) {
    g.vmCam.add(this.holder);
    const suit = suitMaterials(), flasks = flaskMaterials();
    this.hands = new ClimbHands(g.vmCam, suit);
    this.loader = new QuenchHands(g.vmCam, suit, flasks);
    this.holder.position.set(0.15, -0.135, -0.33);
    const steel = mats.steel, dark = mats.robotDark, rubber = mats.rubber, hull = mats.hullDark;
    const cyan = new THREE.MeshStandardMaterial({ color: 0x021014, emissive: 0x5fe3f0, emissiveIntensity: 1.4, toneMapped: false });
    const built = buildViewmodels({ steel, dark, rubber, hull, hazard: mats.hazard, cyan }, flasks);
    this.work = built.quench.work; this.barrel = built.quench.barrel;
    for (const id of ORDER) this.vms.set(id, built[id]);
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
    this.shells = new NovaShells(g);
    this.quench = new Quench(g);
    this.spent = new SpentCanisters(g, flasks);
  }
  private work: (parts: QuenchParts, count: number) => void;
  private barrel: THREE.Object3D;

  give(id: WeaponId) {
    const fresh = !this.owned.has(id);
    this.owned.add(id);
    if (id === 'lance') this.lanceAmmo = Math.min(this.maxLance, this.lanceAmmo + 6);
    if (id === 'nova') this.novaAmmo = Math.min(this.maxNova, this.novaAmmo + 6);
    if (id === 'quench') this.coolant = this.maxCoolant;
    if (fresh || !this.current) this.select(id);
    return fresh;
  }
  select(id: WeaponId) {
    if (!this.owned.has(id) || this.current === id) return;
    this.g.focus?.drop();
    if (this.current) this.vms.get(this.current)!.group.visible = false;
    this.current = id; this.vms.get(id)!.group.visible = true;
    this.switchT = 0.18; this.swing = -1; this.letDown(); this.quietReload();
    audio.play('weapon_switch', { volume: 0.6 });
    this.g.hud.weapon(WEAPON_NAMES[id]);
  }
  ammoText() {
    if (!this.current) return '—';
    if (this.current === 'wrench') return '∞';
    if (this.current === 'lance') return String(this.lanceAmmo);
    if (this.current === 'nova') return String(this.novaAmmo);
    if (this.current === 'quench') return String(this.coolant);
    return String(this.cells);
  }

  renderHands(dt: number) {
    this.hands.update(this.g.player, this.g.camera, this.g.handGear.workingGrip(), dt);
    this.spent.draw();
    this.loader.update(dt, this.vms.get('quench')!.group, this.barrel, this.reloadPose, this.handsGone, this.g.viewLight.level);
  }

  update(dt: number, input: Input) {
    const g = this.g;
    // fire, swing and switch need the 'act' ability (a guided moment, the thaw... hold it back); a half-charged
    // wrench is let down quietly rather than swung on its own
    const working = g.handGear.engaged;
    const busy = g.player.handsBusy || working;
    const act = g.restraint.allows('act') && !busy && !g.player.dead;
    const ready = act && this.handsLow < 0.45;
    if (ready && (input.fire || input.firePressed)) this.hands.finishReturn();
    if (!act) this.letDown();
    if (act) for (let i = 0; i < ORDER.length; i++) if (input.hit('Digit' + (i + 1))) this.select(ORDER[i]);
    if (act && input.wheel !== 0 && this.current) {
      const owned = ORDER.filter((w) => this.owned.has(w));
      const idx = owned.indexOf(this.current);
      this.select(owned[(idx + (input.wheel > 0 ? 1 : -1) + owned.length) % owned.length]);
    }
    this.cooldown -= dt; this.hasty -= dt; this.switchT = Math.max(0, this.switchT - dt);
    this.overheated = Math.max(0, this.overheated - dt);
    this.heat = Math.max(0, this.heat - dt * (this.overheated > 0 ? 0.9 : 0.55));
    if (!input.fire) this.burst = Math.max(0, this.burst - dt * 12);
    const previousCooldown = this.cooldown;
    const oc = g.overclock > 0;
    const id = this.current;
    if (!id && input.firePressed && ready && this.cooldown <= 0) this.punch();
    if (id && this.switchT <= 0 && ready) {
      if (id === 'wrench') this.updateWrench(dt, input);
      else if (input.fire && this.cooldown <= 0) {
        if (id === 'pulse' && this.overheated <= 0 && this.cells > 0) {
          this.cells--; this.cooldown = 1 / (oc ? 12 : 9); this.burst++; g.stationHeat.add(T.heat.fire.pulse, 'pulse');
          if (!oc) { this.heat += 0.1; if (this.heat >= 1) { this.overheated = 1.2; if (!g.flags.has('overheated')) { g.flags.add('overheated'); g.say('spark', "It's venting — switch weapons while it cools.", { priority: 'urgent', maxWait: 1, valid: () => this.overheated > 0.3 && this.current === 'pulse' }); } audio.play('overheat'); audio.play('canister_burst', { volume: 0.35, pitch: 1.6 }); g.stationHeat.add(T.heat.vent, 'vent'); g.hud.toast('OVERHEAT — VENTING', 1.1); g.fx.addTrauma(0.12); } }
          const spread = Math.max(0, this.burst - 6) * 0.004;
          this.fireBolt(12, 140, spread, 'bolt', oc ? 0xffffff : 0x5fe3f0);
          audio.play('pulse_fire', { volume: 0.7 });
          this.kick(0.018, 0.035); g.fx.addTrauma(0.03);
          this.ejectCasing();
        } else if (id === 'scatter' && this.cells >= 4) {
          this.cells -= 4; this.cooldown = 1 / (oc ? 1.9 : 1.4); g.stationHeat.add(T.heat.fire.scatter, 'scatter');
          const shot: Shot = { coolant: [] };
          for (const [x, y] of scatterPattern()) this.fireBolt(T.scatter.damage, 120, 0, 'pellet', oc ? 0xffffff : 0x8fefff, x, y, shot);
          this.muzzleFlash(0x8fefff, 2.2);
          audio.play('scatter_fire');
          this.kick(0.09, 0.16); g.fx.addTrauma(0.2); g.fx.fovPunch = 3;
          const vm = this.vms.get('scatter')!; vm.pump!.position.z = 0.06;
          this.g.alertNear(g.player.pos, 30);
        } else if (id === 'lance' && this.lanceAmmo > 0) {
          this.lanceAmmo--; this.cooldown = 1; g.stationHeat.add(T.heat.fire.lance, 'lance');
          const from = g.player.eye(); const dir = g.player.forward();
          g.projectiles.lance(this.muzzleWorld(), dir, 90, 4);
          void from;
          audio.play('lance_fire');
          this.kick(0.07, 0.12); g.fx.addTrauma(0.25); g.fx.fovPunch = -5;
          this.muzzleFlash(0x9fe8ff, 1.6);
        } else if (id === 'nova' && this.novaAmmo > 0) {
          this.novaAmmo--; this.cooldown = 0.95; g.stationHeat.add(T.heat.fire.nova, 'nova');
          this.fireNova();
        } else if (id === 'quench' && this.coolant > 0) {
          if (this.reload.ready) this.fireQuench();
          else if (input.firePressed) this.hasty = T.quench.reload.early;
        } else if (input.firePressed) this.dryFire(id);
      } else if (id === 'quench' && this.hasty > 0 && this.reload.ready && this.coolant > 0) this.fireQuench();
    }
    if (this.cooldown > previousCooldown) this.attacks++;
    this.updateHeat(dt);
    const sv = this.vms.get('scatter')!; sv.pump!.position.z *= Math.max(0, 1 - dt * 8);

    // view model motion: sway (mouse), bob (walk), recoil (springs), switch
    const p = g.player;
    this.rot.x.x += input.lookDY * 0.00025; this.rot.x.y += input.lookDX * 0.00025;
    this.pos.step(dt); this.rot.step(dt);
    const sp = Math.min(1, Math.hypot(p.vel.x, p.vel.z) / 11) * (p.grounded ? 1 : 0.2) * (g.settings.bob ?? 1);
    const bx = Math.sin(p.bobPhase * 0.7) * 0.012 * sp, by = -Math.abs(Math.cos(p.bobPhase * 0.7)) * 0.01 * sp;
    const sw = this.switchT / 0.18;
    this.holder.position.set(0.15 + bx + this.pos.x.x, -0.135 + by + this.pos.x.y - sw * 0.25 + p.landDip * 0.45 - p.airLag * 0.6, -0.33 + this.pos.x.z);
    // a guided moment: the weapon drops and turns aside, out of the shot, and comes back up as control returns
    this.handsLow = THREE.MathUtils.lerp(this.handsLow, busy ? 1 : 0, 1 - Math.exp(-dt * 25));
    const low = Math.max(g.guide.frame.lower, g.focus?.amount ?? 0, this.handsLow, busy ? 0 : this.hands.weaponLower);
    this.holder.position.x += low * 0.06; this.holder.position.y -= low * 0.3; this.holder.position.z += low * 0.06;
    // venting pose (overheat) and the 'check the cell' twitch (dry fire) blend on top of everything else
    const vent = this.ventPose, chk = Math.sin(Math.min(1, this.checkT / 0.45) * Math.PI) * (this.checkT > 0 ? 1 : 0);
    const tremor = this.current === 'pulse' && this.heat > 0.7 && this.overheated <= 0 ? (this.heat - 0.7) * 0.012 : 0;
    this.holder.position.x += vent * 0.03 + rnd(-tremor, tremor); this.holder.position.y += -vent * 0.04 - chk * 0.02 + rnd(-tremor, tremor);
    this.holder.rotation.set(this.rot.x.x + vent * 0.25 + chk * 0.2 - low * 0.55, this.rot.x.y + 0.06 + vent * 0.35 + low * 0.3, this.rot.x.z + bx * 2 - vent * 0.7 - chk * 0.5 + low * 0.35);
    // wrench swing animation
    const wv = this.vms.get('wrench')!;
    if (this.swing >= 0) {
      this.swing += dt / (this.struck ? 0.32 : 0.26);
      const s = Math.min(1, this.swing);
      Weapons.swingPose(s, this.swingPull, wv.group);
      this.updateTrail(s, wv);
      if (s >= 1) this.swing = -1;
    } else {
      Weapons.swingPose(0, this.wind.pull, wv.group);
      this.updateTrail(-1, wv);
    }
    this.updateArc(dt, wv);
    // muzzle flash fade
    this.flashT -= dt; this.flash.visible = this.flashT > 0;
    this.g.vmLight.intensity *= Math.max(0, 1 - dt * 25);
    this.updateCasings(dt);
    this.updateNova(dt);
    this.quench.update(dt);
    this.spent.update(dt);
    this.updateReload(dt, low);
  }

  /** The gun is shut and loaded again: a restart, a new level. The empties go too. */
  resetReload() { this.reload.reset(); this.hasty = 0; this.slack = 0; this.quietReload(); this.spent.clear(); }
  private quietReload() { for (const hush of this.hushReload) hush(); this.hushReload.length = 0; }
  /** `low`: how far the gun is out of sight because the hands are busy, or a guided moment has the camera */
  private updateReload(dt: number, low: number) {
    const g = this.g, out = this.current === 'quench';
    // Hands on a ladder or a lever can't load a gun: it waits for them. Put away, or behind a guided moment, it takes as long as ever.
    const elsewhere = g.player.handsBusy || g.handGear.engaged || this.hands.weaponLower > 0.4, hidden = low > 0.4 || g.player.dead;
    const beats = this.reload.step(dt, this.owned.has('quench') ? this.coolant : 0, out && elsewhere);
    this.sinceReady = this.reload.ready ? this.sinceReady + dt : 0;
    this.slack += ((this.reload.empty ? 1 : 0) - this.slack) * Math.min(1, dt * (this.reload.empty ? 5 : 11));
    const pose = this.reloadPose = reloadPose(this.reload.t, this.sinceReady, this.slack), h = pose.held;
    const gun = this.vms.get('quench')!.group;
    gun.position.set(GUN.rest.x + h.x, GUN.rest.y + h.y, GUN.rest.z + h.z);
    gun.rotation.set(h.pitch, h.yaw, h.roll);
    this.work(pose.parts, this.coolant);
    // The hands sink out of the picture when the gun goes, and come up with it.
    const away = !out || hidden ? 1 : 0;
    this.handsGone = THREE.MathUtils.clamp(this.handsGone + (away ? dt : -dt) / (away ? 0.13 : 0.16), 0, 1);
    if (hidden || !out) this.quietReload(); else for (const b of beats) this.beat(b);
  }
  private beat(b: Beat) {
    const g = this.g, say = (name: Parameters<typeof audio.play>[0]) => { const hush = audio.play(name, { interruptible: true }); if (hush) this.hushReload.push(hush); };
    switch (b) {
      case 'drop': this.hushReload.length = 0; say('quench_open'); this.loader.burst(this.barrel, g.viewLight.level); break;
      case 'eject': say('quench_eject'); this.throwSpent(); this.kick(0.008, 0.02); break;
      case 'reach': say('quench_draw'); break;
      case 'shove': say('quench_shove'); break;
      case 'seat': this.kick(-0.022, -0.03); g.fx.addTrauma(0.1); break;
      case 'shut': say('quench_shut'); say('quench_charge'); this.kick(0.02, 0.045); g.fx.addTrauma(0.17); break;
      case 'ready': this.pos.v.z += 0.25; break;
    }
  }
  /** the empty jumps clear of the breech, up and to the left across the view, and is the world's from there */
  private throwSpent() {
    const g = this.g;
    g.vmCam.updateMatrixWorld(true);
    const at = this.barrel.localToWorld(SEAT.clone().setZ(SEAT.z + 0.012)), turn = this.barrel.getWorldQuaternion(new THREE.Quaternion());
    const out = new THREE.Vector3(0, 0, 1).applyQuaternion(turn);
    turn.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
    const v = out.multiplyScalar(1.5).add(new THREE.Vector3(rnd(-1.35, -1), rnd(1.5, 1.9), rnd(-2.5, -2)));
    this.spent.throw(at, turn, v, new THREE.Vector3(rnd(-13, -9), rnd(-3, 3), rnd(7, 11)), g.player.vel.clone().multiplyScalar(0.8));
  }

  /** lob a canister of liquid nitrogen: it goes a little above where you look, and drops */
  private fireQuench() {
    const g = this.g, K = T.quench, eye = g.player.eye(), dir = g.player.forward();
    this.coolant--; this.cooldown = K.recover; this.hasty = 0;
    let from = this.muzzleWorld();
    if (!g.physics.los(eye, from)) from = eye.clone().addScaledVector(dir, 0.3);
    this.quench.fire(from, dir.clone().multiplyScalar(K.speed).add(new THREE.Vector3(0, K.lift, 0)).addScaledVector(g.player.vel, 0.25));
    this.reload.fire();
    audio.play('quench_fire');
    this.muzzleFlash(0x9ceaff, 1.12);
    this.kick(0.1, 0.16); g.fx.addTrauma(0.14);
    this.loader.jets(this.vms.get('quench')!.muzzle, g.viewLight.level);
  }
  /** lob a Nova shell: aimed from the eye (so it goes where you look), launched from the muzzle, the whole launcher bucks */
  private fireNova() {
    const g = this.g, eye = g.player.eye(), dir = g.player.forward();
    let from = this.muzzleWorld();
    if (!g.physics.los(eye, from)) from = eye.clone().addScaledVector(dir, 0.3);
    const v = dir.clone().multiplyScalar(NOVA.speed).add(new THREE.Vector3(0, NOVA.lift, 0)).addScaledVector(g.player.vel, 0.25);
    this.shells.fire(from, v);
    audio.play('nova_fire');
    this.muzzleFlash(NOVA.color, 2.6);
    this.kick(0.22, 0.34); g.fx.addTrauma(0.32); g.fx.fovPunch = -6;
    this.barrelKick = 1;
    g.fx.smoke.spawn(from, dir.clone().multiplyScalar(2), new THREE.Color(0.55, 0.6, 0.66), 0.25, 0.8, -0.3, 1.6, 0.6, 0.3);
    g.after(0.32, () => { this.drumTo += Math.PI / 3; if (this.current === 'nova') audio.play('nova_cycle'); });
    g.alertNear(g.player.pos, 30);
  }
  private updateNova(dt: number) {
    this.shells.update(dt);
    const vm = this.vms.get('nova')!;
    this.drumA += (this.drumTo - this.drumA) * Math.min(1, dt * 22);
    vm.drum!.rotation.z = this.drumA;
    this.barrelKick = Math.max(0, this.barrelKick - dt * 3.2);
    vm.barrel!.position.z = 0.085 * this.barrelKick ** 2;
    vm.counter!(this.novaAmmo, this.maxNova);
    // the bore and chambers dim when you're out
    vm.coils!.emissiveIntensity = this.novaAmmo > 0 ? 1.4 + this.barrelKick * 6 : 0.15;
  }

  private _c = new THREE.Color();
  private ventPose = 0; private checkT = 0; private warnT = 0; private dryN = 0; private dryT = 0; private lowWarned = false;
  /** blackbody ramp: dull red -> orange -> yellow -> white-hot */
  private static blackbody(t: number, out: THREE.Color) {
    const k = THREE.MathUtils.clamp(t, 0, 1);
    if (k < 0.45) out.setRGB(0.6 * (k / 0.45), 0.03 * (k / 0.45), 0);
    else if (k < 0.75) { const u = (k - 0.45) / 0.3; out.setRGB(0.6 + 0.6 * u, 0.03 + 0.37 * u, 0.02 * u); }
    else { const u = (k - 0.75) / 0.25; out.setRGB(1.2 + 0.6 * u, 0.4 + 0.75 * u, 0.02 + 0.6 * u); }
    return out;
  }
  private updateHeat(dt: number) {
    const g = this.g, pv = this.vms.get('pulse')!, h = this.heat, over = this.overheated > 0;
    const was = (this as { _over?: boolean })._over ?? false;
    (this as { _over?: boolean })._over = over;
    if (was && !over) { audio.play('vent_close'); g.hud.toast('VENTS CLOSED', 0.6); }
    (pv.heat!.material as THREE.MeshStandardMaterial).emissive.setHSL(0.38 - h * 0.38, 1, 0.5);
    pv.heat!.scale.z = Math.max(0.05, 1 - h);
    const empty = this.cells <= 0;
    // coils shift cyan -> orange -> white-hot as heat builds; dead red when the cells are gone
    if (empty) pv.coils!.emissive.setHex(0x400000);
    else pv.coils!.emissive.setHex(0x5fe3f0).lerp(Weapons.blackbody(0.55 + h * 0.45, this._c).multiplyScalar(0.8), THREE.MathUtils.smoothstep(h, 0.25, 0.8));
    pv.coils!.emissiveIntensity = empty ? 0.6 + Math.sin(g.time.real * 4) * 0.3 : 0.9 + h * 2.5 + (over ? Math.sin(g.time.real * 40) * 1.2 : 0);
    // barrel glows through the blackbody ramp (only really visible past ~30% heat)
    Weapons.blackbody(h * 1.05, pv.glow!.color).multiplyScalar(Math.max(0, (h - 0.2) / 0.8) * 1.6 * (over ? 0.85 + Math.sin(g.time.real * 25) * 0.15 : 1));
    // vent flaps
    const ventTarget = over ? 1 : 0;
    this.ventPose += (ventTarget * (this.current === 'pulse' ? 1 : 0) - this.ventPose) * Math.min(1, dt * (over ? 9 : 5));
    for (const v of pv.vents!) v.rotation.z = (v.userData.side as number) * this.ventPose * 1.3;
    // warning ticks, faster and higher as you approach the limit
    if (this.current === 'pulse' && h > 0.7 && !over) { this.warnT -= dt; if (this.warnT <= 0) { this.warnT = 0.32 - (h - 0.7) * 0.75; audio.play('heat_warn', { pitch: 0.9 + (h - 0.7) * 1.6 }); } } else this.warnT = 0;
    // steam jets while venting, heat-haze wisps off a hot barrel
    if (this.current === 'pulse' && (over || h > 0.55)) {
      const mw = this.muzzleWorld(), right = new THREE.Vector3(1, 0, 0).applyQuaternion(g.camera.quaternion);
      // particles live in the world scene, so keep them small and ahead of the muzzle or they fill the screen
      const n = Math.random() < dt * (over ? 22 : 8 * h) ? 1 : 0;
      for (let i = 0; i < n; i++) {
        const side = Math.random() < 0.5 ? -1 : 1, from = mw.clone().addScaledVector(g.player.forward(), 0.25);
        const vel = over ? right.clone().multiplyScalar(side * rnd(0.8, 1.6)).add(new THREE.Vector3(0, rnd(0.6, 1.2), 0)) : new THREE.Vector3(rnd(-0.1, 0.1), rnd(0.4, 0.8), rnd(-0.1, 0.1));
        g.fx.smoke.spawn(from, vel, over ? new THREE.Color(0.8, 0.83, 0.86) : new THREE.Color(0.35, 0.3, 0.28), over ? 0.035 : 0.02, over ? 0.6 : 0.8, -0.5, 2, over ? 0.12 : 0.05, over ? 0.16 : 0.08);
      }
    }
    // low / empty ammo warnings
    const low = this.cells <= this.maxCells * 0.2;
    if (low && !this.lowWarned && this.cells > 0 && (this.current === 'pulse' || this.current === 'scatter')) { this.lowWarned = true; audio.play('low_ammo'); }
    if (this.cells > this.maxCells * 0.3) this.lowWarned = false;
    this.checkT = Math.max(0, this.checkT - dt); this.dryT -= dt; if (this.dryT <= 0) this.dryN = 0;
    g.hud.ammoState(this.current === 'wrench' || !this.current ? 'ok' : this.ammoCount() <= 0 ? 'empty' : (this.current === 'quench' ? this.coolant < 3 : this.current !== 'lance' && this.current !== 'nova' && low) ? 'low' : 'ok');
    if (this.current === 'quench') g.hud.breech(this.reload.empty ? null : this.reload.progress);
    else g.hud.heatRing(this.current === 'pulse' ? h : 0, over, this.overheated / 1.2);
  }
  ammoCount() { return this.current === 'lance' ? this.lanceAmmo : this.current === 'nova' ? this.novaAmmo : this.current === 'quench' ? this.coolant : this.current === 'scatter' ? Math.floor(this.cells / 4) : this.cells; }
  /** can this weapon fire right now (ignoring heat)? */
  hasAmmo(w: WeaponId) { return w === 'wrench' || (w === 'lance' ? this.lanceAmmo > 0 : w === 'nova' ? this.novaAmmo > 0 : w === 'quench' ? this.coolant > 0 : this.cells >= (w === 'scatter' ? 4 : 1)); }
  /** trigger pulled with nothing to fire: click, fizzle, look at the cell, tell the player what to do */
  private dryFire(id: WeaponId) {
    if (id === 'pulse' && this.overheated > 0) { audio.play('heat_warn', { pitch: 0.7 }); return; }
    audio.play('dry_fire'); this.checkT = 0.45; this.kick(0.01, -0.02);
    this.dryN++; this.dryT = 1.2;
    const alt = ORDER.find((w) => w !== id && this.owned.has(w) && w !== 'wrench' && w !== 'quench' && this.hasAmmo(w));
    const slot = ORDER.indexOf(alt ?? 'wrench');
    const key = this.g.input.usingPad ? ['R3', '↑', '→', '←', '↓', 'R1'][slot] : slot + 1;
    this.g.hud.toast(alt ? `NO ${id === 'lance' ? 'LANCE ROUNDS' : id === 'nova' ? 'NOVA SHELLS' : id === 'quench' ? 'COOLANT' : 'CELLS'} — PRESS ${key}` : `NO CELLS — PRESS ${key} FOR THE WRENCH`, 1.4);
    if (this.dryN >= 3) { this.select(alt ?? 'wrench'); this.dryN = 0; } // keep squeezing and we swap for you
  }

  /**
   * The wrench swing as keyframes in the viewmodel's space: [s, x, y, z, pitch, yaw, roll]. A diagonal slash from
   * raised-right to low-left that keeps the head out in front of you; it used to pivot the whole tool about the grip
   * so far (-1.3 rad) that the head swept back through the camera and the wrench looked like it flew apart.
   * The strike passes the centre of the screen at s≈0.3, when meleeHit lands (70 ms into a 0.26 s swing).
   */
  private static SWING: number[][] = [
    [0.00, 0.03, -0.02, 0.06, 0, 0, -0.25],          // rest (or the charged pose: see swingPose)
    [0.28, -0.02, 0.03, -0.1, -0.12, 0.45, 0.3],      // strike: across the middle, reaching forward
    [0.52, -0.13, -0.1, -0.02, -0.65, 0.8, 0.55],    // follow-through, low left
    [1.00, 0.03, -0.02, 0.06, 0, 0, -0.25],          // recover
  ];
  private static swingPose(s: number, pull: number, o: THREE.Object3D) {
    const K = Weapons.SWING, start = [0, 0.03 + pull * 0.03, -0.02 - pull * 0.03, 0.06 + pull * 0.08, pull * 0.6, -pull * 0.3, -0.25 + pull * 0.3];
    let i = 0; while (i < K.length - 2 && s > K[i + 1][0]) i++;
    const a = i === 0 ? start : K[i], b = K[i + 1], u = THREE.MathUtils.clamp((s - K[i][0]) / (b[0] - K[i][0]), 0, 1);
    // the strike accelerates into the hit; everything else eases in and out
    const e = i === 0 ? u * (0.5 + 0.5 * u) : u * u * (3 - 2 * u);
    const L = (k: number) => a[k] + (b[k] - a[k]) * e;
    o.position.set(L(1), L(2), L(3)); o.rotation.set(L(4), L(5), L(6));
  }
  /** a short additive smear behind the jaw while it's moving fast: reads as speed, not as a broken model */
  private trail: THREE.Mesh | null = null; private trailPts: THREE.Vector3[] = [];
  private updateTrail(s: number, wv: VM) {
    const N = 10;
    if (!this.trail) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3));
      const idx: number[] = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
      this.trail = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      this.trail.frustumCulled = false; this.holder.add(this.trail);
    }
    const live = s > 0.08 && s < 0.6;
    this.trail.visible = live;
    if (!live) { this.trailPts.length = 0; return; }
    wv.group.updateMatrix();
    const tip = new THREE.Vector3(0, 0.08, -0.4).applyMatrix4(wv.group.matrix), base = new THREE.Vector3(0, 0.07, -0.25).applyMatrix4(wv.group.matrix);
    this.trailPts.unshift(tip, base); if (this.trailPts.length > N * 2) this.trailPts.length = N * 2;
    const pos = this.trail.geometry.getAttribute('position') as THREE.BufferAttribute, col = this.trail.geometry.getAttribute('color') as THREE.BufferAttribute;
    const strike = Math.sin(THREE.MathUtils.clamp((s - 0.1) / 0.45, 0, 1) * Math.PI), hot = this.struck;
    const c = new THREE.Color(hot ? 0x9fe8ff : 0xb8c4cc);
    for (let i = 0; i < N * 2; i++) {
      const p = this.trailPts[Math.min(i, this.trailPts.length - 1)] ?? tip;
      pos.setXYZ(i, p.x, p.y, p.z);
      const k = (1 - Math.floor(i / 2) / (N - 1)) ** 1.5 * strike * (i % 2 ? 0.25 : 1) * (hot ? 0.5 : 0.22);
      col.setXYZ(i, c.r * k, c.g * k, c.b * k);
    }
    pos.needsUpdate = true; col.needsUpdate = true;
  }

  private updateWrench(dt: number, input: Input) {
    if (this.swing >= 0) return;
    const pull = this.wind.pull;
    const event = this.wind.step(dt, input, this.cooldown > 0);
    switch (event) {
      case 'start': this.chargeSound('wrench_charge'); break;
      case 'ready':
        this.chargeSound('wrench_ready');
        this.kick(0.012, 0.03); this.muzzleFlash(0x9fe8ff, 1.5);
        break;
      case 'beat': this.chargeSound('wrench_hold'); break;
      case 'freeze':
      case 'swing': this.swingWrench(pull, event === 'freeze'); break;
    }
  }
  private swingWrench(pull: number, charged: boolean) {
    this.letDown();
    this.swingPull = pull;
    this.struck = charged;
    this.swing = 0; this.cooldown = charged ? 0.6 : 1 / 2.2;
    audio.play(charged ? 'wrench_release' : 'wrench_swing');
    this.g.after(0.07, () => this.meleeHit(charged));
  }
  /** the charge has one voice: each sound replaces the last, and letDown() cuts it */
  private chargeSound(name: 'wrench_charge' | 'wrench_ready' | 'wrench_hold') {
    this.hushCharge?.();
    this.hushCharge = audio.play(name, { interruptible: true }) ?? undefined;
  }
  /** drop a held charge without a swing, and silence it */
  letDown() { this.wind.clear(); this.hushCharge?.(); this.hushCharge = undefined; }

  /** the tool itself charging: the arc tips burn from cyan to white, spit sparks, and at full charge breathe in step
   *  with the ring. A charged swing stays white-hot through the strike. */
  private updateArc(dt: number, wv: VM) {
    const g = this.g, k = this.swing >= 0 ? (this.struck ? 1 : 0) : this.wind.charge, ready = this.wind.ready;
    const beat = ready ? 0.5 + 0.5 * Math.cos(this.wind.readyFor / T.wrench.readyBeat * Math.PI * 2) : 0;
    wv.coils!.emissive.setHex(0x5fe3f0).lerp(this._c.setHex(0xeafcff), k >= 1 ? 0.8 : k * k * 0.35);
    wv.coils!.emissiveIntensity = 1.2 + k * 8 + beat * 5;
    if (k <= 0.2) return;
    if (Math.random() < dt * 30) g.fx.sparks.spawn(this.muzzleWorld(), new THREE.Vector3(rnd(-1, 1), rnd(0, 2), rnd(-1, 1)), new THREE.Color(0x9fe8ff), 0.2, -99);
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
    // a charged strike on burning slag quenches it into a walkable plate
    if (charged && slag(g).freezeNear(eye.clone().addScaledVector(f, 1.6), 1.6) > 0) { hitAny = true; g.fx.frostCloud(eye.clone().addScaledVector(f, 2), 2); }
    for (const e of g.enemies) {
      if (e.dead) continue;
      const { c, r } = e.nearestPart(eye, f); const to = c.clone().sub(eye); const d = to.length() - r;
      if (d > 2.4 + e.wrenchReach || (d > 0.3 && to.normalize().dot(f) < 0.55) || !g.physics.los(eye, c)) continue;
      const point = eye.clone().addScaledVector(to.normalize(), Math.max(0.5, d));
      const cold = charged && e.takesCold; // as it stood before the blow
      e.damage({ amount: charged ? 80 : 40, point, dir: f.clone(), kind: charged ? 'charged' : 'melee' });
      if (cold && !e.dead) e.thermalShock();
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

  private fireBolt(dmg: number, speed: number, spread: number, kind: 'bolt' | 'pellet', color: number, yawOff = 0, pitchOff = 0, shot?: Shot) {
    const g = this.g;
    const eye = g.player.eye();
    // aim from the eye so shots go where the crosshair is, spawn visually at muzzle
    const cam = g.camera;
    const dir = new THREE.Vector3(yawOff + rnd(-spread, spread), pitchOff + rnd(-spread, spread), -1).normalize().applyQuaternion(cam.quaternion);
    const aimHit = g.physics.ray(eye, dir, 200, Q_SHOT_PLAYER, g.player.collider);
    const target = aimHit ? aimHit.point : eye.clone().addScaledVector(dir, 200);
    const loose = g.aimLoose(eye, target);
    if (loose !== null) target.copy(eye.clone().lerp(target, loose)); // converge on the drone in the sights, not the wall behind it
    const can = shot && loose === null && canisterOf(g, aimHit?.collider);
    if (can && !shot.coolant.includes(can)) shot.coolant.push(can);
    let from = this.muzzleWorld();
    // if the muzzle is inside a wall, fire from the eye
    if (!g.physics.los(eye, from)) from = eye.clone().addScaledVector(dir, 0.2);
    const v = target.sub(from).normalize().multiplyScalar(speed);
    g.projectiles.playerShot(from, v, dmg * (g.overclock > 0 ? 1.15 : 1), kind, color, shot);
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
  /** the floor jumps (k 0..1): your arms drop with the gun and fetch it up again */
  jolt(k: number) { this.pos.v.y -= 1.05 * k; this.pos.v.z += 0.5 * k; this.rot.v.x -= 2.6 * k; this.rot.v.z += rnd(-1, 1) * 1.8 * k; }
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

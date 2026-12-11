// Level 1 — WAKE CYCLE: the story beats and set pieces. The geometry is in ./build.ts.
// The cold open in your pod, SPARK's first instructions, HALCYON's core array over the atrium, the keycard hunt,
// the purge lockdown and Bulwark Prime, and the Spire Lift ride out.
import * as THREE from 'three';
import { audio } from '../../audio';
import { KEYS } from '../../game/keys';
import type { Game } from '../../game/game';
import type { Enemy, Prime } from '../../game/enemies';
import type { Card, V3, Zone } from '../../game/level';
import type { WeaponId } from '../../game/weapons';
import type { CueId } from '../../audio/score';
import type { LevelScript } from '../types';
import { SpireLift } from './spirelift';
import { ColdOpen } from './coldopen';
import { Stacks } from './stacks';

const v3 = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
const inBox = (p: THREE.Vector3, min: V3, max: V3) => p.x >= min[0] && p.x <= max[0] && p.y >= min[1] && p.y <= max[1] && p.z >= min[2] && p.z <= max[2];
/** the atrium floor HALCYON drops coolant canisters onto during the purge */
const ATRIUM_DROP: [V3, V3] = [[-10, 9, -92], [10, 9, -70]];
/** doors HALCYON seals while the purge runs */
const LOCKDOWN_DOORS = ['dB', 'dCD', 'dCE', 'dCG'];
const ZONE_MUSIC: Record<string, CueId> = { A: 'cryobay', B: 'thaw', C: 'atrium', D: 'ward', E: 'cold', G: 'lift' };

export class WakeCycle implements LevelScript {
  lift!: SpireLift;
  coreArray!: THREE.Group;
  /** the cold open: your pod, the thaw that holds you, the capsule swinging upright (coldopen.ts) */
  coldOpen!: ColdOpen;
  /** the neighbouring bays seen through the pod bay's glass (stacks.ts) */
  stacks!: Stacks;
  private introT = -1;
  private breathN = -1;
  private lockdownT = -1;

  constructor(private g: Game) {}

  init() {
    this.g.canisterArea = ATRIUM_DROP;
    this.buildCoreArray();
    this.lift = new SpireLift(this.g);
    this.coldOpen = new ColdOpen(this.g);
    this.stacks = new Stacks(this.g);
  }

  start() {
    const g = this.g;
    g.hud.setFrost(0.3); // the visor's edges are iced; the real frost is on the pod window in front of you
    // cold open: black, a station caption types itself out, the room fades in through the frosted pod window
    this.introT = 0; g.hud.fade(1);
    g.hud.caption(['AEGIS-9 DEEP STORAGE STATION', 'CRYO-BAY 2  ·  POD 2-07', 'CYCLE 0447  ·  03:12 STATION TIME']);
    audio.setReverb('vault');
    this.coldOpen.start();
  }

  update(dt: number, real: number) {
    const g = this.g, flags = g.flags;
    this.updateIntro(real);
    this.coldOpen.update(real); this.coldOpen.tickGlitch(real);
    this.stacks.update(dt, real);
    // the purge: the alarm runs a moment before the robots come
    if (flags.has('lockdown_active')) {
      this.lockdownT += dt;
      if (this.lockdownT > 2.5 && !flags.has('ev:lockdown_go')) g.emit('lockdown_go');
    }
    // HALCYON's core array
    const ca = this.coreArray;
    ca.rotation.y += dt * (flags.has('lockdown_active') ? 0.6 : 0.08);
    (ca.userData.core as THREE.Mesh).rotation.x += dt * 0.5;
    const cm = ca.userData.mat as THREE.MeshBasicMaterial;
    const target = ca.userData.dim ? new THREE.Color(0x30406a) : flags.has('lockdown_active') ? new THREE.Color(0xff2b3a).multiplyScalar(1.3) : new THREE.Color(0xa9c7ff).multiplyScalar(0.85);
    cm.color.lerp(target, Math.min(1, dt * 2));
    if (ca.userData.dim && Math.random() < dt * 3) cm.color.multiplyScalar(Math.random() < 0.5 ? 0.2 : 2);
    // the Spire Lift: idle at the bottom, or carrying you up the shaft at the end
    this.lift.update(dt);
    // breathing behind the frosted glass until you break out
    if (g.podWindow && !flags.has('awake')) {
      g.podWindow.update(dt);
      const n = Math.floor(g.time.now / 3.2); if (n !== this.breathN) { this.breathN = n; if (g.started) audio.play('exhale', { volume: 0.22, bypass: true }); }
    }
  }

  /** black, then the room fades in through the frost (the cold open itself is coldopen.ts) */
  private updateIntro(dt: number) {
    if (this.introT < 0) return;
    const t = (this.introT += dt);
    this.g.hud.fade(Math.max(0, 1 - Math.max(0, t - 1.6) / 2.4));
    if (t > 4.2) this.introT = -1;
  }

  camera(cam: THREE.PerspectiveCamera) { this.coldOpen.camera(cam); }
  fractAllowed(id: string) { return id !== 'podGlass' || this.coldOpen.glassAllowed(); }

  onEmit(id: string): boolean | void {
    const g = this.g;
    if (id === 'pod_broken') this.onPodBroken();
    if (id === 'corridor_fight') { const near = g.canisters.filter((c) => !c.dead && c.pos.distanceTo(g.player.pos) < 25); if (near.length) g.say('spark', 'Pressurized coolant canister ahead. Rupture it near them.', { priority: 'urgent', maxWait: 4, valid: () => near.some((c) => !c.dead) }); }
    if (id === 'enter_C') {
      g.say('halcyon', 'Every one of them is sleeping peacefully. You are the only one causing distress.');
      g.say('spark', 'The exit lift behind the amber door needs an amber keycard. Start with the Med-Deck, west side.', { priority: 'story', after: 3.5, valid: () => !g.flags.has('zone:D') && !g.cards.size });
    }
    if (id === 'enter_D') g.say('spark', 'Med-Deck. Their shields only cover the front — get around them.', { maxWait: 10 });
    if (id === 'theatre') g.say('halcyon', 'Surgical theatre sealed. Please lie on the table.');
    if (id === 'theatre_done') g.say('spark', 'The scanner cradle released a blue keycard.', { priority: 'story', valid: () => !g.cards.has('cyan') });
    if (id === 'enter_E') {
      g.say('spark', "It's minus sixty in here. Watch the ice — and the canisters.", { maxWait: 10 });
      const amber = g.pickups.find((p) => p.kind === 'card_amber');
      if (amber) g.after(4.5, () => { if (!amber.taken) { g.hud.objective(amber.pos, KEYS.amber.css, 'AMBER KEYCARD'); g.say('spark', 'There — the amber keycard, up on the crane platform. Find a way up.', { priority: 'story', valid: () => !amber.taken && g.player.pos.distanceTo(amber.pos) > 4 }); } });
    }
    // the purge only starts once you're carrying the amber card out of the atrium; the lift only once it's over
    if (id === 'lockdown') { if (!g.cards.has('amber')) return false; this.startLockdown(); }
    if (id === 'purge_done') { g.flags.delete('lockdown_active'); audio.play('door_open'); g.hud.toast('LOCKDOWN LIFTED', 2); }
    if (id === 'exit') { if (!g.flags.has('purge_done')) return false; this.startExit(); }
  }

  private onPodBroken() {
    const g = this.g;
    g.hud.prompt(''); g.hud.setFrost(0); g.fx.frostCloud(new THREE.Vector3(0, 1.5, -2.5), 2.5);
    g.flags.add('awake'); this.coldOpen.broken();
    g.say('spark', 'Maintenance station on your right. Grab the wrench. WASD to move.', { valid: () => !g.weapons.owned.has('wrench'), maxWait: Infinity });
  }

  private startLockdown() {
    const g = this.g;
    g.flags.add('lockdown_active'); this.lockdownT = 0; audio.setMusicCue('purge');
    audio.play('lockdown_alarm'); g.fx.addTrauma(0.3);
    g.say('halcyon', 'You have been given every opportunity to rest. I am withdrawing that option.');
    g.hud.toast('PURGE PROTOCOL', 3);
    for (const l of g.lamps) if (inBox(l.pos, [-20, -3, -101], [20, 14, -61])) l.def.color = 0xff2b3a;
    g.refreshLights();
  }

  private startExit() {
    const g = this.g;
    g.stats.end = g.time.now;
    g.restraint.hold('lift', ['act']); // aboard the lift you can still walk the car and look around
    this.lift.start();
  }

  doorAllowed(id: string) {
    if (this.g.flags.has('lockdown_active') && LOCKDOWN_DOORS.includes(id)) return false;
    if (this.lift.active && id === 'dCG') return false;
    return true;
  }

  objective(): string {
    const g = this.g;
    if (!g.flags.has('thawed')) return 'The thaw is holding you in your pod. Wait for it to finish.';
    if (!g.flags.has('awake')) return 'Break the glass of your pod.';
    if (!g.weapons.owned.has('wrench')) return 'Take the Arc-Wrench from the maintenance station.';
    if (g.flags.has('lockdown_active')) return 'Survive the purge. Destroy every robot in the atrium.';
    if (g.flags.has('purge_done')) return 'The amber door on the command dais is open. Take the Spire Lift.';
    if (g.cards.has('amber')) return 'Return to the atrium with the amber keycard. The Spire Lift is behind the amber door on the dais.';
    if (g.cards.has('cyan')) return 'Use the blue keycard on the blue door, east side of the atrium. Find the amber keycard in Cold Storage.';
    if (g.flags.has('zone:C')) return 'Search the Med-Deck, west of the atrium, for a way into the locked doors.';
    return 'Follow the corridor to the Grand Atrium.';
  }

  musicCue(z: Zone): CueId | null {
    if (this.g.flags.has('lockdown_active') || this.coreArray.userData.dim) return null;
    return ZONE_MUSIC[z.id] ?? 'cryobay';
  }
  musicHeld() { return !this.g.flags.has('awake'); }
  checkpointAllowed(z: Zone) { return !this.g.flags.has('lockdown_active') || z.id === 'C'; }

  onCard(card: Card) {
    const g = this.g;
    if (card === 'cyan') g.say('spark', 'Blue keycard. The blue door to Cold Storage is across the atrium, east side.', { priority: 'story', valid: () => !g.doorOpened('cyan') });
    else { g.say('spark', 'Amber keycard. The amber door on the command dais is the Spire Lift. Back to the atrium.', { priority: 'story', valid: () => !g.flags.has('lockdown') && !this.lift.riding }); g.flags.add('has_amber'); }
  }

  onWeapon(id: WeaponId) {
    const g = this.g;
    if (id === 'wrench') {
      g.say('spark', 'Click to swing. Hold to charge a thermal shock — it freezes whatever it hits.', { priority: 'story', valid: () => !g.flags.has('did_charge') });
      g.after(1.4, () => { const e = g.spawnEnemy('wasp', v3(g.level.dormant[0].pos)); e.alert(); g.say('halcyon', 'Hold still, Engineer. This will not hurt.'); });
    }
    if (id === 'pulse') g.say('spark', "Pulse Repeater. It runs hot — don't hold the trigger forever.", { valid: () => !g.flags.has('overheated'), maxWait: 10 });
    if (id === 'scatter') g.say('spark', 'Scatter-Blaster. Get close. Very close.', { maxWait: 10 });
    if (id === 'lance') g.say('spark', 'A Volt-Lance prototype. It goes through things. Several things.', { maxWait: 10 });
  }

  onWaveStage(waveId: string, stage: number) {
    if (waveId === 'purge' && stage === 2) this.g.dropCanister();
  }

  // ------------------------------------------------------------------ Bulwark Prime
  onEnemySpawn(e: Enemy) {
    if (e.type !== 'prime') return;
    const g = this.g, p = e as Prime;
    g.fx.explosion(p.chest, 0xff7a30, 4); g.fx.addTrauma(0.8);
    g.fx.shards(p.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 40, g.mats.floor, 0.3, 12, 2);
    audio.play('boss_slam', { pos: p.pos }); audio.play('explosion', { pos: p.pos });
    g.hud.boss('BULWARK PRIME', 'B-7 SECURITY FRAME · PURGE PROTOCOL');
    g.say('spark', "That's a heavy security frame. Strip the shield segments first!", { priority: 'urgent', maxWait: 6, valid: () => !p.dead && p.segs.some((x) => x.hp > 0) });
  }
  onBossPhase(_e: Enemy, n: number) {
    const g = this.g, alive = () => g.enemies.some((e) => e.type === 'prime' && !e.dead);
    if (n === 2) { g.say('halcyon', 'You are exhausting yourself. Lie down.', { valid: alive, maxWait: 6 }); g.dropCanister(); g.dropCanister(); }
    if (n === 3) { g.say('spark', "It's overloading — keep moving!", { priority: 'urgent', valid: alive }); g.fx.addTrauma(0.4); }
  }
  onEnemyDeath(e: Enemy) {
    if (e.type !== 'prime') return;
    const g = this.g;
    g.time.hitstop = 0.8; g.time.slowmo = 2.2;
    const c = e.chest;
    g.fx.shards(c, 120, g.fx.iceMat, 0.2, 16, 1.5);
    g.fx.explosion(c, 0xffffff, 6);
    for (const l of g.lamps) if (l.mesh && l.on && l.pos.distanceTo(c) < 40) g.after(0.2, () => g.breakLamp(l, null));
    g.fx.addTrauma(1); audio.play('cryo_break', { pos: c }); audio.play('explosion', { pos: c }); audio.play('explosion_tail', { pos: c }); audio.duck(-10, 2);
    g.hud.boss('');
    this.coreArray.userData.dim = true; audio.setMusicCue('aftermath');
    g.dialogue.flush('story');
    g.say('halcyon', 'Noted.', { after: 2.2 });
    g.say('spark', 'Shutters are opening. The lift — go!', { after: 2.2, priority: 'story', valid: () => !this.lift.riding });
  }

  private buildCoreArray() {
    // HALCYON's core array: hundreds of orbiting vital-sign panels
    const g = new THREE.Group(); g.position.set(0, 8, -81);
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d')!;
    x.fillStyle = 'rgba(169,199,255,0.12)'; x.fillRect(0, 0, 128, 64); x.strokeStyle = 'rgba(200,220,255,0.9)'; x.lineWidth = 3;
    x.beginPath(); for (let i = 0; i <= 128; i += 4) { const y = 34 + (i > 50 && i < 62 ? (i % 8 ? -24 : 18) : Math.sin(i * 0.3) * 2); i ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke();
    x.strokeRect(2, 2, 124, 60);
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(0xa9c7ff).multiplyScalar(0.85), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const geo = new THREE.PlaneGeometry(0.9, 0.45);
    const inst = new THREE.InstancedMesh(geo, mat, 260);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < 260; i++) {
      const ring = i % 5, a = (i / 260) * Math.PI * 2 * 7 + ring, r = 2.5 + ring * 1.1, y = Math.sin(i * 1.7) * 2.4;
      const p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      q.setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, 0));
      m.compose(p, q, new THREE.Vector3(1, 1, 1)); inst.setMatrixAt(i, m);
    }
    g.add(inst);
    const column = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 13, 32, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6f8fff).multiplyScalar(0.1), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    column.position.y = -1.5; g.add(column);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 2), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xa9c7ff, emissiveIntensity: 1.5, toneMapped: false, wireframe: true }));
    g.add(core); g.userData.core = core; g.userData.mat = mat;
    this.g.scene.add(g); this.coreArray = g;
  }
}

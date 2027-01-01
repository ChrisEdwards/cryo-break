// Level 1 — WAKE CYCLE: the story beats and set pieces. The geometry is in ./build.ts.
// The cold open in your pod, SPARK's first instructions, HALCYON's first warning (her core array turning to look at
// you), the keycard hunt, the purge lockdown and Bulwark Prime, and the Spire Lift ride out.
import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import type { Enemy } from '../../game/enemies';
import type { Prime } from '../../game/prime';
import type { Card, V3, Zone } from '../../game/level';
import type { WeaponId } from '../../game/weapons';
import type { CueId } from '../../audio/score';
import type { LevelScript } from '../types';
import { PRIME_FAREWELL, SpireLift } from './spirelift';
import { ColdOpen } from './coldopen';
import { Stacks } from './stacks';
import { WRITTEN } from './written';
import { CoreArray } from './corearray';
import { ColdStorage } from './coldstorage';
import { CRANE_DRIVE } from './coldstorage-props';
import { PrimeCoach } from './prime-coach';
import { AMBER_CARD, AtriumLockdown } from './atrium-lockdown';
import { WELL_MIST } from './coolant-purge';
import { T } from '../../tuning';

const v3 = (a: V3) => new THREE.Vector3(a[0], a[1], a[2]);
/** the atrium floor HALCYON drops coolant canisters onto during the purge */
const ATRIUM_DROP: [V3, V3] = [[-10, 9, -92], [10, 9, -70]];
const ZONE_MUSIC: Record<string, CueId> = { A: 'cryobay', B: 'thaw', C: 'atrium', D: 'ward', E: 'cold', G: 'lift' };

export class WakeCycle implements LevelScript {
  lift!: SpireLift;
  /** HALCYON's core array over the atrium's well (corearray.ts) */
  coreArray!: CoreArray;
  /** the cold open: your pod, the thaw that holds you, the capsule swinging upright (coldopen.ts) */
  coldOpen!: ColdOpen;
  /** the neighbouring bays seen through the pod bay's glass (stacks.ts) */
  stacks!: Stacks;
  private coldStorage!: ColdStorage;
  private atrium!: AtriumLockdown;
  private coach?: PrimeCoach;
  private openingWasp!: Enemy;
  private coolantBayOpened = false;
  private introT = -1;
  /** the dip through black after the cold open is skipped, seconds in (-1: none) */
  private skipDipT = -1;
  private skipOffered = false;
  private breathN = -1;

  constructor(private g: Game) {}

  init() {
    this.g.canisterArea = ATRIUM_DROP;
    // what each of these puts in the scene is drawn with its room
    const inRoom = <T>(id: string, make: () => T): T => {
      const before = new Set(this.g.scene.children), made = make(), at = v3(this.g.level.zones.find((z) => z.id === id)!.checkpoint);
      for (const o of this.g.scene.children) if (!before.has(o)) this.g.tagZone(o, at);
      return made;
    };
    this.coreArray = inRoom('C', () => new CoreArray(this.g, new THREE.Vector3(0, 8, -81)));
    this.lift = inRoom('G', () => new SpireLift(this.g));
    this.coldOpen = inRoom('A', () => new ColdOpen(this.g));
    this.stacks = inRoom('A', () => new Stacks(this.g));
    this.coldStorage = inRoom('E', () => new ColdStorage(this.g));
    this.atrium = inRoom('C', () => new AtriumLockdown(this.g, this.coreArray));
    // The Wasp is already above the passage when you wake. HALCYON sends it down from standby.
    this.openingWasp = this.g.spawnEnemy('wasp', v3(this.g.level.dormant[0].pos), false, undefined, false);
    this.openingWasp.hold = true;
    this.openingWasp.suspended = true;
    this.openingWasp.yaw = Math.PI;
  }

  dispose() { this.coldStorage.dispose(); this.atrium.dispose(); }

  start() {
    const g = this.g;
    g.hud.setFrost(0.3); // the visor's edges are iced; the real frost is on the pod window in front of you
    // cold open: black, a station caption types itself out, the room fades in through the frosted pod window
    this.introT = 0; this.skipDipT = -1; this.skipOffered = false; g.hud.fade(1);
    g.hud.caption(['AEGIS-9 DEEP STORAGE STATION', 'CRYO-BAY 2  ·  POD 2-07', 'CYCLE 0447  ·  03:12 STATION TIME']);
    audio.setReverb('vault');
    this.coldOpen.start();
  }

  update(dt: number, real: number) {
    const g = this.g, flags = g.flags;
    // hold Space to skip the cold open: offered once the title has gone and the thaw is holding you
    if (g.started && !this.skipOffered) {
      this.skipOffered = true;
      g.guide.offerSkip({ id: 'coldopen', live: () => this.coldOpen.phase !== 'free', skip: () => this.skipColdOpen() }, { skip: g.input.down('Space') });
    }
    this.updateIntro(real);
    this.coldOpen.update(real); this.coldOpen.tickGlitch(real);
    this.stacks.update(dt, real);
    this.offerFocus(real);
    this.coldStorage.update(dt);
    if (flags.has('corridor_fight') && !this.coolantBayOpened) this.openCoolantBay();
    this.atrium.update(dt);
    this.coach?.update(dt);
    this.coreArray.update(dt, flags.has('coolant_purge'));
    // the Spire Lift: idle at the bottom, or carrying you up the shaft at the end
    this.lift.update(dt);
    // breathing behind the frosted glass until you break out
    if (g.podWindow && !flags.has('awake')) {
      g.podWindow.update(dt);
      const n = Math.floor(g.time.now / 3.2); if (n !== this.breathN) { this.breathN = n; if (g.started) audio.play('exhale', { volume: 0.22, bypass: true }); }
    }
  }

  private hinting = false; private hintT = 0;
  /** The first time you stand before something written, with nothing after you, the visor offers its focus. */
  private offerFocus(dt: number) {
    const g = this.g, F = T.focus;
    const show = this.hintT < F.hintFor && g.flags.has('awake') && !g.flags.has('did_focus') && !g.player.dead && !g.enemies.some((e) => e.alerted && !e.dead)
      && WRITTEN.some((at) => { const to = v3(at).sub(g.player.eye()), d = to.length(); return d < F.hintRange && to.dot(g.player.forward()) > F.hintAim * d; });
    if (show) this.hintT += dt;
    if (show === this.hinting) return;
    this.hinting = show;
    if (show) g.hud.prompt('FOCUS', g.input.usingPad ? 'L2' : 'F', g.input.usingPad ? 'HOLD TO READ' : 'TAP OR HOLD TO READ');
    else g.hud.prompt('');
  }

  /** black, then the room fades in through the frost (the cold open itself is coldopen.ts) */
  private updateIntro(dt: number) {
    if (this.skipDipT >= 0) {
      const k = (this.skipDipT += dt) / T.coldOpen.skipDip;
      this.g.hud.fade(Math.max(0, 1 - k * k * (3 - 2 * Math.min(1, k)))); // smoothstep out of black
      if (k >= 1) this.skipDipT = -1;
    }
    if (this.introT < 0) return;
    const t = (this.introT += dt);
    this.g.hud.fade(Math.max(0, 1 - Math.max(0, t - 1.6) / 2.4));
    if (t > 4.2) this.introT = -1;
  }

  /**
   * The cold open, skipped: a blink of black hides the capsule snapping upright, and you open your eyes free in the
   * standing pod with the lap bar down, the canopy thawed and the room's light on you. SPARK's wrench instructions are
   * the only part of the opening that teaches anything, so if they hadn't finished they follow you out of the dip.
   */
  private skipColdOpen() {
    const g = this.g, heard = this.coldOpen.instructed;
    this.introT = -1; g.hud.caption([]);
    this.coldOpen.skip();
    g.podWindow?.thaw(1);
    this.skipDipT = 0; g.hud.fade(1);
    audio.play('restraint_release', { volume: 0.9, bypass: true });
    if (!heard) {
      g.say('spark', 'Break the glass. Grab the wrench on your right. Click to swing. Hold to charge a thermal shock. It freezes whatever it hits.', {
        priority: 'story', after: T.coldOpen.skipDip * 0.6, valid: () => !g.weapons.owned.has('wrench') && !g.player.dead,
      });
    }
  }

  camera(cam: THREE.PerspectiveCamera) { this.coldOpen.camera(cam); }
  placeSpark(dt: number) { return this.coldOpen.placeSpark() || this.lift.placeSpark(dt); }
  fractAllowed(id: string) { return id !== 'podGlass' || this.coldOpen.glassAllowed(); }
  onQuake(at: THREE.Vector3, power: number) { this.atrium.quake(at, power); }
  onPlayerShot(from: THREE.Vector3, to: THREE.Vector3) { this.coldStorage.shot(from, to); this.atrium.shot(from, to); }

  onEmit(id: string): boolean | void {
    const g = this.g;
    if (id === 'pod_broken') this.onPodBroken();
    if (id === 'corridor_fight' && g.player.dead) return false;
    if (id === 'enter_C') {
      g.say('halcyon', 'Every one of them is sleeping peacefully. You are the only one causing distress.');
      g.say('spark', 'The exit lift behind the amber door needs an amber keycard. Start with the Med-Deck, west side.', { priority: 'story', after: 3.5, valid: () => !g.flags.has('zone:D') && !g.cards.size });
    }
    if (id === 'enter_D') g.say('spark', 'Med-Deck. Their shields only cover the front — get around them.', { maxWait: 10 });
    if (id === 'atrium_clear') this.firstWarning();
    if (id === 'theatre') g.say('halcyon', 'Surgical theatre sealed. Please lie on the table.', { valid: () => !g.flags.has('theatre_done') });
    if (id === 'theatre_done') g.say('spark', 'The scanner cradle released a blue keycard.', { priority: 'story', valid: () => !g.cards.has('cyan') });
    if (id === 'enter_E') {
      const inStorage = () => g.zone?.id === 'E' && !g.player.dead;
      g.say('spark', "It's minus sixty in here. Watch the ice — and the canisters.", { priority: 'story', valid: inStorage });
      g.say('spark', "Orange tanks are propellant. Don't shoot those.", { priority: 'story', valid: inStorage });
    }
    if (id === 'cold_clear') this.coldStorage.reveal();
    if (id === CRANE_DRIVE) return this.coldStorage.drive();
    if (id === 'cold_return' || id === 'lockdown') {
      if (!g.cards.has('amber') || g.player.dead) return false;
      if (id === 'cold_return') this.atrium.warn();
      else {
        g.emit('cold_return'); // also covers spawn/teleport inside the hall
        this.atrium.arrive();
      }
    }
    if (id === 'lockdown_go' && !g.flags.has('coolant_purge')) return false;
    if (id === 'purge_done') this.atrium.finish();
    if (id === 'exit') { if (!g.flags.has('purge_done')) return false; this.startExit(); }
  }

  private openCoolantBay() {
    const g = this.g;
    const shutter = g.doors.find((d) => d.def.id === 'corridor_shutter')!;
    if (shutter.open < 1) return;
    this.coolantBayOpened = true;
    const wasps = g.waves.find((w) => w.def.id === 'corridorReserve')!.stages[0];
    const coolant = g.canisters.filter((c) => c.pos.z < shutter.base.z && c.pos.z > -60);
    g.say('spark', 'Coolant canister. Shoot it.', {
      priority: 'urgent', maxWait: 2, finish: true,
      valid: () => {
        const player = g.player;
        return !player.dead && player.pos.z < -44 && coolant.some((c) =>
          !c.dead && c.vent < 0 && c.pos.z < player.pos.z &&
          wasps.some((w) => !w.dead && w.frozen <= 0 && w.chest.distanceToSquared(c.pos) < 16));
      },
    });
    // Give the player time to take the shot before the Wasps leave their racks.
    g.after(3.6, () => g.emit('corridor_release'));
  }

  /**
   * HALCYON's first warning, once, when the atrium's first fight is won (todo 4.c). The room settles for a moment, then
   * she speaks, and as she does her core array stops turning and every panel in it turns to look at you. On a first
   * play it's the jailer saying "I can see you"; on a replay it means orbit (STORY.md Part 7, beat 3).
   */
  private firstWarning() {
    const g = this.g;
    g.say('halcyon', 'You are the warmest thing aboard, Engineer. Warm things are easy to see.', {
      after: T.coreGaze.after, maxWait: 30,
      // a PA line: it plays wherever you are, but never over the purge, and not to a dead man
      valid: () => !g.flags.has('cold_return') && !g.player.dead,
      onStart: () => this.coreArray.lookAtYou(() => g.dialogue.speaking === 'halcyon'), // it looks as long as she speaks
    });
  }

  private onPodBroken() {
    const g = this.g;
    g.hud.prompt(''); g.hud.setFrost(0); g.fx.frostCloud(new THREE.Vector3(0, 1.5, -2.5), 2.5);
    g.flags.add('awake'); this.coldOpen.broken();
  }

  onRespawn() { this.atrium.respawn(); this.lift.reseat(); }

  private startExit() {
    const g = this.g;
    g.stats.end = g.time.now;
    g.restraint.hold('lift', ['act']); // aboard the lift you can still walk the car and look around
    g.hud.objective(null);
    g.projectiles.clearEnemy();
    for (const e of g.enemies) e.releaseToken();
    this.lift.start();
  }

  doorAllowed(id: string) {
    if (this.lift.active && id === 'dCG') return false;
    return true;
  }
  /** The purge's coolant forms a cloud deck over the well (coolant-purge.ts WELL_MIST): from above it you can't see a
   *  robot under it, though nothing solid is in the way */
  obscures(eye: THREE.Vector3, at: THREE.Vector3) {
    return this.g.flags.has('coolant_purge') && eye.y > WELL_MIST.eyeAbove && at.y < 0 && Math.hypot(at.x, at.z - WELL_MIST.centreZ) < WELL_MIST.rim;
  }
  /** the landing door shuts behind the departing lift on purpose: the car's own gate, klaxon and screen say so */
  doorRefusal(id: string) {
    if (this.lift.active && id === 'dCG') return null;
    return this.g.flags.has('lockdown_active') ? 'SEALED — LOCKDOWN IN PROGRESS' : null;
  }

  objective(): string {
    const g = this.g;
    if (!g.flags.has('thawed')) return 'The thaw is holding you in your pod. Wait for it to finish.';
    if (!g.flags.has('awake')) return 'Break the glass of your pod.';
    if (!g.weapons.owned.has('wrench')) return 'Take the Arc-Wrench from the maintenance station.';
    if (this.atrium.incoming) return 'Collision alert. Brace.';
    if (this.atrium.revealing) return 'An impact sealed the atrium. Check the sleeper board.';
    if (g.flags.has('lockdown_active')) {
      const prime = g.enemies.find((e) => e.type === 'prime' && !e.dead) as Prime | undefined;
      if (prime) return prime.shieldsUp ? 'Destroy Bulwark Prime. Smash its shield segments: a charged wrench breaks one outright. A coolant canister bursting beside it freezes it, shields and all.' : 'Destroy Bulwark Prime. Freeze it with a charged wrench or coolant, then shatter the ice.';
      return 'Survive the coolant purge. Destroy every robot in the atrium.';
    }
    if (this.lift.active) return this.lift.climbing ? 'Spire Lift ascending toward Deck 3 · Hydroponics.' : 'Stay aboard the Spire Lift while the gate closes.';
    if (g.flags.has('purge_done')) return 'The amber door on the command dais is open. Board the Spire Lift and press the green button.';
    if (g.cards.has('amber')) return 'Return to the atrium with the amber keycard. The Spire Lift is behind the amber door on the dais.';
    if (g.flags.has('zone:E')) return this.coldStorage.describe();
    if (g.cards.has('cyan')) return 'Use the blue keycard on the blue door, east side of the atrium. Find the amber keycard in Cold Storage.';
    if (g.flags.has('theatre_done')) return 'Take the blue keycard from the scanner cradle in the surgical theatre.';
    if (g.flags.has('theatre')) return 'Clear the surgical theatre to release the blue keycard.';
    if (g.flags.has('zone:D')) return 'Find the surgical theatre beyond the Med-Deck ward.';
    if (g.flags.has('zone:C')) return 'Search the Med-Deck, west of the atrium, for a way into the locked doors.';
    return 'Follow the corridor to the Grand Atrium.';
  }

  musicCue(z: Zone): CueId | null {
    if (this.g.flags.has('lockdown_active') || this.coreArray.dim) return null;
    return ZONE_MUSIC[z.id] ?? 'cryobay';
  }
  readonly tracks: readonly CueId[] = ['cryobay', 'thaw', 'atrium', 'ward', 'cold', 'purge', 'aftermath', 'lift'];
  musicHeld() { return !this.g.flags.has('awake') || this.hostilitiesHeld(); }
  /** the strike's shove would put you on a pad, and up on the catwalk in the middle of it */
  gravLiftsHeld() { return this.atrium.waiting || this.atrium.revealing; }
  hostilitiesHeld() { return this.atrium.revealing || this.lift.active; }
  checkpointAllowed(z: Zone) { return !this.g.flags.has('lockdown_active') || z.id === 'C'; }

  onCard(card: Card) {
    const g = this.g;
    if (card === 'cyan') g.say('spark', 'Blue keycard. The blue door to Cold Storage is across the atrium, east side.', { priority: 'story', valid: () => !g.doorOpened('cyan') });
    else {
      g.flags.add('has_amber');
      g.say('spark', 'Amber door, command dais. Back to the atrium.', { priority: 'story', group: AMBER_CARD });
    }
  }

  onWeapon(id: WeaponId) {
    const g = this.g;
    if (id === 'wrench') {
      const wasp = this.openingWasp;
      g.say('halcyon', 'Hold still, Engineer. This will not hurt.', {
        onStart: () => {
          if (wasp.dead) return;
          wasp.hold = false;
          wasp.release();
          wasp.vel.y = -3.6;
          wasp.alert();
        },
      });
    }
    if (id === 'pulse') g.say('spark', "Pulse Repeater. It runs hot — don't hold the trigger forever.", { valid: () => !g.flags.has('overheated'), maxWait: 10 });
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
    g.hud.boss('BULWARK PRIME', 'B-7 SECURITY FRAME · COOLANT PURGE');
    this.coach = new PrimeCoach(g, p);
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
    this.coreArray.standby(); audio.setMusicCue('aftermath');
    g.dialogue.flush('story');
    const farewell = { after: 2.2, priority: 'story' as const, group: PRIME_FAREWELL };
    g.say('halcyon', 'You were always my most difficult patient.', { ...farewell, cue: false });
    g.say('spark', 'Shutters are opening. The lift — go!', { ...farewell, valid: () => !this.lift.active });
  }
}

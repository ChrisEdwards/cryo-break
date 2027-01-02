// Habitation, start to finish: two fights, the walk home under a truce, the refusal, and the way to the tram.
// What has happened is kept in the game's flags, so a restart at a checkpoint finds the level as you left it.
import { BoxGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { audio } from '../../audio';
import type { CueId } from '../../audio/score';
import type { Enemy } from '../../game/enemies';
import type { Game } from '../../game/game';
import { crane, type GuideHandle, type GuideLine } from '../../game/guided';
import type { Zone } from '../../game/level';
import type { LevelScript } from '../types';
import { guides } from './ground';
import { High } from './high-script';
import * as L from './layout';
import { Lead } from './lead';
import { lines } from './lines';
import { rideIn } from './ride';
import { bunkView, Morning } from './morning';
import { GROUNDS } from './navigation';
import { Shutter } from './shutter';
import { Roller } from './roller';
import { Sittings } from './sittings';
import { settle, type Stage } from './stage';
import { Truce } from './truce';

const { at, along, facing, P } = L;
const v = (p: readonly number[]) => new Vector3(p[0], p[1], p[2]);
const terminalScreen = v(at(46.6, 319.6, 13.2)), table = v(at(46.6, 314.8, 12.75)), coreDoors = at(6.3, 30, 22);
const YELLOW = '#ffb347';
/** Back out of your door, past the arch, up the ramp and round to the bridge. */
const TO_DOORS = [at(44, 316.7, 12), at(39, 316.7, 12), ...along(39, 312, 250, 12), at(37, 245, 12), at(25, 244.5, 12), at(18.9, 246, 12), ...along(18.9, 250, 335, 12, 20), at(20, 343, 20), ...along(25, 348, 388, 20), at(20, 390, 20), at(9.5, 388, 20)];
const TO_SERVICE = [at(9.5, 30, 20), at(21, 30, 20), at(25, 36, 20), at(27.4, 47.3, 20)];

/** Each fight on the way to the commons, in order: what starts it, and what ends it. */
const FIGHTS = [['cold_live', 'cold_clear'], ['galley_live', 'galley_clear'], ['dining_live', 'near_clear'], ['dining_live', 'dining_clear'], ['sports_live', 'sports_clear'], ['commons_live', 'commons_clear']] as const;

export class Habitation implements LevelScript {
  readonly tracks: readonly CueId[] = ['aftermath', 'hydro', 'hydro_battle', 'forge_battle_2'];
  private doors!: Record<'ways0' | 'ways1' | 'cold' | 'mess' | 'arch' | 'service', Shutter>;
  private rollers!: Record<'galley' | 'pass' | 'hatch' | 'sports', Roller>;
  private sittings!: Sittings;
  private truce!: Truce;
  private morning!: Morning;
  private high!: High;
  private lead!: Lead;
  private learn!: (e: Enemy) => void;
  private guide?: GuideHandle;
  private unlocked = false;
  private marked = '';
  private winding = -1;
  private homeFor = 0;
  private ride!: ReturnType<typeof rideIn>;
  private music?: CueId;
  constructor(private g: Game) {}

  private has(id: string) { return this.g.flags.has(id); }
  private get r() { return Math.hypot(this.g.player.pos.x, this.g.player.pos.z); }
  private get bearing() { return L.bearing(this.g.player.pos.x, this.g.player.pos.z); }
  private get peace() { return this.has('commons_clear') && !this.has('crossed'); }
  private talk(group: string, script: readonly GuideLine[], valid?: () => boolean) {
    for (const { who, text, pause } of script) this.g.say(who, text, { priority: 'story', group, pause, valid, maxWait: 60 });
  }
  /** Has this group been said, or cut? */
  private told(group: string) { return !this.g.dialogue.pending(group); }

  init() {
    const g = this.g;
    this.learn = guides(g, GROUNDS);
    // The wide ways out of receiving: nothing behind them but the dark.
    const ways: [[L.Point, L.Point], number][] = [[[P(29.35, 33), P(29.35, 40)], 0], [[P(46.6, 42.6), P(51.6, 42.6)], L.RECEIVING.dock]];
    const black = new MeshBasicMaterial({ color: 0x030406 });
    for (const [[a, b], y] of ways) {
      const m = new Mesh(new BoxGeometry(Math.hypot(a[0] - b[0], a[1] - b[1]), 3.4, 0.06), black);
      m.position.set((a[0] + b[0]) / 2, y + 1.7, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      g.scene.add(m);
    }
    const open = { shut: false }, S = L.COMMONS.r;
    this.doors = {
      ways0: new Shutter(g, ways[0][0], 0, 3.4, open), ways1: new Shutter(g, ways[1][0], L.RECEIVING.dock, 3.4, open),
      cold: new Shutter(g, L.TO_COLD[0], 0, 4, open),
      mess: new Shutter(g, L.jambs(30, L.toCommons), 4, 4),
      arch: new Shutter(g, L.jambs(S, L.arch), 12, L.arch.h, { seconds: 2.6 }),
      service: new Shutter(g, L.jambs(S, L.serviceDoor), 20, L.serviceDoor.h, { seconds: 3, color: 0x6d7468 }),
    };
    this.rollers = { galley: new Roller(g, L.toGalley), pass: new Roller(g, L.pass), hatch: new Roller(g, L.hatch, { seconds: 1.8, color: 0x8d8f86 }), sports: new Roller(g, L.toSports) };
    this.sittings = new Sittings(g);
    this.truce = new Truce(g);
    this.morning = new Morning(g);
    this.high = new High(g, { service: this.doors.service, talk: (group, script, valid) => this.talk(group, script, valid), sweep: (where) => this.sweep(where) });
    this.lead = new Lead(g);
    this.ride = rideIn(g);
    // No robot follows you into your home, whatever you did in the street.
    const [a, b] = L.jambs(L.STREET.r1, L.homeDoor), mid = new Vector3((a[0] + b[0]) / 2, 13.5, (a[1] + b[1]) / 2);
    g.physics.addRobotBlock(mid, new Vector3(1.4, 1.5, 0.2), -Math.atan2(b[1] - a[1], b[0] - a[0]));
  }
  start() {
    const g = this.g;
    for (const w of g.waves) {
      const cadence = { next: 0 };
      for (const e of w.stages.flat()) { e.hold = e.stowed = true; e.cadence = cadence; e.tellGap = 0.45; e.cooldown += (e.id % 3) * 0.5; }
    }
    // The two on your street are there before its shutter lifts.
    this.truce.stand('porter', at(39, 272, 12), at(40.6, 273, 12));
    this.truce.stand('attendant', at(39.2, 297, 12), at(37.3, 298, 12));
    g.player.yaw = g.level.startYaw; // the title has been swinging the view about
    this.skipTo(new URLSearchParams(typeof location === 'undefined' ? '' : location.search).get('at'));
  }
  onEnemySpawn(e: Enemy) { this.learn?.(e); }

  /** Where the level can be started, in order. */
  private stages(): Stage[] {
    const { done, beat } = settle(this.g), nothing = () => {};
    return [
      { id: 'cold', at: at(41, 44, 0), look: at(38, 60, -2), after: () => { beat('cold'); this.doors.cold.set(true, true); this.rollers.galley.set(false, true); } },
      { id: 'galley', at: at(34, 79, -4), look: at(30, 100, -4), after: () => { beat('galley'); this.rollers.pass.set(false, true); this.rollers.hatch.set(false, true); } },
      { id: 'dining', at: at(21, 110.5, -4), look: at(36, 138, -4), after: () => { beat('near', 'far'); this.sittings.open(true); this.rollers.sports.set(false, true); } },
      { id: 'sports', at: at(41.5, 235, -4), look: at(39, 270, -4), after: () => { beat('sports'); this.doors.mess.set(false, true); } },
      { id: 'commons', at: at(27.5, 323, 4), look: [0, 0, 0], after: () => { beat('commons'); this.doors.mess.set(true, true); done('arch_shown'); this.doors.arch.set(false, true); } },
      { id: 'street', at: at(25, 244.7, 12), look: at(37, 244.7, 12), after: nothing },
      { id: 'home', at: at(39, 306, 12), look: at(39, 316, 12), after: () => done('home_seen', 'bunk_done', 'briggs_done', 'key_said') },
      { id: 'doors', at: at(39, 311, 12), look: at(39, 300, 12), after: () => done('refused', 'service_shown', 'service_open') },
      { id: 'walls', at: at(25, 42, 20), look: at(28, 48, 20), begin: () => { this.doors.service.set(false, true); this.pair(); }, after: () => { done('crossed'); this.high.passed(); this.truce.clear(() => true); } },
      ...this.high.stages(),
    ];
  }
  /** `?level=habitation&at=home`: start at a later stage, for playtesting. */
  skipTo(stage: string | null) {
    const list = this.stages(), n = list.findIndex((s) => s.id === stage);
    if (n < 0) return;
    const g = this.g, { at: spot, look, begin } = list[n];
    settle(g).done('arrived', 'greeted'); this.ride.skip();
    for (const s of list.slice(0, n)) s.after();
    begin?.();
    g.checkpoint.pos.copy(v(spot)); g.checkpoint.yaw = facing([spot[0], spot[2]], [look[0], look[2]]);
    g.player.teleport(g.checkpoint.pos, g.checkpoint.yaw);
  }

  // ------------------------------------------------------------------ rules
  hostilitiesHeld() { return !!this.guide && this.guide.state !== 'ended'; }
  squadsHeld() { return true; }
  checkpointAllowed(zone: Zone) {
    // Keep the crossing saved if the player doubles back to the street.
    // High owns the later checkpoints.
    if (this.has('crossed')) return this.high.checkpointAllowed(zone);
    if (zone.id === 'commons') return !this.has('commons_clear');
    if (zone.id === 'walls') return false; // the yellow line saves, not the doorway
    return true;
  }
  musicCue(): CueId {
    const f = (id: string) => this.has(id);
    return f('crossed') ? this.high.cue() : f('commons_clear') ? 'aftermath' : FIGHTS.some(([live, clear]) => f(live) && !f(clear)) ? 'hydro_battle' : 'hydro';
  }
  onEmit(id: string) {
    if (this.high.onEmit(id) === false) return false;
    if (id === 'commons_clear') this.g.after(1, () => this.showArch());
    return undefined;
  }

  // ------------------------------------------------------------------ the beats
  /** Force didn't work, so she tries home: the view goes to the shutter as it lifts, and morning comes up behind it. */
  private showArch() {
    const g = this.g;
    // A restart can start this shot before the original one-second delay expires.
    if (this.has('arch_shown') || g.player.dead || this.guide?.id === 'arch') return;
    const light = () => { g.flags.add('arch_shown'); this.doors.arch.set(false); this.morning.set('home'); };
    let shown = Infinity;
    this.guide = g.guided(at(28.6, 244.75, 14), [], {
      id: 'arch', hold: 4.6, breakOnDamage: false,
      camera: () => crane({ eye: v(at(20, 257, 15.6)), at: v(at(29, 244.9, 14.2)) }, { eye: v(at(21.5, 250, 14.3)), at: v(at(33, 245.6, 13.9)) }, Math.max(0, g.time.now - shown), 4.6),
      onStart: () => { shown = g.time.now; g.after(0.9, light); },
      onEnd: () => { if (!this.has('arch_shown')) light(); },
    });
  }
  private bunk() {
    const g = this.g;
    this.guide = g.guided(bunkView, lines.bunk, { id: 'bunk', maxHold: 30, onEnd: (reason) => { if (reason === 'done' || reason === 'skipped') g.flags.add('bunk_done'); } });
  }
  /** The war room, in your head: the room you are standing in goes dark, and the words stay lit. */
  private recall(on: boolean) {
    const home = this.g.level.zones.find((z) => z.id === 'home')!;
    this.lit ??= home.exposure;
    home.exposure = on ? 0.05 : this.lit;
    if (this.g.zone === home) this.g.zoneAtmosphere();
  }
  private lit?: number;
  /** His message, in your helmet, and the memory it brings up: the room falls away while you hear it. */
  private briggs() {
    const g = this.g;
    const gaze = terminalScreen.clone(), to = terminalScreen.clone(), look = (p: Vector3) => () => { to.copy(p); };
    const cue = (line: GuideLine, onStart: () => void): GuideLine => ({ ...line, onStart });
    const [hello, tease, answer, back] = lines.briggs, [first, ...rest] = lines.memory, [still, coffee] = lines.after;
    // The eyes go where the words are: him, SPARK, him, nowhere at all, him, and the table they all sat at.
    const script = [hello, cue(tease, () => to.copy(g.spark.position)), answer, cue(back, look(terminalScreen)),
      cue(first, () => { this.recall(true); audio.setVacuum(0.6); audio.play('ears_ring', { volume: 0.4 }); g.fx.addTrauma(0.08); }), ...rest,
      cue(still, () => { this.recall(false); audio.setVacuum(0); }), cue(coffee, look(table))];
    this.guide = g.guided(() => gaze.lerp(to, 0.02), script, {
      id: 'briggs', maxHold: 120, breakOnDamage: false,
      onEnd: (reason) => {
        this.recall(false); audio.setVacuum(0);
        if (reason !== 'done' && reason !== 'skipped') return;
        g.flags.add('briggs_done');
        this.talk('bond', lines.bond); // queued now: the door is half a second away at a run
      },
    });
  }
  private refuse() {
    const g = this.g;
    this.guide = g.guided(coreDoors, lines.doors, {
      id: 'doors', maxHold: 60, breakOnDamage: false,
      onEnd: (reason) => {
        if (reason !== 'done' && reason !== 'skipped') return;
        g.flags.add('refused');
        this.talk('plan', lines.plan);
      },
    });
  }
  /** The two who stand at the service door, one each side. */
  private pair() {
    this.truce.stand('bulwark', at(26.4, 43.5, 20), at(26.9, 42.4, 20));
    this.truce.stand('porter', at(26.4, 54.6, 20), at(26.9, 56, 20));
  }
  /** Following SPARK is your refusal. Over the line, the morning goes out behind you and every robot turns. */
  private cross() {
    const g = this.g;
    g.checkpoint.pos.copy(v(at(36, 50, 20))); g.checkpoint.yaw = facing(P(36, 50), P(37, 62));
    this.morning.set('off');
    audio.play('power_drop', { pos: v(at(25, 48, 22)) }); audio.play('board_alert', { volume: 0.7 });
    g.fx.addTrauma(0.2);
    this.truce.clear((e) => Math.hypot(e.pos.x, e.pos.z) > 30 && e.pos.y < 17); // the street's; never the crews ahead
    this.truce.end();
    this.lead.stop();
    g.emit('crossed');
    this.high.crossed();
  }
  update(dt: number) {
    const g = this.g, p = g.player.pos, zone = g.zone?.id, r = this.r, b = this.bearing;
    if (this.unlocked) return;
    for (const d of [...Object.values(this.doors), ...Object.values(this.rollers)]) d.tick(dt);
    this.sittings.update(dt);
    this.ride.update(dt); this.morning.update(dt); this.high.tick(dt);
    if (this.high.leaving) return;
    this.score(); this.point();
    if (g.player.dead) return;
    const busy = this.guide && this.guide.state !== 'ended';

    // Waiting robots are put away (`hold` alone still hears gunfire through a wall) until their stage is called, or you shoot one.
    for (const w of g.waves) for (const e of w.stages.flat()) {
      // A shot through the serving hatch can kill its target before it alerts.
      if (w.def.id === 'near' && this.has('galley_clear') && !this.has('dining_live') && (e.dead || e.hp < e.maxHp || e.frozen > 0)) g.emit('dining_live');
      if (e.dead || !e.stowed) continue;
      if (e.hold && (e.alerted || e.hp < e.maxHp || e.frozen > 0) && e.canSee()) { e.hold = false; e.alert(); }
      if (!e.hold) e.stowed = false;
    }

    // The lift has stopped: the shutters slam, and she speaks.
    if (this.has('arrived') && !this.has('greeted')) {
      g.flags.add('greeted');
      g.after(0.7, () => { this.doors.ways0.set(true); g.after(0.35, () => this.doors.ways1.set(true)); });
      g.after(1.6, () => this.talk('arrival', lines.arrival));
    }
    // The mess deck: each room shows you the next once it is won.
    if (zone === 'cold' && b > 49.5) { g.emit('cold_live'); this.doors.cold.set(true); }
    if (zone === 'galley' && b > 79) g.emit('galley_live');
    if (zone === 'dining' && b > 114) g.emit('dining_live');
    if (zone === 'sports' && b > 239.5) g.emit('sports_live');
    this.rollers.galley.set(!this.has('cold_clear'));
    this.rollers.pass.set(!this.has('galley_clear')); this.rollers.hatch.set(!this.has('galley_clear'));
    // The divider doesn't wait for the last robot of the near half: you see the hall double while you are still moving.
    if (this.has('dining_live') && !this.has('divider_up') && this.left('near') <= 1) g.emit('divider_up');
    if (this.has('divider_up')) this.sittings.open();
    if (this.has('dining_clear') && this.has('near_clear')) this.rollers.sports.set(false);
    if (this.has('sports_clear') && !this.has('commons_live')) this.doors.mess.set(false);
    if (zone === 'commons' && r < 25.6 && !this.has('commons_live')) {
      this.doors.mess.set(true); this.sweep((e) => Math.hypot(e.pos.x, e.pos.z) > 29 && e.pos.y < 11); g.emit('commons_live');
    }

    // Home.
    if (this.peace && !busy) this.quiet(dt, zone, r, b);
    if (this.peace) this.truce.update(dt);
    // A dash fits under the moving shutter well before SPARK finishes winding.
    if (this.peace && (this.winding >= 0 || this.has('service_open')) && p.y > 19 && r > L.YELLOW_LINE && b > 44 && b < 60) {
      g.flags.add('service_open');
      this.cross();
    }

    if (this.has('crossed')) this.high.update();
  }

  /** How many of a fight's robots are still standing, the ones to come among them. */
  private left(id: string) { return this.g.waves.filter((w) => w.def.id === id).flatMap((w) => w.stages.flat()).filter((e) => !e.dead).length; }

  /** From the lit shutter to the yellow line. */
  private quiet(dt: number, zone: string | undefined, r: number, b: number) {
    const g = this.g, p = g.player.pos;
    if (this.has('arch_shown') && !this.has('briggs_done')) this.morning.set('home');
    if (zone === 'home' && !this.has('home_seen')) {
      g.flags.add('home_seen');
      g.after(0.7, () => this.talk('home', lines.home));
    }
    if (zone === 'home' && this.told('home')) {
      this.homeFor += dt;
      if (!this.has('bunk_done') && this.homeFor > 1 && (r > 48.6 || this.homeFor > 22)) return this.bunk();
      if (this.has('bunk_done') && !this.has('briggs_done') && p.distanceTo(terminalScreen.clone().setY(p.y)) < 3) return this.briggs();
    }
    if (!this.has('briggs_done')) return;
    this.morning.set('doors');
    // The key comes back to you walking, wherever you have got to by the time the talk is over.
    if (!this.has('key_said') && zone !== 'home' && this.told('bond')) { g.flags.add('key_said'); this.talk('key', lines.key); }
    if (!this.has('refused')) {
      if (zone !== 'home' && !this.lead.on) this.lead.follow(TO_DOORS);
      if (this.has('key_said') && this.told('key') && p.y > 19 && r < 13.5 && Math.abs(b - 30) < 40) { this.lead.stop(); this.refuse(); }
      return;
    }
    // "Not through there. Follow me." He winds the service door up by hand.
    if (!this.has('service_shown') && this.told('plan')) { g.flags.add('service_shown'); this.pair(); this.lead.follow(TO_SERVICE); }
    if (this.has('service_shown') && !this.has('service_open')) {
      if (this.winding < 0 && (this.lead.there || g.spark.position.distanceTo(v(at(27.4, 47.3, 21.9))) < 1)) { this.winding = 0; this.doors.service.set(false); }
      if (this.winding >= 0) {
        this.winding += dt;
        if (Math.random() < dt * 7) { const s = g.spark.position.clone(); g.fx.sparkBurst(s, new Vector3(0, -0.4, 0), 8, 0xffd8a0, 3); audio.play('gear_ratchet', { pos: s, volume: 0.8 }); }
        if (this.doors.service.travel > 0.95) { g.flags.add('service_open'); this.lead.follow([at(27.4, 47.3, 20), at(33, 48.7, 20), at(36.5, 54, 20), at(37, 62, 19)]); }
      }
    }
  }
  /** Robots on the far side of a door that has shut go home. */
  private sweep(where: (e: Enemy) => boolean) {
    const g = this.g;
    for (const w of g.waves) if (w.idx >= 0 && !w.done) for (const e of w.stages.flat()) if (!e.dead && where(e)) g.removeEnemy(e);
    for (const e of [...g.enemies]) if (!e.dead && e.alerted && where(e)) g.removeEnemy(e);
  }
  private score() {
    const cue = this.musicCue();
    if (cue !== this.music) { if (this.music) audio.setMusicCue(cue); this.music = cue; }
  }
  placeSpark(dt: number) { return this.lead.on && !this.has('crossed') && this.lead.tick(dt); }

  private next(): [string, Vector3] | null {
    const f = (id: string) => this.has(id);
    if (f('crossed')) return this.high.next();
    if (f('service_open')) return ['SERVICE DOOR', v(at(28.6, 48.65, 21.8))];
    if (f('briggs_done')) return f('refused') ? null : ['SEALED DOORS', v(coreDoors)];
    if (f('bunk_done')) return ['MESSAGE', terminalScreen.clone()];
    if (f('home_seen')) return null;
    if (f('arch_shown')) return ['HOME', this.r > 31 ? v(at(42, 316.75, 13.8)) : v(at(29, 244.75, 14))];
    if (f('commons_live')) return null;
    if (f('sports_clear')) return ['COMMONS', v(at(29.3, 323, 5.8))];
    if (f('dining_clear') && f('near_clear') && !f('sports_live')) return ['SPORTS HALL', v(at(41.5, 237, -2.2))];
    if (f('dining_live') && (!f('near_clear') || !f('dining_clear'))) {
      // The divider opens with one still standing. If the player goes straight
      // through, show the survivor behind them when the far crew is down.
      const live = this.g.waves.filter(w => w.def.id === 'near' || (f('divider_up') && w.def.id === 'far'))
        .flatMap(w => w.stages.flat()).filter(e => !e.dead);
      if (live.length === 1 && !live[0].stowed) return ['LAST ROBOT', live[0].chest.clone()];
    }
    if (f('galley_clear') && !f('dining_live')) return ['DINING HALL', v(at(21, 112, -2.2))];
    if (f('cold_clear') && !f('galley_live')) return ['GALLEY', v(at(34, 77, -2.2))];
    return null;
  }
  private point() {
    const next = this.next(), busy = this.hostilitiesHeld(), name = next && !busy ? next[0] + next[1].toArray().map(Math.round).join(',') : '';
    if (name === this.marked) return;
    this.marked = name;
    this.g.hud.objective(name ? next![1] : null, YELLOW, next?.[0] ?? '');
  }
  objective() {
    const f = (id: string) => this.has(id);
    return f('crossed') ? this.high.objective() : f('refused') ? 'Follow SPARK.'
      : f('briggs_done') ? 'Go to the sealed doors, out on the bridge.' : f('bunk_done') ? 'Play the message on the terminal.' : f('home_seen') ? 'Look around your home.'
      : f('commons_clear') ? 'Follow the light home.' : f('commons_live') ? 'Clear the commons.' : f('sports_clear') ? 'Go through to the commons.'
      : f('sports_live') ? 'Clear the sports hall.' : f('dining_clear') && f('near_clear') ? 'Go on through the sports hall.' : f('dining_live') ? 'Clear the dining hall.' : f('galley_clear') ? 'Go through to the dining hall.'
      : f('galley_live') ? 'Clear the galley.' : f('cold_live') ? 'Clear the cold store.' : 'Find a way through Habitation.';
  }

  onRespawn() {
    this.ride.skip();
    this.high.onRespawn();
    this.guide?.cancel(); this.guide = undefined;
    this.recall(false); audio.setVacuum(0);
    this.homeFor = 0;
    if (this.has('commons_clear') && !this.has('arch_shown')) this.showArch();
  }
  unlockTraversal() {
    this.unlocked = true; this.ride.skip();
    const were = [...Object.values(this.doors), ...Object.values(this.rollers), this.sittings.leaf].map((d) => [d, d.shut] as const);
    for (const [d] of were) d.set(false, true);
    const shut = this.high.unlock();
    return () => { this.unlocked = false; shut(); for (const [d, shut] of were) d.set(shut, true); };
  }
  dispose() { this.ride?.dispose(); audio.setVacuum(0); }
}

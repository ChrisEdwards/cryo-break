// Habitation, start to finish: two fights, the walk home under a truce, the refusal, and the way to the tram.
// What has happened is kept in the game's flags, so a restart at a checkpoint finds the level as you left it.
import { BoxGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three';
import { audio } from '../../audio';
import type { CueId } from '../../audio/score';
import type { Enemy } from '../../game/enemies';
import type { Game } from '../../game/game';
import { crane, type GuideHandle, type GuideLine } from '../../game/guided';
import type { Zone } from '../../game/level';
import type { LevelScript } from '../types';
import { facing } from './build';
import { guides } from './crews';
import * as L from './layout';
import { Lead } from './lead';
import { lines } from './lines';
import { rideIn } from './ride';
import { bunkView, Morning } from './morning';
import { Shutter } from './shutter';
import { Tram } from './tram';
import { Truce } from './truce';

const { at, along, P } = L;
const v = (p: readonly number[]) => new Vector3(p[0], p[1], p[2]);
const terminalScreen = v(at(46.6, 319.6, 13.2)), table = v(at(46.6, 314.8, 12.75)), coreDoors = at(6.3, 30, 22);
const YELLOW = '#ffb347';
/** Back out of your door, past the arch, up the ramp and round to the bridge. */
const TO_DOORS = [at(44, 316.7, 12), at(39, 316.7, 12), ...along(39, 312, 250, 12), at(37, 245, 12), at(25, 244.5, 12), at(18.9, 246, 12), ...along(18.9, 250, 335, 12, 20), at(20, 343, 20), ...along(25, 348, 388, 20), at(20, 390, 20), at(9.5, 388, 20)];
const TO_SERVICE = [at(9.5, 30, 20), at(21, 30, 20), at(25, 36, 20), at(27.4, 47.3, 20)];

export class Habitation implements LevelScript {
  readonly tracks: readonly CueId[] = ['aftermath', 'hydro', 'hydro_battle', 'forge_battle_2'];
  private doors!: Record<'ways0' | 'ways1' | 'dining' | 'mess' | 'arch' | 'service' | 'terminal', Shutter>;
  private truce!: Truce;
  private morning!: Morning;
  private tram!: Tram;
  private lead!: Lead;
  private learn!: (e: Enemy) => void;
  private guide?: GuideHandle;
  private calls: Mesh[] = [];
  private unlocked = false;
  private marked = '';
  private winding = -1;
  private boarding = -1;
  private fade = 0;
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
    const g = this.g, T = L.TERMINAL;
    this.learn = guides(g);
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
      dining: new Shutter(g, L.TO_DINING[0], 0, 4, open),
      mess: new Shutter(g, L.jambs(30, L.toCommons), 4, 4),
      arch: new Shutter(g, L.jambs(S, L.arch), 12, L.arch.h, { seconds: 2.6 }),
      service: new Shutter(g, L.jambs(S, L.serviceDoor), 20, L.serviceDoor.h, { seconds: 3, color: 0x6d7468 }),
      terminal: new Shutter(g, L.jambs(T.r, L.toTerminal), 28, 4, open),
    };
    this.truce = new Truce(g);
    this.morning = new Morning(g);
    this.tram = new Tram(g);
    this.lead = new Lead(g);
    this.ride = rideIn(g);
    // No robot follows you into your home, whatever you did in the street.
    const [a, b] = L.jambs(L.STREET.r1, L.homeDoor), mid = new Vector3((a[0] + b[0]) / 2, 13.5, (a[1] + b[1]) / 2);
    g.physics.addRobotBlock(mid, new Vector3(1.4, 1.5, 0.2), -Math.atan2(b[1] - a[1], b[0] - a[0]));
    // The tram's lights, going by beyond the fans.
    for (let i = 0; i < 3; i++) {
      const m = new Mesh(new BoxGeometry(3.4, 0.5, 0.05), new MeshStandardMaterial({ color: 0x1a120a, emissive: 0xffc680, emissiveIntensity: 0 }));
      const [x, , z] = L.chamberAt(33.2, 16.75, 0); m.position.set(x, 24 - i, z); m.rotation.y = 4 * Math.PI / 180;
      g.scene.add(m); this.calls.push(m);
    }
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

  /** `?level=habitation&at=home`: start at a later stage, for playtesting. */
  skipTo(stage: string | null) {
    const order = ['dining', 'commons', 'street', 'home', 'doors', 'walls', 'terminal', 'tram'], n = order.indexOf(stage ?? '');
    if (n < 0) return;
    const g = this.g, done = (...ids: string[]) => ids.forEach((id) => { g.flags.add(id); g.flags.add('ev:' + id); });
    const beat = (...ids: string[]) => { for (const w of g.waves) if (ids.includes(w.def.id)) { for (const e of w.stages.flat()) g.removeEnemy(e); w.idx = w.def.waves.length; w.done = true; done(w.def.trigger, w.def.onDone!); } };
    done('arrived', 'greeted'); this.ride.skip();
    if (n > 0) beat('dining');
    if (n > 1) { beat('commons'); done('arch_shown'); this.doors.arch.set(false, true); }
    if (n > 3) done('home_seen', 'bunk_done', 'briggs_done', 'key_said');
    if (n > 4) { done('refused', 'service_shown', 'service_open'); this.doors.service.set(n > 5, true); if (n === 5) this.pair(); }
    if (n > 5) { beat('walls_a', 'walls_b', 'walls_c'); this.truce.clear(() => true); done('tram_called'); }
    if (n > 6) { beat('term_floor', 'term_gallery', 'term_board'); this.doors.terminal.set(true, true); done('greeted_terminal'); this.tram.dock(); }
    const spot = [at(42.5, 47, 0), at(27.5, 118, 4), at(25, 244.7, 12), at(39, 306, 12), at(39, 311, 12), at(25, 42, 20), at(26.5, 165.5, 28), at(14, 354, 37)][n];
    const look = [at(43, 60, 0), [0, 0, 0], at(37, 244.7, 12), at(39, 316, 12), at(39, 300, 12), at(28, 48, 20), [0, 0, 0], [0, 0, 0]][n];
    g.checkpoint.pos.copy(v(spot)); g.checkpoint.yaw = facing([spot[0], spot[2]], [look[0], look[2]]);
    g.player.teleport(g.checkpoint.pos, g.checkpoint.yaw);
  }

  // ------------------------------------------------------------------ rules
  hostilitiesHeld() { return !!this.guide && this.guide.state !== 'ended'; }
  squadsHeld() { return true; }
  checkpointAllowed(zone: Zone) {
    // You can double back to the street before the shutter falls. A restart
    // closes it, so keep the yellow-line checkpoint until the terminal.
    if (this.has('crossed')) return zone.id === 'terminal';
    if (zone.id === 'commons') return !this.has('commons_clear');
    if (zone.id === 'walls') return false; // the yellow line saves, not the doorway
    return true;
  }
  musicCue(): CueId {
    const f = (id: string) => this.has(id);
    return f('terminal_in') ? 'forge_battle_2' : f('crossed') ? 'hydro_battle' : f('commons_clear') ? 'aftermath' : f('dining_live') && !f('dining_clear') || f('commons_live') ? 'hydro_battle' : 'hydro';
  }
  onEmit(id: string) {
    if (id === 'exit') {
      if (!this.has('tram_open') || this.tram.doors.travel < 0.9 || this.boarding >= 0) return false;
      this.board();
    }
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
    this.truce.clear((e) => Math.hypot(e.pos.x, e.pos.z) > 30);
    this.truce.end();
    this.lead.stop();
    g.emit('crossed');
    g.flags.add('tram_called');
  }
  private board() {
    const g = this.g;
    this.boarding = 0;
    // Restart during departure keeps you inside the moving cabin.
    g.checkpoint.pos.copy(g.player.pos).setY(L.TRAM.floor + 0.03);
    g.checkpoint.yaw = g.player.yaw;
    this.tram.doors.set(true);
    g.restraint.hold('exit', ['move', 'act']);
    g.stats.end = g.time.now;
  }

  update(dt: number) {
    const g = this.g, p = g.player.pos, zone = g.zone?.id, r = this.r, b = this.bearing;
    if (this.unlocked) return;
    for (const d of Object.values(this.doors)) d.tick(dt);
    this.ride.update(dt); this.tram.update(dt); this.morning.update(dt);
    if (this.boarding >= 0) return this.leave(dt);
    this.score(); this.point(); this.runTramLights();
    if (g.player.dead) return;
    const busy = this.guide && this.guide.state !== 'ended';

    // Waiting robots are put away (`hold` alone still hears gunfire through a wall) until their stage is called, or you shoot one.
    for (const w of g.waves) for (const e of w.stages.flat()) {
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
    // Dining: in, and the way back shuts once you are clear of it.
    if (zone === 'dining' && b > 49.5) { g.emit('dining_live'); this.doors.dining.set(true); }
    if (this.has('dining_clear') && !this.has('commons_live')) this.doors.mess.set(false);
    if (zone === 'commons' && r < 25.6 && !this.has('commons_live')) {
      this.doors.mess.set(true); this.sweep((e) => Math.hypot(e.pos.x, e.pos.z) > 29 && e.pos.y < 10); g.emit('commons_live');
    }

    // Home.
    if (this.peace && !busy) this.quiet(dt, zone, r, b);
    if (this.peace) this.truce.update(dt);
    // A dash fits under the moving shutter well before SPARK finishes winding.
    if (this.peace && (this.winding >= 0 || this.has('service_open')) && p.y > 19 && r > L.YELLOW_LINE && b > 44 && b < 60) {
      g.flags.add('service_open');
      this.cross();
    }

    // Behind the walls. Once you are well along, the door drops and nothing else comes from the commons.
    if (this.has('crossed')) {
      if (zone === 'walls' && b > 66) { g.emit('chamber'); }
      if (zone === 'walls' && b > 80 && b < 200) { this.doors.service.set(true); this.sweep((e) => Math.hypot(e.pos.x, e.pos.z) < 29 && e.pos.y < 26.5); }
      if (zone === 'walls' && b > 122) g.emit('climbing');
      if (zone === 'terminal' && r < 21.8 && !this.has('terminal_in')) {
        this.doors.terminal.set(true);
        this.sweep((e) => Math.hypot(e.pos.x, e.pos.z) > 24.5);
        g.emit('terminal_in');
        this.talk('terminal', lines.terminal);
      }
    }
    if (this.has('terminal_in')) {
      this.tram.call();
      if (p.y > 31.5 || this.has('term_floor_clear')) g.emit('gallery_live');
      if (p.y > 35.6 && !this.has('board_live')) {
        g.checkpoint.pos.copy(v(at(20.6, 244, 33))); g.checkpoint.yaw = facing(P(20.6, 244), P(15, 262));
        g.emit('board_live');
      }
      if (!this.has('tram_open') && this.tram.docked && this.has('term_floor_clear') && this.has('term_gallery_clear') && this.has('term_board_clear')) {
        g.flags.add('tram_open'); this.tram.doors.set(false);
      }
    }
  }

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
  private runTramLights() {
    const on = this.has('tram_called') && this.g.zone?.id === 'walls', t = this.g.time.now;
    this.calls.forEach((m, i) => { (m.material as MeshStandardMaterial).emissiveIntensity = on ? 4 : 0; m.position.y = 26 - ((t * 2.2 + i * 1.1) % 8); });
  }
  private score() {
    const cue = this.musicCue();
    if (cue !== this.music) { if (this.music) audio.setMusicCue(cue); this.music = cue; }
  }
  placeSpark(dt: number) { return this.lead.on && !this.has('crossed') && this.lead.tick(dt); }

  private next(): [string, Vector3] | null {
    const f = (id: string) => this.has(id);
    if (f('tram_open')) return ['TRAM', v([0, 38.6, 0])];
    if (f('terminal_in')) return f('board_live') ? null : ['BOARDING', v(at(14, 354, 38.4))];
    if (f('crossed')) return ['TERMINAL', v(at(27, 165.5, 29.8))];
    if (f('service_open')) return ['SERVICE DOOR', v(at(28.6, 48.65, 21.8))];
    if (f('briggs_done')) return f('refused') ? null : ['SEALED DOORS', v(coreDoors)];
    if (f('bunk_done')) return ['MESSAGE', terminalScreen.clone()];
    if (f('home_seen')) return null;
    if (f('arch_shown')) return ['HOME', this.r > 31 ? v(at(42, 316.75, 13.8)) : v(at(29, 244.75, 14))];
    if (f('dining_clear') && !f('commons_live')) return ['COMMONS', v(at(29.3, 118, 5.8))];
    return null;
  }
  private point() {
    const next = this.next(), busy = this.hostilitiesHeld(), name = next && !busy ? next[0] + Math.round(next[1].x) : '';
    if (name === this.marked) return;
    this.marked = name;
    this.g.hud.objective(name ? next![1] : null, YELLOW, next?.[0] ?? '');
  }
  objective() {
    const f = (id: string) => this.has(id);
    return f('tram_open') ? 'Board the tram.' : f('board_live') ? 'Hold the platform until the tram opens.' : f('terminal_in') ? 'Climb to the boarding platform.'
      : f('crossed') ? 'Get to the tram terminal through the service passages.' : f('refused') ? 'Follow SPARK.'
      : f('briggs_done') ? 'Go to the sealed doors, out on the bridge.' : f('bunk_done') ? 'Play the message on the terminal.' : f('home_seen') ? 'Look around your home.'
      : f('commons_clear') ? 'Follow the light home.' : f('commons_live') ? 'Clear the commons.' : f('dining_clear') ? 'Go through to the commons.'
      : f('dining_live') ? 'Clear the dining hall.' : 'Find a way through Habitation.';
  }

  private leave(dt: number) {
    const g = this.g;
    this.boarding += dt;
    if (this.boarding > 1.5 && this.tram.risen === 0 && !this.tram.gone) this.tram.leave();
    const up = this.tram.risen;
    if (up > 0) { const p = g.player.pos.clone(); p.y = L.TRAM.floor + 0.03 + up; g.player.teleport(p, g.player.yaw, g.player.pitch); }
    if (up > 15 && !g.finished) { this.fade += dt; g.hud.fade(Math.min(1, this.fade / 0.8)); if (this.fade > 1) g.finishLevel(); }
  }
  onRespawn() {
    this.ride.skip();
    if (this.boarding >= 0) this.g.player.teleport(this.g.checkpoint.pos.clone().setY(this.tram.height + 0.03), this.g.checkpoint.yaw);
    this.guide?.cancel(); this.guide = undefined;
    this.recall(false); audio.setVacuum(0);
    this.homeFor = 0;
    // The saved crossing is already on the far side.
    if (this.has('crossed') && !this.has('terminal_in')) this.doors.service.set(true, true);
    if (this.has('commons_clear') && !this.has('arch_shown')) this.showArch();
  }
  unlockTraversal() {
    this.unlocked = true; this.ride.skip();
    const were = Object.values(this.doors).map((d) => [d, d.shut] as const);
    for (const [d] of were) d.set(false, true);
    this.tram.doors.set(false, true);
    return () => { this.unlocked = false; for (const [d, shut] of were) d.set(shut, true); };
  }
  dispose() { this.ride?.dispose(); audio.setVacuum(0); }
}

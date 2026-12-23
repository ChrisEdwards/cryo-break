// The cold open (STORY.md Part 7, Level 1 beat 1; todo 3.a–3.e): you wake lying back in pod 2-07, held by the thaw.
//
//   Black. A heartbeat. The room fades in through the frost; the unit by your shoulder reads COOLANT FAULT, THAW IN
//   PROGRESS, LID RELEASE: LOCKED. The camera is yours (this is not a guided moment), but you can't move, jump, dash or
//   swing: the 'thaw' restraint holds move + act. Try anyway and the lap bar's lock takes your weight: the servo whines,
//   the capsule rattles in its mount, your breath catches, the unit flashes MOTION DETECTED · REMAIN STILL.
//   SPARK, then you (hoarse), then HALCYON (moved here: "Please remain still" lands while you can't move), then you, then
//   SPARK on the thaw fog. The thaw completes and SPARK explains the glass and wrench as the rams lift the capsule.
//   Your view rides from the vault ceiling down to the nave. Once the instructions finish, the lap bar drops away
//   and you can break the glass.
//
// Everything it changes is settled by its end (or by the level's restart), so nothing depends on the lines' timing.
import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { T } from '../../tuning';
import { POD } from './cryopod';
import { YourPod } from './yourpod';

type Phase = 'held' | 'rising' | 'free';
/** keys and buttons that mean "I'm trying to move" while the thaw holds you */
const TRY = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyF'];
const ease = (k: number) => k * k * k * (k * (k * 6 - 15) + 10); // smootherstep

export class ColdOpen {
  readonly pod: YourPod;
  phase: Phase = 'held';
  private t = 0;
  private riseT = -1;
  private lapReleaseAt = -1;
  private beatAt = 0;
  private strainCD = 0;
  private strains = 0;
  private promptT = 0;
  private linesQueued = false;
  private v = new THREE.Vector3();

  constructor(private g: Game) {
    this.pod = new YourPod(g);
  }

  /** the level starts: held lying back, the unit counting the thaw */
  start() {
    const g = this.g, s = this.pod.feed.s, c = this.g.stationHeat.t;
    // the clock starts now, not when the level loaded: the level runs behind the title screen, where no line may play
    this.phase = 'held'; this.t = 0; this.riseT = -1; this.beatAt = 0; this.strains = 0; this.strainCD = 0; this.promptT = 0; this.linesQueued = false;
    g.restraint.hold('thaw', ['move', 'act']);
    this.pod.tilt = POD.REST; this.pod.lapOpen = 0;
    g.player.pitch = -0.3; // eyes resting a little down the length of you: through the canopy, the vault's upper reaches
    s.phase = 'fault'; s.thaw = 0; s.restraintsReleased = false;
    s.log = [[c - 41, 'COOLANT LOOP B · PRESSURE LOSS'], [c - 40, 'CORE TEMP RISING · OUT OF BAND'], [c - 38, 'EMERGENCY THAW · INITIATED'], [c - 6, 'VASCULAR REWARM · STAGE 1']];
  }

  /** The failed loop has filled the bay with cold: while you lie there the ribs go away into it. It clears as the capsule lifts. */
  private haze(on: boolean) {
    const g = this.g, bay = g.level.zones.find((z) => z.id === 'A'); if (!bay || (g.zone && g.zone !== bay)) return;
    g.zoneAtmosphere(on ? { ...bay, fog: 0x515f84, fogDensity: 0.04 } : bay);
  }

  /** every frame (real seconds: the thaw doesn't care about slow-mo) */
  update(dt: number) {
    const g = this.g, s = this.pod.feed.s;
    if (!g.started) return; // behind the title: the pod lies still, nothing is said, no heartbeat
    this.t += dt;
    this.pod.update(dt);
    if (this.phase === 'held') {
      this.haze(true);
      // the heartbeat in the dark, slow at first and quickening as you warm
      const bpm = 34 + s.thaw * 40;
      if (this.t >= this.beatAt) { this.beatAt = this.t + 60 / bpm; audio.play('heartbeat', { volume: 0.85 * (1 - s.thaw * 0.55), bypass: true }); }
      // the thaw creeps toward done while the lines play; the last line ending completes it
      s.phase = this.t < 3 ? 'fault' : 'thaw';
      s.thaw = Math.min(0.96, s.thaw + dt / T.coldOpen.thawFor);
      this.lines();
      this.struggle(dt);
      if (this.linesQueued && this.t > T.coldOpen.minHeld && g.dialogue.pending('coldopen') === 0) this.complete();
    }
    if (this.phase === 'rising') this.rise(dt);
    if (this.promptT > 0 && (this.promptT -= dt) <= 0 && this.phase === 'held') g.hud.prompt('');
  }

  private lines() {
    if (this.linesQueued || this.t < T.coldOpen.firstLine) return;
    this.linesQueued = true;
    const g = this.g, o = { priority: 'story' as const, group: 'coldopen', maxWait: Infinity };
    g.say('spark', "Engineer? Engineer, can you hear me? Your pod's coolant has failed.", o);
    g.say('player', '…Yeah. I hear you.', { ...o, volume: 2.5 });
    g.say('halcyon', 'Pod two-oh-seven reports an unscheduled wake. Please remain still. A unit is coming to assist you.', o);
    g.say('player', "…Who's 'Engineer'?", { ...o, volume: 1.8 });
    g.say('spark', 'You are. Thaw fog — it scrambles the memory. It comes back, a piece at a time.', o);
  }

  /** trying to move while the thaw holds you: it reads as held, not broken */
  private struggle(dt: number) {
    const g = this.g, inp = g.input;
    this.strainCD -= dt;
    const tried = inp.firePressed || TRY.some((k) => inp.hit(k));
    if (!tried || this.strainCD > 0) return;
    this.strainCD = 0.4; this.strains++;
    const k = Math.min(1, 0.6 + this.strains * 0.1);
    this.pod.strain(k);
    this.pod.feed.s.strainAt = g.time.real;
    g.fx.addTrauma(0.1 + 0.05 * k);
    audio.play('restraint_strain', { pos: this.pod.point(this.v.set(0, 0.7, -0.5)) });
    if (this.strains % 2 === 1) audio.play('exhale', { volume: 0.55, pitch: 0.85, bypass: true });
    g.hud.prompt('RESTRAINED — THAW IN PROGRESS'); this.promptT = 1.6;
  }

  /** THAW COMPLETE: the chime, the readout, the rams take the capsule up */
  private complete() {
    const g = this.g, s = this.pod.feed.s;
    this.phase = 'rising'; this.riseT = 0;
    this.lapReleaseAt = -1;
    s.phase = 'complete'; s.thaw = 1; s.log.push([g.stationHeat.t, 'THAW COMPLETE · OCCUPANT STABLE']);
    audio.play('thaw_chime', { pos: this.pod.point(this.v.set(0.5, 1.1, -0.66)) });
    g.hud.prompt('');
    g.say('spark', 'Break the glass. Grab the wrench on your right. Click to swing. Hold to charge a thermal shock. It freezes whatever it hits.', { priority: 'story', group: 'coldopen' });
  }

  private rise(dt: number) {
    const g = this.g, R = T.coldOpen, prev = this.riseT, t = (this.riseT += dt), at = (x: number) => prev < x && t >= x;
    if (at(R.riseDelay)) {
      this.haze(false);
      audio.play('pod_hydraulic', { pos: this.pod.point(this.v.set(0, 0.3, 0.8)) });
      g.fx.addTrauma(0.18);
      // the capsule's vents dump the last of the cold as it moves
      for (const k of [-1, 1]) g.fx.frostCloud(this.pod.point(this.v.set(k * 0.7, 0.2, 0.1)), 1.4);
    }
    // up on the rams: smootherstep with a hydraulic overshoot that settles into the lock
    const u = Math.max(0, Math.min(1, (t - R.riseDelay) / R.riseFor));
    const settle = u >= 1 ? Math.exp(-(t - R.riseDelay - R.riseFor) * 7) * Math.sin((t - R.riseDelay - R.riseFor) * 22) * 0.012 : 0;
    this.pod.tilt = POD.REST * (1 - ease(u)) - settle;
    g.podWindow?.thaw(ease(Math.min(1, t / (R.riseDelay + R.riseFor + 1)))); // the canopy's frost thins as the capsule warms
    g.hud.setFrost(0.3 - 0.12 * ease(u));
    if (at(R.riseDelay + R.riseFor)) { audio.play('land_heavy', { pos: this.pod.point(this.v.set(0, 0, -0.6)), pitch: 0.7 }); audio.play('impact_metal', { volume: 0.6, pitch: 0.6, pos: this.pod.point(this.v) }); g.fx.addTrauma(0.3); this.pod.strain(0.5); this.pod.feed.s.log.push([g.stationHeat.t, 'CAPSULE UPRIGHT · LOCKED']); }
    // the lap bar lets go and swings down out of your way
    const earliestRelease = R.riseDelay + R.riseFor + R.releaseAfter;
    if (this.lapReleaseAt < 0 && t >= earliestRelease && g.dialogue.pending('coldopen') === 0) {
      this.lapReleaseAt = t;
      audio.play('restraint_release', { pos: this.pod.point(this.v.set(0, 0.7, -0.4)) });
      this.pod.feed.s.log.push([g.stationHeat.t, 'RESTRAINTS RELEASED']);
    }
    if (this.lapReleaseAt < 0) return;
    const releasedFor = t - this.lapReleaseAt;
    this.pod.lapOpen = ease(Math.min(1, releasedFor / 0.4));
    if (releasedFor >= 0.4) this.free();
  }

  /** control is yours: move, swing, break the glass */
  private free() {
    const g = this.g;
    this.phase = 'free'; this.pod.tilt = 0; this.haze(false);
    g.restraint.release('thaw'); g.flags.add('thawed');
    this.pod.feed.s.restraintsReleased = true;
    g.hud.setFrost(0.18);
    g.hud.prompt('STRIKE THE GLASS', 'CLICK');
  }

  /** the glass went: SEAL BREACH on the unit */
  broken() {
    const s = this.pod.feed.s;
    this.g.podWindow?.dispose();
    s.phase = 'breach'; s.glitch = 1; s.log.push([this.g.stationHeat.t, 'CANOPY BREACH · SEAL LOST']);
  }

  /** your view rides the capsule */
  camera(cam: THREE.PerspectiveCamera) { this.pod.camera(cam); }

  /** Back away from the canopy before it swings into the bay, then wait for the Engineer outside. */
  placeSpark() {
    const g = this.g, spark = g.spark;
    if (g.flags.has('awake')) return false;
    const retreat = this.phase === 'free' ? 1 : ease(Math.min(1, Math.max(0, this.riseT) / 1.25));
    spark.position.copy(this.pod.pivot.position);
    spark.position.x += 0.4 + 0.55 * retreat;
    spark.position.y += 2.05 - 0.55 * retreat + 0.045 * Math.sin(g.time.real * 2.4);
    spark.position.z -= 1.38 + 0.85 * retreat;
    // SPARK's lens faces −Z in his local frame.
    spark.lookAt(this.pod.eye(this.v).negate().addScaledVector(spark.position, 2));
    return true;
  }

  /** the pane holds until the thaw lets you go */
  glassAllowed() { return this.phase === 'free'; }

  /** SPARK's wrench instructions have played out (the lap bar only lets go once they have) */
  get instructed() { return this.phase === 'free' || this.lapReleaseAt >= 0; }

  /** settle at once (held Space, or a dev skip): upright, free */
  skip() { if (this.phase !== 'free') { this.g.dialogue.cut('coldopen'); this.pod.lapOpen = 1; this.pod.feed.s.phase = 'complete'; this.pod.feed.s.thaw = 1; this.free(); } }

  /** the unit's interference fades */
  tickGlitch(dt: number) { const s = this.pod.feed.s; s.glitch *= Math.exp(-dt * 3); if (s.glitch < 0.01) s.glitch = 0; }
}

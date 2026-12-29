import { arrival } from './quench-arrival';
import { story } from './story';
import { T } from '../../tuning';
import type { Crawler } from '../../game/crawler';
import { ring } from './pursuit';
import { CylinderGeometry, Mesh, Vector3 } from 'three';
import { audio } from '../../audio';
import type { CueId } from '../../audio/score';
import type { Game } from '../../game/game';
import type { Enemy } from '../../game/enemies';
import type { Titan } from '../../game/titan';
import { blockoutMaterial, checkerUV } from '../shared/blockout';
import { LoaderDock } from './titan-dock';
import { Shutter } from './shutter';
import { fitPipe, readyCrews } from './entry';
import { KEYS } from '../../game/keys';
import * as L from './layout';

export const approach = new Vector3(-75.425, -2.37, -63.721);
const yaw = -2.89;
export class Casting {
  titan?: Titan;
  private feed?: ReturnType<typeof arrival>;
  skipArrival() { this.feed?.skip(); }
  placeSpark() { return this.feed?.placeSpark() ?? false; }
  private scenes!: ReturnType<typeof story>;
  onEmit(id: string) {
    if (id === L.FREIGHT.signal && !this.g.flags.has('titan_dead')) return false;
    this.scenes?.event(id);
    if (id === 'bridge') this.bridge();
    // Whoever you left behind on the line stays behind the door. Nobody is waiting there when the loader comes for you.
    if (id === 'bay_clear') for (const w of this.g.waves) if (/^(hooks|cache)/.test(w.def.id)) for (const e of w.stages.flat()) this.g.removeEnemy(e);
  }
  onCard(card: string) { if (card === 'amber') this.g.emit('cache_open'); }
  musicCue(): CueId { return this.titan ? 'titan' : this.g.flags.has('titan_dead') ? 'aftermath' : this.battle ? 'forge_battle_2' : 'forge'; }
  /** The casting floor's own music, until its last couple of robots. Every other fight keeps the level's track. */
  private battle = false;
  private score() {
    const { flags } = this.g;
    const battle = !this.titan && flags.has('casting_live') && !flags.has('casting_clear')
      && this.g.waves.find(w => w.def.id === 'casting')!.stages.flat().filter(e => !e.dead).length > T.foundry.battleEnds;
    if (battle === this.battle) return;
    this.battle = battle;
    audio.setMusicCue(this.musicCue());
  }
  dispose() { this.scenes?.dispose(); }
  hostilitiesHeld() { return this.g.guide.active?.id === 'satellite'; }
  private gate!: Shutter;
  private issued!: Shutter;
  private lamps: ReturnType<Game['addLamp']>[] = [];
  private inside = false;
  /** over the pad up to the crane cab, which the Titan can't reach: no hiding there */
  private cap?: Mesh;
  private unlocked = false;
  private inbound = false;
  private readonly supplies: Game['pickups'][number][] = [];
  private gun?: Game['pickups'][number];
  private crawlers: Enemy[] = [];
  private guards = new Map<Enemy[], Enemy[]>();
  private waiting: Enemy[][] = [];
  /** In the cradles: they sit tight, even with you beside them, until the plate drops or you hit one. */
  private lurking?: Enemy[];
  private tried = 0;
  private unfolding = 0;
  private firstIce = false;
  private marked = '';
  private dispatch!: Shutter;
  private blue!: Shutter;
  private amber!: Shutter;
  private bayLeaf!: Shutter;
  private dock!: LoaderDock;
  private mouth!: Shutter;
  private get shutters() { return [this.gate, this.issued, this.dispatch, this.blue, this.amber, this.mouth, this.bayLeaf]; }
  constructor(private g: Game) {}
  init() {
    const g = this.g;
    this.scenes = story(g);
    this.gate = new Shutter(g, L.gate, 12, 0, 'freight', T.foundry.gateOpen);
    this.dispatch = new Shutter(g, L.exit, 4, -3, 'service');
    this.blue = new Shutter(g, L.blue, 5, 0, 'blue');
    this.amber = new Shutter(g, L.bayEntry, 7, -3, 'amber');
    this.dock = g.level.live.map(l => l.object).find((o): o is LoaderDock => o instanceof LoaderDock)!;
    this.bayLeaf = new Shutter(g, L.loader, 10, 0, 'service', 2.4);
    this.bayLeaf.set(false, true);
    this.mouth = new Shutter(g, L.returning, 4, 0, 'service');
    this.issued = new Shutter(g, L.issue, 4, 0, 'service');
    this.cap = new Mesh(checkerUV(new CylinderGeometry(1.34, 1.34, 0.2, 24)), g.mats[blockoutMaterial('interactive')]);
    this.cap.position.set(...L.cabPad[0]).y += 0.1;
    g.scene.add(this.cap);
    this.lock(false);
  }
  start() {
    fitPipe(this.g);
    readyCrews(this.g);
    // A lap can pass both reserves. Keep the far deck and booth back while the opening crew fights.
    this.guards.clear();
    for (const { def, stages } of this.g.waves) {
      if (def.id === 'casting') this.guards.set(stages[2], stages[0]);
      if (def.id === 'gallery' || def.id === 'channel') this.guards.set(stages[1], stages[0]);
      if (def.id === 'channel') this.guards.set(stages[2], stages[1]);
    }
    this.waiting = this.g.waves.flatMap(w => /^(casting|ambush)$/.test(w.def.id) ? w.stages : w.stages.slice(1));
    this.lurking = this.g.waves.find(w => w.def.id === 'ambush')!.stages[0];
    this.crawlers = L.firstFreeze.map((at, i) => {
      const crawler = this.g.spawnEnemy('crawler', new Vector3(...at), false, undefined, false);
      crawler.stowed = true;
      crawler.attackInterval = T.foundry.attackInterval;
      crawler.cooldown = 3 + i * 3;
      return crawler;
    });
    (this.crawlers[0] as Crawler).unfolding = true;
    this.waiting.push(this.crawlers.slice(1));
    // The teaching pair can chase you onto the ring. Keep the demonstration playable there too.
    const floor = this.g.waves.find(w => w.def.id === 'casting')!;
    this.guards.set(floor.stages[0], this.crawlers);
    this.guards.set(floor.stages[1], this.crawlers);
    const shortcut = new URLSearchParams(location.search).has('titan');
    this.feed = arrival(this.g, shortcut);
    if (shortcut) {
      this.shortcut();
    }
  }
  shortcut() {
    this.g.player.teleport(approach, yaw);
    for (const e of [...this.g.enemies]) this.g.removeEnemy(e);
    this.g.cards.add('cyan'); this.g.cards.add('amber');
    this.g.flags.add('casting_clear'); this.g.flags.add('bay_clear');
    this.mouth.set(false, true); this.dispatch.set(false, true);
    // what you would be carrying by now
    this.g.weapons.owned.add('quench');
    this.g.weapons.coolant = this.g.weapons.maxCoolant;
    this.inbound = true;
    this.checkpoint();
  }
  /** The gun is put in your hands as you go under the arch, and again on the casting floor if you got there without it. */
  private issue(dt: number) {
    const g = this.g,
      w = g.weapons,
      p = g.player.pos;
    if (!w.owned.has('quench')) {
      if (!this.gun) {
        g.addPickup('quench', new Vector3(...L.arch), 0, false);
        this.gun = g.pickups.at(-1)!;
      }
      const past = (g.zone?.id === 'crib' && p.z < L.arch[2] + 0.8) || g.zone?.id === 'cast';
      if (!past) return;
      g.collectPickup(this.gun);
    }
    if (this.gun) {
      this.gun.taken = true;
      this.gun.mesh.removeFromParent();
      g.pickups = g.pickups.filter((x) => x !== this.gun);
      this.gun = undefined;
      g.hud.toast('FIRE TO FREEZE  ·  THEN SWITCH AND SHATTER', 4);
      if (this.inbound || this.titan) return; // the Titan is lesson enough

      g.emit('quench_issued');
      this.tried = 1;
      g.addPickup('coolant', new Vector3(...L.refill), 5, false);
    }
    const first = this.crawlers[0];
    if (this.tried === 1 && first?.stowed && !first.dead) {
      this.unfolding += dt;
      first.readiness = Math.min(1, this.unfolding / 4);
      if (first.readiness >= 1 || first.frozen > 0) {
        first.stowed = false;
        (first as Crawler).unfolding = false;
        first.alert();
      }
    }
    if (!this.firstIce && this.crawlers.some(e => e.frozen > 0)) {
      g.hud.toast('FROZEN  ·  2 PULSE OR 3 SCATTER TO SHATTER', 3);
      this.firstIce = true;
    }
    if (this.tried === 1 && (first.dead || this.unfolding >= 4 || !first.stowed)) {
      this.tried = 2;
      this.wake(this.crawlers.slice(1));
    }
  }
  roster() {
    return this.tried === 2 ? this.crawlers.filter(e => !e.dead) : null;
  }
  private wake(crew: Enemy[]) {
    for (const e of crew) if (!e.dead) {
      e.stowed = e.hold = false;
      e.release();
      e.alert();
    }
  }
  /** The plate drops on its cells, then the crates bang on both sides: that is the warning. They come out one after another. */
  private bridge() {
    const g = this.g, crew = this.lurking!;
    this.waiting = this.waiting.filter(c => c !== crew); // one waking would wake the rest
    audio.play('gate_stop', { pos: g.player.pos, volume: 0.6, pitch: 1.25 });
    g.fx.addTrauma(0.18);
    crew.forEach((e, i) => g.after(0.4 + i * 0.16, () => {
      if (!e.dead) audio.play('gate_bolt', { pos: e.chest, volume: 0.9, pitch: 1.1 - i * 0.12 });
    }));
    // One at a time, then the wave itself: it would let all three go at once.
    crew.forEach((e, i) => g.after(T.foundry.bridgeTell + i * T.foundry.bridgeGap, () => { if (e.stowed) this.wake([e]); }));
    g.after(T.foundry.bridgeTell + crew.length * T.foundry.bridgeGap, () => g.emit('bridge_live'));
  }
  /** The first crew works on under the pipe until SPARK has had time to point at it, or you start something. */
  private pipeCrew(dt: number) {
    const g = this.g;
    if (!g.flags.has('pipe_seen') || g.flags.has('channel_live')) return;
    if (this.scenes.told('pipe')) this.pipeTold += dt;
    const crew = g.waves.find(w => w.def.id === 'channel')!.stages[0];
    const near = crew.some(e => !e.dead && e.pos.distanceTo(g.player.pos) < T.foundry.pipeNear);
    if (near || this.pipeTold > T.foundry.pipeGrace || g.flags.has('pipe_burst') || crew.some(e => e.dead || e.hp < e.maxHp || e.frozen > 0 || e.frost > 0)) g.emit('channel_live');
  }
  private pipeTold = 0;
  private checkCrews() {
    const g = this.g;
    for (let i = this.waiting.length - 1; i >= 0; i--) {
      const crew = this.waiting[i];
      if (crew.some(e => e.dead || !e.stowed || e.hp < e.maxHp || e.frozen > 0 || e.frost > 0 ||
        (crew !== this.lurking && !this.guards.get(crew)?.some(member => !member.dead) && e.pos.distanceTo(g.player.pos) < 8 && e.canSee()))) {
        this.wake(crew);
        this.waiting.splice(i, 1);
      }
    }
  }
  onWaveStage(id: string, stage: number) {
    const units = this.g.waves.find(w => w.def.id === id)?.stages[stage - 1] ?? [];
    for (const e of units) {
      e.stowed = false;
      // Lower lane: kick the carrier inward so the drop clears the rim.
      if (id.startsWith('hooks') && e.type === 'crawler' && !e.dead && (e as Crawler).air && this.g.player.pos.y < 0) {
        e.vel.set(-50 - e.pos.x, 0, -58 - e.pos.z).setLength(T.foundry.hookDrift);
      }
    }
  }
  private checkpoint() {
    this.g.checkpoint.pos.copy(approach);
    this.g.checkpoint.yaw = yaw;
  }
  checkpointAllowed() {
    return !this.titan && !this.inbound;
  }
  private lock(closed: boolean) {
    this.inside = closed;
    this.issued.set(closed);
    this.gates();
    if (this.cap) this.cap.visible = closed;
    const [from] = L.cabPad, { level } = this.g;
    level.lifts = [...level.lifts.filter((l) => l.from !== from), ...(closed ? [] : [{ from, to: L.cabPad[1] }])];
  }
  /** The two card doors open as you come up to them and shut behind you, like every other card door. The rest follow the story. */
  private gates() {
    const { flags, cards } = this.g, F = T.foundry;
    const blue = cards.has('cyan') && flags.has('casting_clear') && !this.inside;
    this.blue.set(!this.unlocked && !(blue && this.blue.near(F.doorNear)));
    if (!blue && !this.inside && !this.unlocked) this.blue.refuse(() => this.remaining(), cards.has('cyan') ? undefined : 'cyan');
    // From inside the bay it lets go of you at once: nothing follows you in to the satellite.
    this.amber.set(!this.unlocked && !(cards.has('amber') && this.amber.near(this.g.zone?.id === 'last' ? F.doorBehind : F.doorNear)));
    if (!cards.has('amber') && !this.unlocked) this.amber.refuse(() => '', 'amber');
    this.dispatch.set(!this.unlocked && !flags.has('bay_clear'));
    const returning = this.inbound || !!this.titan || flags.has('titan_dead');
    const close = !this.unlocked && !returning && (this.dock.closed || this.g.zone?.id === 'cast' || flags.has('casting_live'));
    if (returning && this.dock.closed) { this.dock.pose(0, 0); this.dock.closed = false; }
    this.bayLeaf.set(close, (close && !this.bayLeaf.shut && this.g.zone?.id === 'cast') || (returning && this.bayLeaf.shut));
    this.mouth.set(!this.unlocked && (this.inside || !(this.inbound || flags.has('titan_dead'))));
  }
  private remaining() {
    const left = [...this.crawlers, ...this.g.waves.find(w => w.def.id === 'casting')!.stages.flat()].filter(e => !e.dead).length;
    return `SEALED — ${left} ROBOT${left === 1 ? '' : 'S'} LEFT ON THE FLOOR`;
  }
  unlockTraversal() {
    this.unlocked = true;
    this.lock(false);
    for (const door of this.shutters) door.set(false, true); // nothing ticks them while the walks run
    return () => {
      this.unlocked = false;
      this.gates();
      this.gate.set(!this.g.flags.has('titan_dead'), true);
    };
  }
  private deploy() {
    const g = this.g;
    this.crawlers.length = 0;
    this.tried = 3;
    const t = (this.titan = g.spawnEnemy('titan', new Vector3(-57, 0.06, -67), true, undefined, false) as Titan);
    t.casting = ring;
    t.hp = t.maxHp = Math.round(t.maxHp * 3.2);
    g.hud.boss('FOUNDRY TITAN', 'HX-8 HEAVY LOADER');
    if (!this.lamps.length) {
      this.lamps = t.rig.lights.map(() =>
        g.addLamp({
          pos: [-57, 7, -67],
          color: 0xffb95c,
          intensity: 200,
          dist: 32,
          spot: { dir: [0, -0.35, 1], angle: 0.36, len: 22 },
        }),
      );
      g.refreshLights();
    }
    this.scenes.notice();
    t.mode = 'enter';
    t.yaw = Math.PI;
    t.root.rotation.y = t.yaw;
    t.motor.settle();
    audio.play('titan_horn', { pos: t.chest });
    audio.setMusicCue('titan');
    g.fx.addTrauma(0.42);
    for (const { kind, amount, at } of L.stores) {
      g.addPickup(kind, new Vector3(...at).setY(at[1] + 0.8), amount, false);
      this.supplies.push(g.pickups.at(-1)!);
    }
  }
  /** On the casting floor, with its fight over, the way on is marked: the repair line, and later the lift. */
  private point() {
    const { g } = this, here = g.zone?.id === 'cast';
    const mark = !here ? '' : g.flags.has('titan_dead') ? 'FREIGHT LIFT' : g.flags.has('casting_clear') && !this.inbound ? 'REPAIR LINE' : '';
    if (mark === this.marked) return;
    this.marked = mark;
    if (mark === 'FREIGHT LIFT') g.hud.objective(this.gate.middle.clone().setY(2.5), KEYS.amber.css, mark);
    else g.hud.objective(mark ? new Vector3(-88, 2, -30) : null, KEYS.cyan.css, mark);
  }
  update(dt = 0) {
    const g = this.g,
      p = g.player.pos;
    if (this.unlocked || g.player.dead) return;
    this.feed?.tick(dt);
    this.scenes.tick(dt, this.titan);
    this.gates();
    for (const door of this.shutters) door.tick(dt);
    this.point();
    if (g.flags.has('titan_dead')) return;
    this.score();
    this.pipeCrew(dt);
    this.checkCrews();
    this.issue(dt);
    if (this.tried === 2 && this.crawlers.every(e => e.dead)) {
      this.tried = 3;
      g.emit('casting_live');
    }
    if (g.zone?.id === 'repair') {
      if (p.z < -37) g.emit('drop0');
      if (p.z < -62) g.emit('drop1');
    }
    if (!this.inbound && g.cards.has('amber') && g.zone?.id === 'tunnel' && p.z < -62 && p.x < -69) {
      this.inbound = true;
      this.checkpoint();
    }
    if (!this.titan && this.inbound && p.x < -68 && p.x > -80 && p.z >= -60 && p.z < -53 && p.y < 3) this.deploy();
    if (!this.titan) return;
    const t = this.titan;
    t.rig.lights.forEach((light, i) => {
      const lamp = this.lamps[i];
      light.lens.getWorldPosition(lamp.pos);
      lamp.def.pos = lamp.pos.toArray();
      lamp.zone = 'cast';
      lamp.def.spot!.dir = light.pivot.getWorldDirection(new Vector3()).negate().toArray();
      lamp.def.intensity = t.mode.endsWith('Wind') ? 480 : 130;
      lamp.on = t.frozen <= 0;
    });
    if (!this.inside && g.zone?.id === 'cast' && (p.x + 74.21) * 0.56 + (p.z + 56.3) * 0.83 > 0.72) {
      this.lock(true);
      // The door is down behind you. Whoever is still in the tunnel stays there.
      for (const e of this.lurking ?? []) if (!e.dead && e.pos.z < -57 && e.pos.y < 0) g.removeEnemy(e);
    }
  }
  onRespawn() {
    this.feed?.skip();
    this.scenes.reset();
    if (!this.titan) return;
    const g = this.g;
    g.hud.boss('', '', true);
    this.lamps.forEach((l) => (l.on = false));
    g.removeEnemy(this.titan);
    this.titan = undefined;
    this.lock(false);
    for (const s of this.supplies) {
      s.taken = true;
      s.mesh.removeFromParent();
    }
    g.pickups = g.pickups.filter((p) => !this.supplies.includes(p));
    this.supplies.length = 0;
    g.weapons.cells = 120;
    g.weapons.lanceAmmo = 6;
    g.weapons.coolant = g.weapons.maxCoolant;
    g.weapons.quench.clear();
    g.weapons.heat = g.weapons.overheated = 0;
  }
  onEnemyDeath(e: Enemy) {
    if (e !== this.titan) return;
    const g = this.g;
    this.titan = undefined;
    g.hud.boss('');
    this.lamps.forEach((l) => (l.on = false));
    g.fx.explosion(e.chest, 0x9fe8ff, 6);
    g.fx.addTrauma(0.8);
    this.inbound = false;
    g.emit('titan_dead');
    this.gate.set(false);
    this.lock(false);
    g.checkpoint.pos.set(-44, 0.08, -55);
    g.checkpoint.yaw = -0.9;
    audio.setMusicCue('aftermath');
    g.hud.toast('FREIGHT LIFT  ·  UNLOCKED', 3);
  }
  objective() {
    return this.g.flags.has('titan_dead')
      ? 'Board the freight lift and press the green button.'
      : this.titan
        ? 'Destroy the Titan to open the lift.'
        : !this.g.cards.has('cyan')
          ? 'Take the blue card from the crane booth in the ingot gallery.'
          : !this.g.flags.has('casting_clear') ? 'Clear the casting floor to open the blue door.'
          : !this.g.cards.has('amber') ? 'Find the amber card on the repair line, beyond the blue door.'
          : !this.g.flags.has('bay_clear') ? 'Go through the amber door at the end of the repair line.'
          : 'Return through the dispatch tunnel.';
  }
}

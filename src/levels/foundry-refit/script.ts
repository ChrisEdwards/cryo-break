import { ARC } from './crane-wreck';
import { workLamps } from './crane-walk';
import { arrival } from './quench-arrival';
import { story } from './story';
import { T } from '../../tuning';
import type { Crawler } from '../../game/crawler';
import { ring } from './pursuit';
import { Vector3 } from 'three';
import { audio } from '../../audio';
import type { CueId } from '../../audio/score';
import type { Game } from '../../game/game';
import type { Enemy } from '../../game/enemies';
import type { Titan } from '../../game/titan';
import { LoaderDock } from './titan-dock';
import { Shutter } from './shutter';
import { fitPipe, readyCrews } from './entry';
import { KEYS } from '../../game/keys';
import * as L from './layout';

export const approach = new Vector3(-75.425, -2.37, -63.721);
const yaw = -2.89;
// The freight shortcut belongs to preview reloads. Campaign Continue always restores the saved entry gear.
const preview = typeof window !== 'undefined' && new URLSearchParams(location.search).has('level');
let resume = preview && (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type === 'reload'
  ? history.state?.foundryFreight : undefined;
function saveFreight(stage?: 'open'|'jammed') {
  if (preview) history.replaceState({...history.state,foundryFreight:stage},'');
}
export class Casting {
  titan?: Titan;
  private feed?: ReturnType<typeof arrival>;
  skipArrival() { this.feed?.skip(); }
  placeSpark() { return this.feed?.placeSpark() ?? false; }
  private scenes!: ReturnType<typeof story>;
  onEmit(id: string) {
    if (id === L.FREIGHT.signal && !this.g.flags.has('titan_dead')) return false;
    if (id === 'freight_open') {
      if (!this.g.flags.has('casting_clear') || this.g.flags.has('freight_jammed') || this.titan) return false;
      this.freightCheckpoint(false);
      saveFreight('open');
    }
    if (id === 'freight_jammed') {
      this.freightCheckpoint(true);
      saveFreight('jammed');
      this.blue.jam();
      this.g.director.recallZones(['gallery', 'cast']);
    }
    if (id === 'bay_clear') this.g.director.recallZones(['repair']);
    this.scenes?.event(id);
    if (id === 'bridge') this.bridge();
    // Whoever you left behind on the line stays behind the door. Nobody is waiting there when the loader comes for you.
    if (id === 'bay_clear') for (const w of this.g.waves) if (/^(hooks|cache)/.test(w.def.id)) for (const e of w.stages.flat()) this.g.removeEnemy(e);
  }
  onCard(card: string) { if (card === 'amber') this.g.emit('cache_open'); }
  readonly tracks: readonly CueId[] = ['forge', 'forge_battle_2', 'titan', 'aftermath'];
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
  squadsHeld() {
    const { zone, director, player, flags, guide } = this.g;
    if (!zone || !director.ports.some(p => p.def.zones?.includes(zone.id))) return true;
    if (guide.active?.id === 'satellite' || guide.active?.id === 'freight-door' || this.scenes.doorHeld()) return true;
    if (zone.id === 'cast' && (!flags.has('casting_live') || L.onCrane(player.pos))) return true;
    return flags.has('titan_dead') || (this.inbound && !T.foundry.titanSquads);
  }
  private gate!: Shutter;
  private issued!: Shutter;
  private lamps: ReturnType<Game['addLamp']>[] = [];
  private inside = false;
  private steps!: Shutter;
  private workLights: ReturnType<Game['addLamp']>[] = [];
  private spill?: ReturnType<Game['addLamp']>;
  private arcDelay = 2 + Math.random()*4;
  private stairLight?: ReturnType<Game['addLamp']>;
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
  private get shutters() { return [this.gate, this.issued, this.dispatch, this.steps, this.blue, this.amber, this.mouth, this.bayLeaf]; }
  constructor(private g: Game) {}
  init() {
    const g = this.g;
    this.scenes = story(g);
    // A fourth unit on Ironclad would rule out every vent and both heavy gate squads.
    if (g.director.core) g.director.core.extra = Math.min(0, g.director.core.extra);
    this.gate = new Shutter(g, L.gate, 12, 0, 'freight', T.foundry.gateOpen);
    this.dispatch = new Shutter(g, L.exit, 4, -3, 'service');
    this.blue = new Shutter(g, L.blue, 5, 0, 'roller', T.foundry.freightOpen);
    this.steps = new Shutter(g, L.stairGate, 3.4, 2, 'bars');
    this.amber = new Shutter(g, L.bayEntry, 7, -3, 'amber');
    this.dock = g.level.live.map(l => l.object).find((o): o is LoaderDock => o instanceof LoaderDock)!;
    this.bayLeaf = new Shutter(g, L.loader, 10, 0, 'service', 2.4);
    this.bayLeaf.set(false, true);
    this.mouth = new Shutter(g, L.returning, 4, 0, 'service');
    this.issued = new Shutter(g, L.issue, 4, 0, 'service');
    this.lock(false);
    if (!g.weapons.owned.has('quench')) this.layOut();
  }
  /** The gun on its cradle. Laid out with the level, so that its shaders are ready when the crib comes into view. */
  private layOut() {
    const g = this.g;
    g.addPickup('quench', new Vector3(...L.arch), 0, false);
    this.gun = g.pickups.at(-1)!;
  }
  private clearCradle() {
    const g = this.g, gun = this.gun;
    if (!gun) return;
    gun.taken = true;
    gun.mesh.removeFromParent();
    g.pickups = g.pickups.filter((x) => x !== gun);
    this.gun = undefined;
  }
  start() {
    this.workLights = workLamps.map(([x,y,z])=>this.g.addLamp({pos:[x,y+0.46,z],color:0xffbc76,intensity:y>18?3.4:14,dist:7}));
    this.spill = this.g.addLamp({
      pos: [-91,3.7,-30], color: 0xfff9ec, intensity: 0, dist: 22,
      spot: {dir:[1,-0.53,0],angle:0.54,len:20,beam:0},
    });
    this.stairLight = this.g.addLamp({pos:L.stairPoint(-7.3,5.4,1),color:0xffac54,intensity:60,dist:8});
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
    const stage = resume;
    resume = undefined;
    this.feed = arrival(this.g, shortcut || !!stage);
    if (!shortcut && (stage === 'jammed' || stage === 'open')) {
      const g = this.g, jammed = stage === 'jammed';
      for (const w of g.waves) if (['channel','gallery','casting'].includes(w.def.id))
        for (const e of w.stages.flat()) g.removeEnemy(e);
      for (const e of this.crawlers) g.removeEnemy(e);
      for (const id of ['casting_clear','freight_open','quench_issued','loader_seen','in_gallery','channel_clear','gallery_clear',...(jammed ? ['freight_jammed'] : [])]) {
        g.flags.add(id); g.flags.add('ev:'+id);
      }
      g.weapons.owned.add('quench');
      g.weapons.coolant = g.weapons.maxCoolant;
      this.freightCheckpoint(jammed);
      g.player.teleport(g.checkpoint.pos,g.checkpoint.yaw);
      this.blue.set(jammed,true);
      if (jammed) this.blue.jam();
      this.steps.set(false,true);
    } else saveFreight();
    if (shortcut) {
      this.shortcut();
    }
    if (this.g.weapons.owned.has('quench')) this.clearCradle(); // you brought yours
  }
  shortcut() {
    this.g.player.teleport(approach, yaw);
    for (const e of [...this.g.enemies]) this.g.removeEnemy(e);
    this.g.flags.add('freight_open'); this.g.flags.add('freight_jammed');
    this.blue.jam();
    this.g.cards.add('amber');
    this.g.flags.add('casting_clear'); this.g.flags.add('bay_clear');
    this.mouth.set(false, true); this.dispatch.set(false, true);
    // what you would be carrying by now
    this.g.weapons.owned.add('quench');
    this.g.weapons.coolant = this.g.weapons.maxCoolant;
    this.clearCradle();
    this.inbound = true;
    this.checkpoint();
  }
  /** The gun is put in your hands as you go under the arch, and again on the casting floor if you got there without it. */
  private issue(dt: number) {
    const g = this.g,
      w = g.weapons,
      p = g.player.pos;
    if (!w.owned.has('quench')) {
      if (!this.gun) this.layOut();
      const past = (g.zone?.id === 'crib' && p.z < L.arch[2] + 0.8) || g.zone?.id === 'cast';
      if (!past) return;
      g.collectPickup(this.gun!);
    }
    if (this.gun) {
      this.clearCradle();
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
  private freightCheckpoint(jammed: boolean) {
    const { checkpoint } = this.g;
    if (jammed) checkpoint.pos.set(-97,0.08,-32);
    else checkpoint.pos.set(-72.95,16.08,-28.67);
    checkpoint.yaw = jammed ? 0.4 : Math.PI/2;
  }
  private checkpoint() {
    this.g.checkpoint.pos.copy(approach);
    this.g.checkpoint.yaw = yaw;
  }
  checkpointAllowed() {
    return !this.titan && !this.inbound && (!this.g.flags.has('freight_open') || this.g.flags.has('freight_jammed'));
  }
  private lock(closed: boolean) {
    this.inside = closed;
    this.issued.set(closed);
    this.gates();
  }
  private gates() {
    const { flags, cards } = this.g, F = T.foundry;
    const clear = flags.has('casting_clear'), open = flags.has('freight_open'), jammed = flags.has('freight_jammed');
    this.steps.set(!this.unlocked && (!clear || !!this.titan || this.inbound));
    this.blue.set(!this.unlocked && (!open || jammed || this.scenes.doorHeld()));
    if (!open && !this.unlocked) this.blue.refuse(() => clear ? 'USE THE CRANE CAB' : this.remaining());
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
    const mark = !here ? '' : g.flags.has('titan_dead') ? 'FREIGHT LIFT'
      : !g.flags.has('casting_clear') || g.flags.has('freight_jammed') ? ''
      : g.flags.has('freight_open') ? 'FREIGHT DOOR'
      : g.flags.has('button_crushed') ? (g.player.pos.y > 6 ? 'CRANE CAB' : 'CRANE STAIRS') : 'FREIGHT DOOR';
    if (mark === this.marked) return;
    this.marked = mark;
    if (mark === 'FREIGHT LIFT') g.hud.objective(this.gate.middle.clone().setY(2.5), KEYS.amber.css, mark);
    else {
      const target = mark === 'CRANE STAIRS' ? L.stairPoint(-7.3,3.4,0.4)
        : mark === 'CRANE CAB' ? L.cabSwitch : [-88, 2, -30];
      g.hud.objective(mark ? new Vector3(...target) : null, KEYS.amber.css, mark);
    }
  }
  update(dt = 0) {
    const g = this.g,
      p = g.player.pos;
    if (this.unlocked || g.player.dead) return;
    if (g.zone?.id === 'cast' && (this.arcDelay -= dt) <= 0) {
      this.arcDelay = 2 + Math.random()*4;
      const pos = new Vector3(...L.crushed).add(new Vector3(...ARC)).setY(ARC[1]);
      g.fx.sparkBurst(pos, new Vector3(0.7,0.7,0.35), 44, 0xcfe2ff, 7.5);
      g.fx.flash(pos,0xaecbff,150,6.5,0.13);
      // Sometimes it strikes twice.
      if (Math.random()<0.45) g.after(0.17,()=>{ g.fx.sparkBurst(pos,new Vector3(0.3,0.9,0.2),20,0xe6f0ff,5.5); g.fx.flash(pos,0xaecbff,95,5,0.1); });
      audio.play('spark_short', { pos, volume: 1.6 });
    }
    if (g.flags.has('casting_clear') && !g.flags.has('freight_open') && p.distanceTo(new Vector3(...L.crushed)) < 4.5) g.emit('button_crushed');
    if (g.flags.has('freight_open') && !g.flags.has('freight_jammed') && g.zone?.id === 'repair' && p.x < -95) g.emit('freight_jammed');
    this.feed?.tick(dt);
    this.scenes.tick(dt, this.titan);
    // World triggers and zone changes run after the Director. Refund the warning on this very tick.
    if (g.director.inbound && this.squadsHeld()) g.director.standDown();
    this.gates();
    for (const door of this.shutters) door.tick(dt);
    for(const lamp of this.workLights) lamp.on = g.flags.has('casting_clear') && lamp.pos.distanceToSquared(p)<121;
    if (this.spill) {
      this.spill.on = this.blue.travel > 0;
      this.spill.key = this.spill.on;
      this.spill.def.intensity = 185*this.blue.travel;
      const opening = this.g.mats['casting-deck']?.userData.freightOpening;
      if (opening) opening.value = this.blue.travel;
    }
    if (this.stairLight) this.stairLight.on = g.flags.has('button_crushed') && !g.flags.has('freight_open');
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
    // Died or restarted while it was being shown: you come back to it open, not opening.
    if (this.g.flags.has('freight_open') && !this.g.flags.has('freight_jammed')) this.blue.set(false, true);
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
        : !this.g.flags.has('casting_clear') ? 'Clear the casting floor.'
          : !this.g.flags.has('freight_open') ? this.g.flags.has('button_crushed')
            ? 'Climb the orange stairs and open the freight door from the crane cab.' : 'Check the freight door.'
          : !this.g.cards.has('amber') ? 'Find the amber card on the repair line.'
          : !this.g.flags.has('bay_clear') ? 'Go through the amber door at the end of the repair line.'
          : 'Return through the dispatch tunnel.';
  }
}

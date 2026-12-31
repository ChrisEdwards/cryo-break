// The heat Director on the station: reinforce.ts decides, this makes it physical (docs/building-blocks.md, Heat squads).
//   - reads the world for the core: the band, quiet beats, robots fighting, and how good each port is right now
//     (your zone, range, whether you'd see it open, whether it's at your back, whether you're standing in its lane);
//   - on a promise: HALCYON's line (reinforce.ts SquadLines), the HUD's INBOUND readout and bearing, and the squad's
//     robots taking their berths behind the port's closed doors, already there before anything opens;
//   - on dispatch: the doors open and the robots leave one at a time along the port's lane (or drop from the chute),
//     then their own AI takes over. They share attack tokens with everything else and count on the HOSTILES readout;
//   - its robots are never warped: one lost through the floor, or lost far out of sight for `recallAfter`, is recalled
//     unseen (the wave watchdog and the fallen-robot warp both skip them; Game checks owns()).

import * as THREE from 'three';
import { audio } from '../audio';
import { T } from '../tuning';
import { Reinforcements, SquadLines, type DirectorView, type PortStatus, type ReinforceDef, type Squad } from './reinforce';
import { SquadPort, type Berth, type SquadEntry, type SquadPortDef } from './squad-port';
import { DoorEntry, makeEntry } from './squad-entries';
import { FALL_LIMIT, type Enemy, type EnemyType } from './enemies';
import type { HeatSource } from './heat';
import type { Game } from './game';

/** units: the robots out so far (a vent's appear as they're released, so it fills as they come) */
interface Run { squad: Squad; port: SquadEntry; units: Enemy[]; berths: Berth[]; next: number; releaseT: number; outT: number }

export class HeatDirector {
  readonly ports: SquadEntry[];
  readonly core: Reinforcements | null;
  private lines = new SquadLines();
  private runs = new Map<number, Run>();
  private owned = new Set<Enemy>();
  private lost = new Map<Enemy, number>();
  private statusT = 0;
  private status: PortStatus[] = [];
  /** blame() at the last dispatch: what really made the heat (SPARK's "Cool it. Literally." checks it was a gun) */
  lastDispatch: { t: number; n: number; blame: { source: HeatSource; heat: number }[] } | null = null;

  constructor(private g: Game, defs: readonly SquadPortDef[], def: ReinforceDef | undefined, mats: Record<string, THREE.Material>) {
    this.ports = defs.map((d) => makeEntry(g, d, () => {
      const port = new SquadPort(g, d, mats);
      g.tagZone(port.root, port.mouth.clone().addScaledVector(port.normal, 0.8), true); // drawn with its own room, not in every one
      return port;
    }));
    // and every door the level already has (unless it says otherwise): no fixtures needed for the everyday arrivals
    const doors = def?.doors ?? true;
    if (def) for (const d of g.doors) if (doors === true || (Array.isArray(doors) && doors.includes(d.def.id))) this.ports.push(new DoorEntry(g, d));
    this.core = def && this.ports.length ? new Reinforcements(def, this.sink(), Math.random, T.reinforce.extra[g.difficulty]) : null;
  }

  /** this level can send squads at all */
  get active() { return !!this.core && this.core.budget > 0; }
  owns(e: Enemy) { return this.owned.has(e); }
  /** squads drawn this level (the report) */
  get called() { const st = this.core?.stats; return st ? st.promised - st.refunded : 0; }
  get budget() { return this.core?.budget ?? 0; }
  /** the squad being warned of, and its port */
  get inbound(): { squad: Squad; port: SquadEntry } | null {
    const s = this.core?.pending; const p = s && this.port(s.port);
    return s && p ? { squad: s, port: p } : null;
  }
  /** its robots out on the field (for the HOSTILES count) */
  live(): Enemy[] { return [...this.owned].filter((e) => !e.dead && !e.stowed); }

  update(dt: number) {
    const g = this.g;
    if (!this.core) return;
    if (!g.started) { for (const p of this.ports) p.update(dt, 0); return; }
    const view = this.view(dt);
    this.core.update(dt, view);
    const pend = this.core.pending;
    for (const p of this.ports) p.update(dt, pend && pend.port === p.def.id ? pend.t / T.reinforce.warn : 0);
    // readiness: the waiting robots spool up with the warning
    if (pend) {
      const run = this.runs.get(pend.id);
      if (run) for (const e of run.units) e.readiness = pend.hushed ? 0.15 : Math.min(1, pend.t / T.reinforce.warn);
      // found early: you opened their door, or hit one through it. They don't stand there and take it
      if (run && !view.held && (run.port.open > 0.3 || run.units.some((e) => e.dead || e.hp < e.maxHp || e.frost > 0))) this.core.rush(pend.id);
    }
    for (const run of this.runs.values()) this.release(run, dt);
    this.housekeep(dt);
    // the bearing marker is for the housings and vents; a door gives nothing away, it just opens
    const at = pend && !pend.hushed ? this.port(pend.port) : null;
    g.hud.inbound(at && at.def.kind !== 'door' ? at.mouth : null, pend ? Math.min(1, pend.t / T.reinforce.warn) : 0);
  }

  /** the player is back at a checkpoint: squad robots camping it are recalled (the screen is down), the next squad waits */
  respawn() {
    if (!this.core) return;
    const p = this.g.player.pos;
    for (const e of this.live()) if (e.pos.distanceTo(p) < 9) this.recall(e);
    this.core.respawn();
  }

  /** the level calls off a squad that hasn't arrived yet (a quiet stretch it must keep) */
  standDown() { return this.core?.standDown('script') ?? false; }

  /** A one-way shutter sealed this sector. Stop even a vent still releasing its squad. */
  recallZones(zones: readonly string[]) {
    for (const run of this.runs.values()) {
      if (!run.port.def.zones?.some(zone => zones.includes(zone))) continue;
      if (run.squad.phase === 'inbound') { this.standDown(); continue; }
      for (const e of run.units) this.recall(e);
      run.next = run.squad.units.length;
    }
  }

  // ------------------------------------------------------------------ what the core sees
  private view(dt: number): DirectorView {
    const g = this.g, R = T.reinforce;
    const held = !!g.script.squadsHeld?.() || !!g.script.hostilitiesHeld?.() || g.guide.frame.grace || g.player.dead || g.finished;
    let active = 0;
    for (const e of g.enemies) if (!e.dead && !e.stowed && !e.hold && !e.suspended) active++;
    this.statusT -= dt;
    if (this.statusT <= 0) { this.statusT = 0.25; this.status = this.ports.map((p) => this.measure(p)); }
    return { enabled: g.flags.has('heat_readout'), hot: g.stationHeat.reinforcementBandReached, held, active, ports: this.status.map((s) => ({ ...s, busy: this.port(s.id)!.busy })) };
  }

  /** how good this port is for delivering to the player right now (null: not at all) */
  private measure(p: SquadEntry): PortStatus {
    const g = this.g, R = T.reinforce, eye = g.player.eye(), pos = g.player.pos;
    const st: PortStatus = { id: p.def.id, accepts: p.accepts, capacity: p.capacity, busy: p.busy, score: null };
    const zone = g.zone?.id;
    if (p.def.zones && (!zone || !p.def.zones.includes(zone))) return st;
    if (p.usable && !p.usable()) return st;
    const d = p.mouth.distanceTo(pos);
    if (d < R.minDist || d > R.maxDist) return st;
    if (p.inLane(pos, R.clearance)) return st;
    // the player must be on the open side of its mouth
    const rel = eye.clone().sub(p.mouth);
    if (rel.dot(p.normal) < 0.5) return st;
    let score = 100 - Math.abs(d - R.idealDist) * 2.2;
    const seen = g.physics.los(p.mouth.clone().addScaledVector(p.normal, 0.6), eye);
    if (seen) score += 28; // you'll watch it open
    const fwd = g.player.forward().setY(0).normalize(), to = p.mouth.clone().sub(pos).setY(0).normalize();
    const facing = fwd.dot(to);
    score += facing * 14;
    if (facing < -0.3 && d < 11) score -= 40; // never pile in at your back at close range
    score += Math.min(12, (g.time.now - p.lastUsed) / 6); // spread the arrivals over the room
    st.score = score;
    return st;
  }

  // ------------------------------------------------------------------ the core's steps
  private sink() {
    return {
      promise: (s: Squad) => {
        const g = this.g;
        const line = this.lines.pick(s.n, g.stationHeat.trendK());
        g.say('halcyon', line, { priority: 'urgent', maxWait: 6, key: `squad_${s.id}` });
        audio.play('squad_inbound', { volume: 0.8 });
      },
      warn: (s: Squad) => {
        const port = this.port(s.port)!;
        let run = this.runs.get(s.id);
        if (!run || run.port !== port) run = this.stow(s, port);
        port.arm(s.id);
      },
      hush: (s: Squad) => { this.port(s.port)?.hush(); },
      reroute: (s: Squad, from: string) => {
        const run = this.runs.get(s.id);
        if (run) for (const e of run.units) this.recall(e);
        this.runs.delete(s.id);
        this.port(from)?.disarm();
      },
      open: (s: Squad) => {
        const g = this.g, run = this.runs.get(s.id);
        if (!run) return;
        run.port.openDoors();
        run.releaseT = T.reinforce.open * 0.7;
        this.lastDispatch = { t: g.time.now, n: s.n, blame: g.stationHeat.blame() };
        for (const e of run.units) e.readiness = 1;
      },
      standDown: (s: Squad) => {
        const run = this.runs.get(s.id);
        if (run) for (const e of run.units) this.recall(e);
        this.runs.delete(s.id);
        this.port(s.port)?.disarm();
      },
    };
  }

  /** the squad's robots take their berths behind the closed doors (no flash: nothing appears where you can see) */
  private stow(s: Squad, port: SquadEntry): Run {
    const g = this.g, berths = port.berths(s.units), units: Enemy[] = [];
    if (!port.spawnOnRelease) s.units.forEach((type, i) => {
      const b = berths[i]!;
      const e = g.spawnEnemy(type as EnemyType, b.pos, false, undefined, false);
      e.yaw = b.yaw;
      if (b.hang) e.suspended = true; else e.stowed = true;
      this.owned.add(e); units.push(e);
    });
    const run: Run = { squad: s, port, units, berths, next: 0, releaseT: Infinity, outT: 0 };
    this.runs.set(s.id, run);
    return run;
  }

  /** one robot at a time out of the open doors; doors close behind the last once its lane is clear */
  private release(run: Run, dt: number) {
    const g = this.g, R = T.reinforce, port = run.port;
    if (run.squad.phase !== 'open') return;
    if (run.next < run.squad.units.length) {
      if (port.open < 0.72) return;
      run.releaseT -= dt;
      if (run.releaseT > 0) return;
      const b = run.berths[run.next]!;
      let e = run.units[run.next];
      if (port.spawnOnRelease) {
        // out of a duct the level doesn't model: it appears at the grille in the burst that masks it
        e = g.spawnEnemy(run.squad.units[run.next] as EnemyType, b.pos, false, undefined, false);
        e.yaw = b.yaw; e.suspended = true;
        this.owned.add(e); run.units.push(e);
        port.released?.(b.pos);
      }
      run.next++; run.releaseT = R.stagger;
      if (!e || e.dead) return;
      e.alert();
      if (b.hang) e.release();
      else { e.stowed = false; e.egress = { path: b.path.map((v) => v.clone()), i: 0, speed: e.flying ? R.egress.fly : R.egress.walk, stall: 0 }; }
      return;
    }
    // all out of their berths: close once nobody (robot or you) is in the doorway
    const clear = run.units.every((e) => e.dead || (!e.egress && !e.suspended && !this.inside(port, e))) && !port.inLane(g.player.pos, 1.2);
    run.outT = clear ? run.outT + dt : 0;
    if (run.outT >= R.closeAfter && port.state === 'open') port.closeDoors();
  }

  private inside(port: SquadEntry, e: Enemy) {
    const rel = e.pos.clone().sub(port.mouth);
    if (port.def.kind === 'vent') return false;
    return port.def.kind === 'hatch' ? rel.y > -0.6 && Math.hypot(rel.x, rel.z) < 1.2 : rel.dot(port.normal) < 0.4;
  }

  /** forget the dead, recall the lost, and tell the core when a squad is gone */
  private housekeep(dt: number) {
    const g = this.g, R = T.reinforce, eye = g.player.eye();
    for (const e of [...this.owned]) {
      if (e.dead) { this.owned.delete(e); this.lost.delete(e); continue; }
      if (e.stowed || e.suspended || e.egress) continue;
      const fell = !Number.isFinite(e.pos.x + e.pos.y + e.pos.z) || e.pos.y < e.home.y - FALL_LIMIT;
      const far = e.pos.distanceTo(g.player.pos) > 20;
      const t = far && e.hidden > 0.4 && !g.physics.los(e.chest, eye) ? (this.lost.get(e) ?? 0) + dt : 0;
      this.lost.set(e, t);
      if (fell || t > R.recallAfter) this.recall(e);
    }
    for (const [id, run] of this.runs) {
      if (run.squad.phase !== 'open') continue;
      if (run.next >= run.squad.units.length && run.units.every((e) => e.dead)) { this.runs.delete(id); this.core!.cleared(id); if (run.port.state === 'open') run.port.closeDoors(); }
    }
  }

  /** gone without a trace: only ever while it can't be seen (behind closed doors, through the floor, far out of sight) */
  private recall(e: Enemy) {
    if (e.dead) return;
    this.g.removeEnemy(e);
    this.owned.delete(e); this.lost.delete(e);
  }

  private port(id: string) { return this.ports.find((p) => p.def.id === id); }
}

// Past the yellow line: the run behind the walls, the fight up through the terminal, and the tram. script.ts calls it.
import { BoxGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { CueId } from '../../audio/score';
import type { Enemy } from '../../game/enemies';
import type { Game } from '../../game/game';
import type { GuideLine } from '../../game/guided';
import type { Zone } from '../../game/level';
import * as L from './layout';
import { lines } from './lines';
import { Shutter } from './shutter';
import { settle, type Stage } from './stage';
import { Tram } from './tram';

const { at, P, facing } = L;
const v = (p: readonly number[]) => new Vector3(p[0], p[1], p[2]);

/** What the rest of the script lends this half. */
export interface Ties {
  /** the service door between the commons and the walls */
  service: Shutter;
  talk(group: string, script: readonly GuideLine[], valid?: () => boolean): void;
  /** takes away the robots of fights under way, where you can no longer see them */
  sweep(where: (e: Enemy) => boolean): void;
}

export class High {
  readonly tram: Tram;
  readonly doors: Record<'terminal', Shutter>;
  /** You are aboard, and the tram is leaving. */
  get leaving() { return this.boarding >= 0; }
  private calls: Mesh[] = [];
  private boarding = -1;
  private fade = 0;
  constructor(private g: Game, private ties: Ties) {
    this.tram = new Tram(g);
    this.doors = { terminal: new Shutter(g, L.jambs(L.TERMINAL.r, L.toTerminal), 28, 4, { shut: false }) };
    // The tram's lights, going by beyond the fans.
    for (let i = 0; i < 3; i++) {
      const m = new Mesh(new BoxGeometry(3.4, 0.5, 0.05), new MeshStandardMaterial({ color: 0x1a120a, emissive: 0xffc680, emissiveIntensity: 0 }));
      const [x, , z] = L.chamberAt(33.2, 16.75, 0); m.position.set(x, 24 - i, z); m.rotation.y = 4 * Math.PI / 180;
      g.scene.add(m); this.calls.push(m);
    }
  }
  private has(id: string) { return this.g.flags.has(id); }

  /** Where the level can be started past the yellow line, in order. */
  stages(): Stage[] {
    const { done, beat } = settle(this.g);
    return [
      { id: 'terminal', at: at(26.5, 165.5, 28), look: [0, 0, 0], after: () => { beat('term_floor', 'term_gallery', 'term_board'); this.doors.terminal.set(true, true); done('terminal_in', 'gallery_live', 'board_live'); } },
      { id: 'tram', at: at(14, 354, 37), look: [0, 0, 0], begin: () => this.tram.dock(), after: () => {} },
    ];
  }
  /** As if the walls had been fought through. */
  passed() { const { done, beat } = settle(this.g); beat('walls_a', 'walls_b', 'walls_c'); done('tram_called'); }

  /** You have crossed the yellow line: SPARK calls the tram. */
  crossed() { this.g.flags.add('tram_called'); }
  checkpointAllowed(zone: Zone) { return zone.id === 'terminal'; }
  cue(): CueId { return this.has('terminal_in') ? 'forge_battle_2' : 'hydro_battle'; }
  onEmit(id: string): boolean | undefined {
    if (id !== 'exit') return undefined;
    if (!this.has('tram_open') || this.tram.doors.travel < 0.9 || this.leaving) return false;
    this.board();
    return undefined;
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

  /** Every frame, whatever is going on: doors and the tram keep moving. */
  tick(dt: number) {
    for (const d of Object.values(this.doors)) d.tick(dt);
    this.tram.update(dt);
    if (this.leaving) this.leave(dt);
    else this.runTramLights();
  }
  /** Every frame from the yellow line on, while you live. */
  update() {
    const g = this.g, p = g.player.pos, zone = g.zone?.id, r = Math.hypot(p.x, p.z), b = L.bearing(p.x, p.z);
    // Once you are well along, the door drops and nothing else comes from the commons.
    if (zone === 'walls' && b > 66) g.emit('chamber');
    if (zone === 'walls' && b > 80 && b < 200) { this.ties.service.set(true); this.ties.sweep((e) => Math.hypot(e.pos.x, e.pos.z) < 29 && e.pos.y < 26.5); }
    if (zone === 'walls' && b > 122) g.emit('climbing');
    if (zone === 'terminal' && r < 21.8 && !this.has('terminal_in')) {
      this.doors.terminal.set(true);
      this.ties.sweep((e) => Math.hypot(e.pos.x, e.pos.z) > 24.5);
      g.emit('terminal_in');
      this.ties.talk('terminal', lines.terminal);
    }
    if (!this.has('terminal_in')) return;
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
  private runTramLights() {
    const on = this.has('tram_called') && this.g.zone?.id === 'walls', t = this.g.time.now;
    this.calls.forEach((m, i) => { (m.material as MeshStandardMaterial).emissiveIntensity = on ? 4 : 0; m.position.y = 26 - ((t * 2.2 + i * 1.1) % 8); });
  }
  private leave(dt: number) {
    const g = this.g;
    this.boarding += dt;
    if (this.boarding > 1.5 && this.tram.risen === 0 && !this.tram.gone) this.tram.leave();
    const up = this.tram.risen;
    if (up > 0) { const p = g.player.pos.clone(); p.y = L.TRAM.floor + 0.03 + up; g.player.teleport(p, g.player.yaw, g.player.pitch); }
    if (up > 15 && !g.finished) { this.fade += dt; g.hud.fade(Math.min(1, this.fade / 0.8)); if (this.fade > 1) g.finishLevel(); }
  }

  /** What to mark, from the yellow line on. */
  next(): [string, Vector3] | null {
    if (this.has('tram_open')) return ['TRAM', v([0, 38.6, 0])];
    if (this.has('terminal_in')) return this.has('board_live') ? null : ['BOARDING', v(at(14, 354, 38.4))];
    return ['TERMINAL', v(at(27, 165.5, 29.8))];
  }
  objective() {
    return this.has('tram_open') ? 'Board the tram.' : this.has('board_live') ? 'Hold the platform until the tram opens.' : this.has('terminal_in') ? 'Climb to the boarding platform.'
      : 'Get to the tram terminal through the service passages.';
  }
  onRespawn() {
    if (this.leaving) this.g.player.teleport(this.g.checkpoint.pos.clone().setY(this.tram.height + 0.03), this.g.checkpoint.yaw);
    // The saved crossing is already on the far side.
    if (this.has('crossed') && !this.has('terminal_in')) this.ties.service.set(true, true);
  }
  /** Opens every door for a walk through the level, and gives back what shuts them again. */
  unlock() {
    const were = [...Object.values(this.doors), this.tram.doors].map((d) => [d, d.shut] as const);
    for (const [d] of were) d.set(false, true);
    return () => { for (const [d, shut] of were) d.set(shut, true); };
  }
}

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
import { FilterBay } from './filter-bay';
import { conveyor } from './laundry';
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
  readonly doors: Record<'terminal' | 'fans' | 'muster', Shutter>;
  readonly filter: FilterBay;
  private sheets;
  /** You are aboard, and the tram is leaving. */
  get leaving() {
    return this.boarding >= 0;
  }
  private calls: Mesh[] = [];
  private boarding = -1;
  private fade = 0;
  constructor(
    private g: Game,
    private ties: Ties,
  ) {
    this.tram = new Tram(g);
    this.filter = new FilterBay(g);
    this.sheets = conveyor(g);
    this.sheets(0);
    this.doors = {
      fans: new Shutter(g, L.fanGate, 18, 4),
      muster: new Shutter(g, L.musterGate, 28, 3.4),
      terminal: new Shutter(g, L.jambs(L.TERMINAL.r, L.toTerminal), 28, 4, { shut: false }),
    };
    // The tram's lights, going by beyond the fans.
    for (let i = 0; i < 3; i++) {
      const m = new Mesh(new BoxGeometry(3.4, 0.5, 0.05), new MeshStandardMaterial({ color: 0x1a120a, emissive: 0xffc680, emissiveIntensity: 0 }));
      const [x, , z] = L.chamberAt(33.2, 16.75, 0);
      m.position.set(x, 24 - i, z);
      m.rotation.y = (4 * Math.PI) / 180;
      g.scene.add(m);
      g.tagZone(m, m.position);
      this.calls.push(m);
    }
  }
  private has(id: string) {
    return this.g.flags.has(id);
  }

  /** Where the level can be started past the yellow line, in order. */
  stages(): Stage[] {
    const { done, beat } = settle(this.g);
    return [
      {
        id: 'fans',
        at: L.chamberAt(39, -14, 18),
        look: L.chamberAt(39, 14, 18),
        after: () => {
          beat('walls_b');
          this.doors.fans.set(false, true);
        },
      },
      {
        id: 'filters',
        at: at(41, 128, 18),
        look: L.pins[0],
        after: () => {
          beat('filter');
          done('pin0', 'pin1');
          this.filter.lay(1);
        },
      },
      {
        id: 'laundry',
        at: at(43, 176, 24),
        look: at(39, 194, 24),
        after: () => {
          beat('walls_c');
          this.doors.muster.set(false, true);
        },
      },
      { id: 'muster', at: at(36, 226, 28), look: [0, 28, 0], after: () => {} },
      {
        id: 'terminal',
        at: at(26.5, 227, 28),
        look: [0, 0, 0],
        after: () => {
          beat('term_floor', 'term_gallery', 'term_board');
          this.doors.terminal.set(true, true);
          done('terminal_in', 'gallery_live', 'board_live');
        },
      },
      { id: 'tram', at: at(14, 354, 37), look: [0, 0, 0], begin: () => this.tram.dock(), after: () => {} },
    ];
  }
  /** Skip the intake only. Each later stage settles its own crew. */
  passed() {
    const { done, beat } = settle(this.g);
    beat('walls_a');
    done('tram_called');
  }

  /** You have crossed the yellow line: SPARK calls the tram. */
  crossed() {
    this.g.flags.add('tram_called');
  }
  checkpointAllowed(zone: Zone) {
    if (this.has('terminal_in')) return false;
    if (zone.id === 'terminal') return true;
    if (zone.id === 'muster') return this.has('walls_c_clear');
    if (zone.id === 'laundry') return !this.has('walls_c_clear');
    return zone.id === 'filters' && !this.has('climbing');
  }
  cue(): CueId {
    return this.has('terminal_in') ? 'forge_battle_2' : 'hydro_battle';
  }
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
    if (this.has('crossed')) {
      this.sheets(dt);
      this.filter.tick(dt);
    }
    if (this.leaving) this.leave(dt);
    else this.runTramLights();
  }
  /** Every frame from the yellow line on, while you live. */
  update() {
    const g = this.g,
      p = g.player.pos,
      zone = g.zone?.id,
      r = Math.hypot(p.x, p.z);
    if (zone === 'fans' && !this.has('chamber')) g.emit('chamber');
    if (this.has('walls_a_clear') && this.has('walls_b_clear')) {
      if (zone === 'fans' || zone === 'filters') this.ties.service.set(true);
      this.doors.fans.set(false);
    }
    if (zone === 'laundry' && !this.has('climbing')) g.emit('climbing');
    if (this.has('walls_c_clear')) this.doors.muster.set(false);
    if (zone === 'terminal' && r < 21.8 && !this.has('terminal_in')) {
      this.doors.terminal.set(true);

      g.emit('terminal_in');
      this.ties.talk('terminal', lines.terminal);
    }
    if (!this.has('terminal_in')) return;
    this.tram.call();
    if (!this.has('gallery_live') && (p.y > 31.5 || this.has('term_floor_clear'))) g.emit('gallery_live');
    if (!this.has('board_live') && ((r < 13 && p.y > 35.6) || this.boardDisturbed(p))) {
      g.checkpoint.pos.copy(v(at(21, 339, 33)));
      g.checkpoint.yaw = facing(P(21, 339), P(17, 359));
      g.emit('board_live');
    }
    if (!this.has('tram_open') && this.tram.docked && this.has('term_floor_clear') && this.has('term_gallery_clear') && this.has('term_board_clear')) {
      g.flags.add('tram_open');
      this.tram.doors.set(false);
    }
  }
  /** The platform's crew waits at the top of the balcony: it wakes if you shoot it, or walk up once the balcony is won. */
  private boardDisturbed(p: Vector3) {
    if (!this.has('gallery_live')) return false;
    const crew = this.g.waves.find((w) => w.def.id === 'term_board')!.stages;
    return crew.flat().some((e) => e.dead || e.hp < e.maxHp || e.frozen > 0) || (this.has('term_gallery_clear') && crew[0]!.some((e) => e.pos.distanceTo(p) < 8));
  }
  private runTramLights() {
    const on = this.has('tram_called') && ['walls', 'fans'].includes(this.g.zone?.id ?? ''),
      t = this.g.time.now;
    this.calls.forEach((m, i) => {
      (m.material as MeshStandardMaterial).emissiveIntensity = on ? 4 : 0;
      m.position.y = 26 - ((t * 2.2 + i * 1.1) % 8);
    });
  }
  private leave(dt: number) {
    const g = this.g;
    this.boarding += dt;
    if (this.boarding > 1.5 && this.tram.risen === 0 && !this.tram.gone) this.tram.leave();
    const up = this.tram.risen;
    if (up > 0) {
      const p = g.player.pos.clone();
      p.y = L.TRAM.floor + 0.03 + up;
      g.player.teleport(p, g.player.yaw, g.player.pitch);
    }
    if (up > 15 && !g.finished) {
      this.fade += dt;
      g.hud.fade(Math.min(1, this.fade / 0.8));
      if (this.fade > 1) g.finishLevel();
    }
  }

  /** What to mark, from the yellow line on. */
  next(): [string, Vector3] | null {
    if (this.has('tram_open')) return ['TRAM', v([0, 38.6, 0])];
    if (this.has('terminal_in'))
      return this.has('board_live') ? this.straggler(['term_floor', 'term_gallery', 'term_board']) : ['BOARDING', v(at(14, 354, 38.4))];
    if (!this.has('chamber')) return ['FANS', v(L.chamberAt(39, -8, 20))];
    if (!this.has('walls_a_clear') || !this.has('walls_b_clear')) return this.straggler(['walls_a', 'walls_b']);
    if (!this.has('climbing') && this.g.player.pos.y < 23 && this.g.zone?.id !== 'filters') return ['FILTERS', v(at(41, 123, 20))];
    if (this.filter.target >= 0) return ['BREAK PIN', v(L.pins[this.filter.target])];
    if (!this.has('filter_clear')) return this.straggler(['filter']);
    if (!this.has('climbing')) return ['LAUNDRY', v(at(43, 171, 25.6))];
    if (!this.has('walls_c_clear')) return this.straggler(['walls_c']);
    return ['TERMINAL', v(at(24, 227, 29.8))];
  }
  private straggler(ids: string[]): [string, Vector3] | null {
    const alive = this.g.waves
      .filter((w) => ids.includes(w.def.id))
      .flatMap((w) => w.stages.flat())
      .filter((e) => !e.dead && !e.hold && !e.stowed);
    return alive.length === 1 ? ['LAST ROBOT', alive[0].chest.clone()] : null;
  }
  objective() {
    return this.has('tram_open')
      ? 'Board the tram.'
      : this.has('board_live')
        ? 'Hold the platform until the tram opens.'
        : this.has('terminal_in')
          ? 'Climb to the boarding platform.'
          : !this.has('chamber')
            ? 'Fight through the air intake to the fans.'
            : !this.has('walls_a_clear') || !this.has('walls_b_clear')
              ? 'Clear the intake and fan chamber.'
              : this.filter.target >= 0
                ? 'Break both orange pins to lower the filter cassette.'
                : !this.has('filter_clear')
                  ? 'Clear the filter bay to release the cassette.'
                  : !this.has('climbing')
                    ? 'Cross the cassette into the laundry.'
                    : !this.has('walls_c_clear')
                      ? 'Clear the laundry.'
                      : 'Reach the tram through crew muster.';
  }
  onRespawn() {
    if (this.leaving) this.g.player.teleport(this.g.checkpoint.pos.clone().setY(this.tram.height + 0.03), this.g.checkpoint.yaw);
    if (!this.has('crossed') || this.has('terminal_in')) return;
    // The saved side is inside. Return any pursuer that followed a retreat
    // through the service leaf to its own post before sealing it out.
    for (const w of this.g.waves) {
      if (w.done || (w.def.id !== 'walls_a' && w.def.id !== 'walls_b')) continue;
      for (const e of w.stages.flat()) {
        if (e.dead || e.stowed) continue;
        const {x, y, z} = e.pos;
        if (y < 17 || Math.hypot(x,z) < 31 || L.bearing(x,z) > 124) e.warp(e.home);
      }
    }
    this.ties.service.set(true, true);
  }
  /** Opens every door for a walk through the level, and gives back what shuts them again. */
  unlock() {
    const were = [...Object.values(this.doors), this.tram.doors].map((d) => [d, d.shut] as const);
    for (const [d] of were) d.set(false, true);
    const restore = this.filter.unlock();
    return () => {
      restore();
      for (const [d, shut] of were) d.set(shut, true);
    };
  }
}

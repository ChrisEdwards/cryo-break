// Workers that make a level's static geometry while the page gets everything else ready. Each runs the level's own build,
// as the page does; on neither side does that make the kit's shapes, only remember them (render/later.ts). The bake says
// which pieces go into which mesh, so each worker makes its share of the meshes and nobody makes anything twice. The page
// puts up the meshes empty, compiles their shaders, and fills them as they come in.
import type * as THREE from 'three';
import { tasksOf, type Bake, type BakedLot } from './level-bake';
import type { Report } from './level-share';
import { crew } from './crew-staff';
import { breathe } from '../boot/breathe';
import { attend, type Hired } from '../staff';
import { fillMesh, whole, type Load } from './static-lots';

/** The level isn't the one the bake was made for (or a worker broke): it has to be built on the page. */
export class Refused extends Error {}

export class LevelCrew {
  private workers: Worker[] = [];
  /** by lot, the parts that have come in */
  private loads = new Map<number, Load[]>();
  /** the lots that are all there and not yet in their meshes */
  private ready: number[] = [];
  private failed: Error | null = null;
  private tell: () => void = () => {};
  /** They start on the level at once. Null where there are no workers. */
  static hire(id: string): LevelCrew | null { try { return new LevelCrew(crew(id)); } catch { return null; } }
  /** The lots as they will come from this crew: one made in parts can have more cells, those the parts share. */
  lots(bake: Bake): BakedLot[] {
    const parts = new Map(tasksOf(bake, this.workers.length).map((t) => [t.lot, t.parts]));
    return bake.lots!.map((l, i) => ({ ...l, frame: { ...l.frame, cells: l.frame.cells * parts.get(i)! } }));
  }
  private constructor(hands: Hired[]) {
    this.workers = hands.map((h) => h.worker);
    for (const h of hands) attend<Report>(h, ({ data }) => {
      if ('refused' in data) { this.fail(data.refused); return; }
      const { lot, part, parts } = data.task, came = this.loads.get(lot) ?? []; came[part] = data.load; this.loads.set(lot, came);
      if (Object.keys(came).length === parts) this.ready.push(lot);
      this.tell();
    }, (e) => { e.preventDefault(); this.fail(e.message); });
  }
  private fail(why: string) { this.failed = new Refused(why); this.tell(); }
  /** Fill the meshes put up for them. Rejects with Refused if the bake turns out to be of another build of the level. */
  async fill(meshes: readonly THREE.Object3D[], each: () => void = () => {}) {
    const from = performance.now(); let left = meshes.length;
    // As they come in, while there is still something to wait for.
    while (left && !this.failed) {
      if (!this.ready.length) { await new Promise<void>((r) => { this.tell = r; }); continue; }
      while (this.ready.length) { const i = this.ready.shift()!; fillMesh(meshes[i] as THREE.Mesh, whole(this.loads.get(i)!)); this.loads.delete(i); left--; each(); await breathe(); }
    }
    this.dismiss();
    performance.measure('load:waited for crew', { start: from });
    if (this.failed) throw this.failed;
  }
  dismiss() { for (const w of this.workers) w.terminate(); this.workers = []; }
}

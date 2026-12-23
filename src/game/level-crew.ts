// Workers that make a level's static geometry while the page gets everything else ready. Each runs the level's own build,
// as the page does; on neither side does that make the kit's shapes, only remember them (render/later.ts). The bake says
// which pieces go into which mesh, so each worker makes its share of the meshes and nobody makes anything twice. The page
// puts up the meshes empty, compiles their shaders, and fills them as they come in.
import type * as THREE from 'three';
import { tasksOf, type Bake, type BakedLot } from './level-bake';
import type { Report } from './level-share';
import { fillMesh, whole, type Load } from './static-lots';

export interface Orders { id: string; bake: string; hand: number; hands: number }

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
  /** They start on the level at once. `bake`: where to read it. Null where there are no workers. */
  static hire(id: string, bake: string): LevelCrew | null {
    // The painters are at work too, and so is the page.
    const n = Math.max(2, Math.min(5, (navigator.hardwareConcurrency || 4) - 3));
    try { return new LevelCrew(id, bake, n); } catch { return null; }
  }
  /** The lots as they will come from this crew: one made in parts can have more cells, those the parts share. */
  lots(bake: Bake): BakedLot[] {
    const parts = new Map(tasksOf(bake, this.workers.length).map((t) => [t.lot, t.parts]));
    return bake.lots!.map((l, i) => ({ ...l, frame: { ...l.frame, cells: l.frame.cells * parts.get(i)! } }));
  }
  private constructor(id: string, bake: string, n: number) {
    for (let i = 0; i < n; i++) {
      const w = new Worker(new URL('./level.worker.ts', import.meta.url), { type: 'module', name: JSON.stringify({ id, bake, hand: i, hands: n } satisfies Orders) });
      w.onmessage = ({ data }: MessageEvent<Report>) => { if ('refused' in data) this.fail(data.refused); else { const { lot, part, parts } = data.task, came = this.loads.get(lot) ?? []; came[part] = data.load; this.loads.set(lot, came); if (Object.keys(came).length === parts) this.ready.push(lot); this.tell(); } };
      w.onerror = (e) => { e.preventDefault(); this.fail(e.message); };
      this.workers.push(w);
    }
  }
  private fail(why: string) { this.failed = new Refused(why); this.tell(); }
  /** Fill the meshes put up for them. Rejects with Refused if the bake turns out to be of another build of the level. */
  async fill(meshes: readonly THREE.Object3D[]) {
    const from = performance.now(); let left = meshes.length;
    // As they come in, while there is still something to wait for.
    while (left && !this.failed) {
      if (!this.ready.length) { await new Promise<void>((r) => { this.tell = r; }); continue; }
      for (const i of this.ready.splice(0)) { fillMesh(meshes[i] as THREE.Mesh, whole(this.loads.get(i)!)); this.loads.delete(i); left--; }
    }
    this.dismiss();
    performance.measure('load:waited for crew', { start: from });
    if (this.failed) throw this.failed;
  }
  dismiss() { for (const w of this.workers) w.terminate(); this.workers = []; }
}

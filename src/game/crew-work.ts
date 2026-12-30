// One of a level's crew (level-crew.ts): builds the level, then makes its share of the meshes.
import { shutStudio } from '../render/painters';
import { shareOut, type Bake } from './level-bake';
import type { Orders } from './crew-staff';
import { makeShare, shapesOf, type Report } from './level-share';
import { cargo } from './static-lots';

export function work(build: Parameters<typeof shapesOf>[0]) {
  performance.measure('crew: started', { start: 0 }); shutStudio();
  let clock = performance.now(); const took = (what: string) => { performance.measure(`crew: ${what}`, { start: clock }); clock = performance.now(); };
  // Everything it needs to know is in its name: a message to a worker that is starting up waits for the page to have a moment.
  const { bake: at, hand, hands } = JSON.parse(self.name) as Orders;
  const known = fetch(at).then((r) => (r.ok ? r.json() as Promise<Bake | null> : null)).catch(() => null);
  const pieces = shapesOf(build); took('build');
  void known.then((bake) => {
    took('bake');
    for (const r of makeShare(pieces, bake, bake?.lots ? shareOut(bake, hands)[hand]! : [])) {
      if ('task' in r) { const { lot, part, parts } = r.task, { mat, zone } = bake!.lots![lot]!; took(`${mat} in ${zone}${parts > 1 ? ` ${part + 1}/${parts}` : ''}`); }
      (postMessage as (m: Report, t: Transferable[]) => void)(r, 'load' in r ? cargo(r.load) : []);
    }
  });
}

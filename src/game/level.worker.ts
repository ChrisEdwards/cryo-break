// One of a level's crew (level-crew.ts): builds the level, then makes its share of the meshes.
import { shutStudio } from '../render/painters';
import { shareOut, type Bake } from './level-bake';
import type { Orders } from './level-crew';
import { makeShare, shapesOf, type Report } from './level-share';
import { cargo } from './static-lots';

shutStudio();
// Everything it needs to know is in its name: a message to a worker that is starting up waits for the page to have a moment.
const { id, bake: at, hand, hands } = JSON.parse(self.name) as Orders;
const known = fetch(at).then((r) => (r.ok ? r.json() as Promise<Bake | null> : null)).catch(() => null);
const pieces = shapesOf(id);
void known.then((bake) => {
  for (const r of makeShare(pieces, bake, bake?.lots ? shareOut(bake, hands)[hand]! : [])) (postMessage as (m: Report, t: Transferable[]) => void)(r, 'load' in r ? cargo(r.load) : []);
});

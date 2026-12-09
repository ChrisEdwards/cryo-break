// A model's unique skin as one object: the atlas laid out from the model's own builder, baked once, and the two
// materials that wear it (paint: the livery's armour; frame: everything else, steel and rubber included: the skin
// paints them where they are). Builders call `P(geometry, spec)` on every piece in its own frame, before placing it;
// `skin.build(root, mats)` runs the builder with the atlas live, so the same calls land in the regions measured.
import * as THREE from 'three';
import { SkinAtlas } from './atlas';
import { bakeSkin, skinMaterial } from './index';
import type { SkinSpec } from './paint';
import type { RobotMats } from '../robots';

let live: SkinAtlas<SkinSpec> | null = null;
/** UV-map one piece into the skin being built (its own frame, before `at()`). Outside a ModelSkin build it throws. */
export function P<G extends THREE.BufferGeometry>(g: G, s: SkinSpec): G {
  if (!live) throw new Error('skin: a piece was built outside ModelSkin.build');
  return live.piece(g, s);
}

/** a measuring build is running: its geometry has no UVs and must not be cached */
export const measuring = () => live?.measuring ?? false;

export interface SkinMats { paint: THREE.MeshStandardMaterial; frame: THREE.MeshStandardMaterial }

export class ModelSkin<R> {
  readonly atlas: SkinAtlas<SkinSpec>;
  private mats: SkinMats | null = null;
  /** how long the bake took (ms), for the console and the tests */
  bakeMs = 0;
  /** edge: the edge-wear band's width relative to the Titan's (a knee-high crawler chips in a far narrower band) */
  constructor(readonly name: string, size: number, private model: (root: THREE.Object3D, m: RobotMats) => R, private o: { edge?: number } = {}) { this.atlas = new SkinAtlas<SkinSpec>(size); }
  private within<T>(fn: () => T): T { const prev = live; live = this.atlas; try { return fn(); } finally { live = prev; } }
  /** the atlas, laid out (measured once from a throwaway build) */
  layout(): SkinAtlas<SkinSpec> {
    if (!this.atlas.packed) { const d = new THREE.MeshStandardMaterial(); this.within(() => this.atlas.measure(() => this.model(new THREE.Group(), { armor: d, dark: d, steel: d, rubber: d, eye: d }))); }
    return this.atlas;
  }
  /** build the model into root, every piece UV-mapped into its region */
  build(root: THREE.Object3D, m: RobotMats): R { this.layout(); return this.within(() => this.atlas.build(() => this.model(root, m))); }
  /** the two materials, baked on first use (once a session); without a DOM (node sims) plain stand-ins */
  materials(): SkinMats {
    if (this.mats) return this.mats;
    if (typeof document === 'undefined') return (this.mats = { paint: new THREE.MeshStandardMaterial({ color: 0x9aa0a8 }), frame: new THREE.MeshStandardMaterial({ color: 0x33363a }) });
    const t = bakeSkin(this.layout(), this.o);
    this.bakeMs = t.ms;
    console.info(`${this.name} skin: ${this.atlas.faces.length} faces at ${this.atlas.density.toFixed(0)} px/m (${this.atlas.size}²), baked in ${t.ms.toFixed(0)} ms`);
    this.mats = { paint: skinMaterial(t, `${this.name}Paint`), frame: skinMaterial(t, `${this.name}Frame`) };
    return this.mats;
  }
  get baked() { return this.mats !== null; }
}

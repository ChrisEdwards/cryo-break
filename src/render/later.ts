// Shapes that are made when somebody looks. A level's rooms call for tens of thousands of kit shapes, move them, paint them
// and hand them to the builder without reading one corner. A `Later` shape remembers all that and makes its triangles only
// when something asks for them. In the game nothing on the page does: workers build the same level and make them there
// (src/game/level-crew.ts). To everybody else it is a Tiered geometry like any other.
import * as THREE from 'three';

/** One primitive in a soup: its vertices, its coarse version's, and how many metres off it gives way to that. */
export interface TierPiece { n: number; m: number; until: number }

/** Moves, copies and joins together with its coarse version. Code that knows nothing of tiers sees the full detail. */
export class Tiered extends THREE.BufferGeometry {
  pieces: TierPiece[] = [];
  coarse: THREE.BufferGeometry | null = null;
  override applyMatrix4(m: THREE.Matrix4) { super.applyMatrix4(m); this.coarse?.applyMatrix4(m); return this; }
  override copy(from: THREE.BufferGeometry) {
    super.copy(from);
    if (from instanceof Tiered) { this.pieces = from.pieces.map((p) => ({ ...p })); this.coarse = from.coarse?.clone() ?? null; }
    return this;
  }
}

type Step = THREE.Matrix4 | ((g: THREE.BufferGeometry) => void);
/** `closely`: the first answer didn't settle it, so take some more trouble. */
type Reach = (closely?: boolean) => readonly [number, number];
interface Recipe { make: () => THREE.BufferGeometry; steps: Step[]; reach?: Reach }

class Later extends Tiered {
  declare recipe: Recipe;
  override applyMatrix4(m: THREE.Matrix4) {
    const { steps } = this.recipe, last = steps.length - 1, before = steps[last];
    if (before instanceof THREE.Matrix4) steps[last] = new THREE.Matrix4().multiplyMatrices(m, before); else steps.push(m.clone());
    return this;
  }
  override clone() { const { make, steps, reach } = this.recipe, g = shape(make, reach, [...steps]); g.userData = { ...this.userData }; return g as this; }
}
/** what happens on first sight, per caller: `globalThis.lateShapes = {}` in a script turns the count on */
const watch = globalThis as { lateShapes?: Record<string, number> };
/** Become an ordinary shape. */
function settle(g: Later) {
  if (watch.lateShapes) { const at = new Error().stack!.split('\n').slice(3, 9).map((l) => l.trim().split(' ')[1]).join(' < '); watch.lateShapes[at] = (watch.lateShapes[at] ?? 0) + 1; }
  const { userData } = g, real = cook(g);
  Object.setPrototypeOf(g, Tiered.prototype);
  delete (g as Partial<Later>).recipe;
  Object.assign(g, real, { userData: { ...real.userData, ...userData } });
  Object.defineProperty(g, 'id', { value: real.id });
}
// Every field a geometry has, and asking for any of them makes the shape.
{
  const like = new Tiered(), fields = [...Object.keys(like), 'id'].filter((k) => k !== 'userData');
  for (const k of fields) Object.defineProperty(Later.prototype, k, {
    configurable: true,
    get(this: Later) { settle(this); return (this as unknown as Record<string, unknown>)[k]; },
    set(this: Later, v: unknown) { settle(this); (this as unknown as Record<string, unknown>)[k] = v; },
  });
  Object.defineProperty(Later.prototype, 'isBufferGeometry', { value: true });
}
function shape(make: Recipe['make'], reach: Recipe['reach'], steps: Step[]): THREE.BufferGeometry {
  const g = Object.create(Later.prototype) as Later;
  Object.defineProperty(g, 'recipe', { value: { make, steps, reach }, configurable: true, writable: true });
  g.userData = {};
  return g;
}

/**
 * A shape to be made when somebody looks at it. `make` runs later, perhaps twice, perhaps never: it may only use what will
 * not have changed by then, and no random numbers from a sequence. `reach`: the least and the most that its farthest
 * corner lies from its first one, if that is cheap to say (paint.ts asks whether a shape is tiny).
 */
export const later = (make: Recipe['make'], reach?: Recipe['reach']) => atOnce ? make() : shape(make, reach, []);
let atOnce = false;
/** Make every shape as it is asked for (tests/later.test.ts holds the two ways against each other). */
export function makeAtOnce(on: boolean) { atOnce = on; }
export const unmade = (g: THREE.BufferGeometry): boolean => g instanceof Later;
/** Do this to a shape now, or as soon as it is made. */
export function whenMade(g: THREE.BufferGeometry, f: (g: THREE.BufferGeometry) => void) { if (g instanceof Later) g.recipe.steps.push(f); else f(g); return g; }
/** Do the same to a shape and to its coarse version. */
export function eachTier(g: THREE.BufferGeometry, f: (g: THREE.BufferGeometry) => void) { whenMade(g, (t) => { f(t); if (t instanceof Tiered && t.coarse) f(t.coarse); }); }
/** The shape's triangles, for one reading: the shape itself stays as it is. */
export function cook(g: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!(g instanceof Later)) return g;
  const made = g.recipe.make(), real = made instanceof Later ? cook(made) : made;
  for (const s of g.recipe.steps) if (s instanceof THREE.Matrix4) real.applyMatrix4(s); else s(real);
  return real;
}
/** The shape as it is now, whatever is done to it afterwards. */
export const still = (g: THREE.BufferGeometry) => g instanceof Later ? g.clone() : g;
/** How far its farthest corner lies from its first, at least and at most, where that is known without making it. */
export function reachOf(g: THREE.BufferGeometry, closely = false): readonly [number, number] | null {
  if (!(g instanceof Later) || !g.recipe.reach) return null;
  // Turned and moved, nothing changes. Stretched, no length changes by more than the matrix's own least and most.
  let least = 1, most = 1;
  for (const s of g.recipe.steps) if (s instanceof THREE.Matrix4) {
    const e = s.elements, dot = (i: number, j: number) => e[i]! * e[j]! + e[i + 1]! * e[j + 1]! + e[i + 2]! * e[j + 2]!, x = dot(0, 0), y = dot(4, 4), z = dot(8, 8), mean = (x + y + z) / 3;
    const off = Math.sqrt((x / mean - 1) ** 2 + (y / mean - 1) ** 2 + (z / mean - 1) ** 2 + 2 * (dot(0, 4) ** 2 + dot(0, 8) ** 2 + dot(4, 8) ** 2) / mean ** 2);
    least *= Math.sqrt(mean * Math.max(0, 1 - off)); most *= Math.sqrt(mean * (1 + off));
  }
  const [lo, hi] = g.recipe.reach(closely);
  return [lo > 0 ? lo * least : lo, hi * most];
}

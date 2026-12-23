// Banks of sleeping pods: the terraces of bays 1 and 3 behind the glass, and the decks of bay 2 that go on down under the
// grating. Two draws for the lot, however many. Each pod is drawn by itself in one of three versions, chosen by how far off it
// stands: the one you can touch, made of the same Part as the pods on the daises; that one without what no longer shows
// at 7 m; and a shell of a hundred triangles from 15 m. The canopy looks the same at any distance, because it is all in its
// material (render/materials/canopy.ts).
//
// Each pod is one sleeper of the count (game/sleepers.ts), and its lamps are that sleeper's: when the station is hit,
// they flash white, cool to red and go dark one by one, in step with the boards.
import * as THREE from 'three';
import type { Game } from '../../game/game';
import { Pod } from '../../game/sleepers';
import { cook, type TierPiece } from '../../render/later';
import { Tiered } from '../../render/tiers';
import { weld } from '../../render/weld';
import { BAY_RING } from './podbay-light';
import { box, extrude, join, type G, type V2 } from '../kit/shape';
import { Part } from '../kit/paint';
import { POD, canopy, podBody, ensurePodMaterials } from './cryopod';

/** Where one stands: the hinge line's floor, its turn, and which sleeper of the count it holds. */
export interface BankSlot { x: number; y: number; z: number; yaw: number; sleeper: number; child?: boolean; /** how bright its lamp is while they sleep, against the others' */ lamp?: number }

/** The full pod inside this many metres, the plain one inside that many, the shell beyond. */
const NEAR = 7, FAR = 15;
const LOST_HOT = new THREE.Color(5, 5, 5.5), LOST_RED = new THREE.Color(2.2, 0.1, 0.05), DARK = new THREE.Color(0, 0, 0), ASLEEP = new THREE.Color(1, 1, 1);

/** A shape as it is drawn from `d` metres off, every piece fine or coarse by its own distance, and those under `least` metres
 * across left out. */
function seenFrom(g: G, d: number, least = 0): THREE.BufferGeometry {
  const from = cook(g), pieces: TierPiece[] = from instanceof Tiered && from.pieces.length ? from.pieces : [{ n: from.getAttribute('position').count, m: 0, until: Infinity }];
  const low = from instanceof Tiered ? from.coarse : null, runs: [THREE.BufferGeometry, number, number][] = [];
  let a = 0, b = 0;
  for (const { n, m, until } of pieces) {
    const run: typeof runs[0] | null = until > d ? [from, a, n] : m && low ? [low, b, m] : null;
    if (run && (!least || across(...run) > least)) runs.push(run);
    a += n; b += m;
  }
  const total = runs.reduce((s, r) => s + r[2], 0), out = new THREE.BufferGeometry();
  for (const [k, size, Type] of [['position', 3, Float32Array], ['normal', 3, Float32Array], ['uv', 2, Float32Array], ['color', 4, Uint8Array]] as const) {
    const all = new Type(total * size); let at = 0;
    for (const [of, start, n] of runs) { all.set((of.getAttribute(k).array as Float32Array).subarray(start * size, (start + n) * size), at); at += n * size; }
    out.setAttribute(k, new THREE.BufferAttribute(all, size, k === 'color'));
  }
  return weld(out);
}

/** The second longest side of what a run of triangles covers: how much of it there is to see. */
function across(g: THREE.BufferGeometry, from: number, n: number) {
  const box = new THREE.Box3(), v = new THREE.Vector3(), p = g.getAttribute('position'); for (let i = from; i < from + n; i++) box.expandByPoint(v.fromBufferAttribute(p, i));
  return box.getSize(v).toArray().sort((a, b) => b - a)[1]!;
}

/** From across the hall a pod is a pearl shell between two dark caps, on a sledge. */
function shell(): Part {
  const { W, D, C, foot, head, top, win } = POD, p = new Part(), cap = new Part();
  const oct = (o: number): V2[] => [[-W + C - o * 0.4, D + o], [W - C + o * 0.4, D + o], [W + o, D - C], [W + o, -D + C], [W - C + o * 0.4, -D - o], [-W + C - o * 0.4, -D - o], [-W - o, -D + C], [-W - o, D - C]];
  const stand = (o: number, y0: number, y1: number) => extrude(oct(o), y1 - y0, { bevel: 0 }).rotateX(-Math.PI / 2).translate(0, y0, 0);
  // (its sides are an open run from one edge of the front to the other)
  const round = oct(0), run = [round[0]!, ...round.slice(1).reverse()];
  cap.add('pearl', extrude(run, head - foot, { bevel: 0, caps: false, closed: false }).rotateX(-Math.PI / 2).translate(0, foot, 0)); cap.add('plum', stand(0.03, 0, foot)); cap.add('plum', stand(0.02, head, top - 0.05));
  // its front face, but for the window
  for (const s of [-1, 1]) cap.add('pearl', box(W - C - win.hw, head - foot, 0.02, 0, { open: ['+z', '+x', '-x', '+y', '-y'] }).translate(s * (win.hw + W - C) / 2, (head + foot) / 2, -D));
  p.merge(new Part().merge(cap, 0, -POD.pivotQ.y, -POD.pivotQ.z), 0, POD.PH, 0, 0, POD.REST);
  p.add('plum', box(1.9, 0.2, 2.8, 0, { open: ['-y'] }).translate(0, 0.12, 0.4));
  p.add('pearl', box(1.86, 0.24, 0.2, 0, { open: ['-y', '+z'] }).translate(0, 0.12, -1.12));
  return p;
}
/** What stands for the hinges and clamps on the plain pod: they break its outline, but have too many small parts of their own. */
function clasps(): Part {
  const p = new Part(), { W, D } = POD;
  for (const [s, y] of [[-1, 0.55], [-1, 1.75], [1, 0.72], [1, 1.6]] as const) p.add('plum', box(0.28, 0.27, 0.28, 0).translate(s * (W - 0.07), y, -D + 0.08), { shade: 0.55 });
  return new Part().merge(new Part().merge(p, 0, -POD.pivotQ.y, -POD.pivotQ.z), 0, POD.PH, 0, 0, POD.REST);
}
/** A canopy laid back with its capsule. */
const reclined = (g: THREE.BufferGeometry) => g.translate(0, -POD.pivotQ.y, -POD.pivotQ.z).rotateX(POD.REST).translate(0, POD.PH, 0);
const triangles = (g: THREE.BufferGeometry) => (g.index ?? g.getAttribute('position')).count / 3;

let shapes: { bodies: THREE.BufferGeometry[]; panes: THREE.BufferGeometry[] } | null = null;
/** the three bodies, then the panes: near and far, a grown sleeper's and a child's */
function versions() {
  if (shapes) return shapes;
  const whole = podBody({ occupant: 'adult', tablet: false }).bake();
  const pane = (child: boolean, coarse: boolean) => weld(reclined(canopy({ occupant: child ? 'child' : 'adult' }, coarse)));
  return shapes = { bodies: [seenFrom(whole, 2.5), seenFrom(join(whole, clasps().bake()), 40, 0.25), seenFrom(shell().bake(), 99)], panes: [pane(false, false), pane(true, false), pane(false, true), pane(true, true)] };
}
/** triangles in each version of the pod, canopy and all */
export const podTriangles = () => { const { bodies, panes } = versions(); return [triangles(bodies[0]!) + triangles(panes[0]!), triangles(bodies[1]!) + triangles(panes[0]!), triangles(bodies[2]!) + triangles(panes[2]!)]; };

/** A batch whose pods change version with their distance from the eye that is drawing them. */
class Bank extends THREE.BatchedMesh {
  private had: Int8Array;
  private from = new THREE.Vector3(Infinity, 0, 0);
  private ids: number[];
  /** `pick`: which shape stands for a version of a slot */
  constructor(shapes: THREE.BufferGeometry[], material: THREE.Material, private slots: BankSlot[], private pick: (version: number, s: BankSlot) => number) {
    super(slots.length, shapes.reduce((s, q) => s + q.getAttribute('position').count, 0), shapes.reduce((s, q) => s + q.index!.count, 0), material);
    this.ids = shapes.map((q) => this.addGeometry(q));
    this.had = new Int8Array(slots.length).fill(-1);
    const m = new THREE.Matrix4();
    for (const s of slots) this.setMatrixAt(this.addInstance(this.ids[pick(2, s)]!), m.makeRotationY(s.yaw).setPosition(s.x, s.y, s.z));
    this.userData.noShadow = true; this.receiveShadow = true;
  }
  override onBeforeRender(...args: Parameters<THREE.BatchedMesh['onBeforeRender']>) {
    const eye = _eye.setFromMatrixPosition(args[2].matrixWorld);
    if (eye.distanceToSquared(this.from) > 0.09) {
      this.from.copy(eye);
      this.slots.forEach((s, i) => {
        // (a pod between two versions keeps the one it has)
        const d = Math.hypot(eye.x - s.x, eye.y - s.y - 1.2, eye.z - s.z), had = this.had[i]!, slack = (l: number) => had >= 0 && had <= l ? 0.6 : 0;
        const l = d < NEAR + slack(0) ? 0 : d < FAR + slack(1) ? 1 : 2;
        if (l !== had) { this.had[i] = l; this.setGeometryIdAt(i, this.ids[this.pick(l, s)]!); }
      });
    }
    super.onBeforeRender(...args);
  }
}
const _eye = new THREE.Vector3();

export class PodBank {
  readonly bodies: Bank;
  readonly panes: Bank;
  private version = -1; private animUntil = -1;

  constructor(private g: Game, private slots: BankSlot[]) {
    ensurePodMaterials(g.mats);
    const mats = g.mats as Record<string, THREE.Material>, { bodies, panes } = versions();
    this.bodies = new Bank(bodies, mats[BAY_RING]!, slots, (l) => l);
    this.panes = new Bank(panes, mats.podCanopy!, slots, (l, s) => (l === 2 ? 2 : 0) + (s.child ? 1 : 0));
    slots.forEach(({ lamp }, i) => this.panes.setColorAt(i, _c.copy(ASLEEP).multiplyScalar(lamp ?? 1)));
    this.bodies.name = 'pod-bank'; this.panes.name = 'pod-bank-canopies';
    for (const mesh of [this.bodies, this.panes]) { g.scene.add(mesh); g.tagZone(mesh, new THREE.Vector3(0, 1, -10)); }
  }

  update() {
    const sl = this.g.sleepers;
    if (sl.version !== this.version || sl.t < this.animUntil) { this.version = sl.version; this.light(); }
  }

  /** every pod's lamps from its sleeper's state; a loss animates for a few seconds */
  private light() {
    const sl = this.g.sleepers; let anim = -1;
    this.slots.forEach(({ sleeper, lamp }, i) => {
      if (sl.state[sleeper] !== Pod.Lost) { this.panes.setColorAt(i, _c.copy(ASLEEP).multiplyScalar(lamp ?? 1)); return; }
      const age = sl.t - sl.changed[sleeper]!;
      if (age < 0.25) _c.copy(LOST_HOT);
      else if (age < 1.6) _c.copy(LOST_HOT).lerp(LOST_RED, (age - 0.25) / 1.35);
      else _c.copy(LOST_RED).lerp(DARK, Math.min(1, (age - 1.6) / 4));
      if (age < 6) anim = Math.max(anim, sl.changed[sleeper]! + 6);
      this.panes.setColorAt(i, _c);
    });
    this.animUntil = anim;
  }
}
const _c = new THREE.Color();

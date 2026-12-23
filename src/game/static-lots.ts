// A level's static geometry on its way to the screen. A Lot is the shapes that become one
// mesh; a Load is that mesh's data, welded and cut into cells, which can cross from a worker to the page.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cook } from '../render/later';
import { CellMesh, Tiered, packCells, type Cell } from '../render/tiers';
import { weld } from '../render/weld';

type Numbers = Float32Array | Int16Array | Uint8Array | Uint16Array | Uint32Array;
interface Column { name: string; size: number; normalized: boolean; array: Numbers }
export interface Load {
  columns: Column[]; index: Numbers | null;
  /** per cell: its box, how many near and far steps it has, then the steps' distances and where each begins */
  cells: Float64Array | null;
}

/** What `lots` needs to know of a mesh before its triangles exist: enough to choose its shader and size its draws. */
export interface Frame { like: [name: string, size: number, normalized: boolean, bytes: number][]; cells: number }
export const frameOf = ({ columns, cells }: Load): Frame => ({ like: columns.map((c) => [c.name, c.size, c.normalized, c.array.BYTES_PER_ELEMENT]), cells: cells ? cells[0]! : -1 });

/** One lot's mesh data. Shapes not yet made are made here, for this reading only. `part`: some of a lot that is drawn cell by cell. */
export function pack(parts: THREE.BufferGeometry[], part = false): Load {
  const real = parts.map(cook).filter((g) => g.getAttribute('position').count > 0);
  // Shapes that know when to give way to coarser ones are drawn cell by cell (render/tiers.ts); the ring's other dense
  // rooms are at least welded: stored as loose triangles they'd fill a GPU.
  let geometry: THREE.BufferGeometry, cells: Cell[] | null = null;
  const dense = real[0]!.getAttribute('color')?.itemSize === 4;
  if (part || (dense && real.some((g) => g instanceof Tiered))) ({ cells, geometry } = packCells(real));
  else { const merged = mergeGeometries(real, false)!; geometry = dense ? weld(merged) : merged; }
  return {
    columns: Object.entries(geometry.attributes).map(([name, a]) => ({ name, size: a.itemSize, normalized: a.normalized, array: a.array as Numbers })),
    index: geometry.index ? geometry.index.array as Numbers : null,
    cells: cells && flat(cells),
  };
}
/** A lot made in parts, as one mesh's data. A cell that two parts had shapes in is there twice, which costs nothing: it's one draw all the same. */
export function whole(parts: readonly Load[]): Load {
  if (parts.length === 1) return parts[0]!;
  const sum = (of: (l: Load) => number) => parts.reduce((s, l) => s + of(l), 0);
  const columns = parts[0]!.columns.map((c, i) => { const array = new (c.array.constructor as new (n: number) => Numbers)(sum((l) => l.columns[i]!.array.length)); let at = 0; for (const l of parts) { array.set(l.columns[i]!.array, at); at += l.columns[i]!.array.length; } return { ...c, array }; });
  const index = new Uint32Array(sum((l) => l.index!.length)), cells = [new Float64Array([sum((l) => l.cells![0]!)])]; let vertex = 0, at = 0;
  for (const { index: own, cells: flat, columns: [first] } of parts) {
    for (let i = 0, n = own!.length; i < n; i++) index[at + i] = own![i]! + vertex;
    // Each step says where it begins in the index.
    const moved = flat!.slice(1); for (let k = 0; k < moved.length;) { const near = moved[k + 6]!, far = moved[k + 7]!, a = k + 8 + near, b = a + near + 1 + far; for (let i = a; i <= a + near; i++) moved[i]! += at; for (let i = b; i <= b + far; i++) moved[i]! += at; k = b + far + 1; }
    cells.push(moved); vertex += first!.array.length / first!.size; at += own!.length;
  }
  const out = new Float64Array(cells.reduce((s, c) => s + c.length, 0)); let to = 0; for (const c of cells) { out.set(c, to); to += c.length; }
  return { columns, index, cells: out };
}
function flat(cells: Cell[]) {
  const out = [cells.length];
  for (const { box: { min, max }, near, nearAt, far, farAt } of cells) out.push(min.x, min.y, min.z, max.x, max.y, max.z, near.length, far.length, ...near, ...nearAt, ...far, ...farAt);
  return Float64Array.from(out);
}
export function cellsOf(flat: Float64Array): Cell[] {
  let at = 1; const take = (n: number) => flat.subarray(at, (at += n));
  return Array.from({ length: flat[0]! }, () => {
    const [x0, y0, z0, x1, y1, z1, near, far] = take(8) as unknown as number[], box = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
    return { box, sphere: box.getBoundingSphere(new THREE.Sphere()), near: Float32Array.from(take(near!)), nearAt: Uint32Array.from(take(near! + 1)), far: Float32Array.from(take(far!)), farAt: Uint32Array.from(take(far! + 1)) };
  });
}
/** What may cross to the page without being copied. */
export const cargo = (l: Load) => [...l.columns.map((c) => c.array.buffer), ...(l.index ? [l.index.buffer] : []), ...(l.cells ? [l.cells.buffer] : [])] as ArrayBuffer[];

/** The mesh with nothing in it yet: it has its place, its name and its material, and the shader can be compiled for it. */
export function emptyMesh(frame: Frame, material: THREE.Material): THREE.Mesh {
  if (frame.cells >= 0) { const m = new CellMesh(frame.cells, material); columnsInto(m.geometry, frame); return m; }
  const g = new THREE.BufferGeometry(); columnsInto(g, frame); return new THREE.Mesh(g, material);
}
function columnsInto(g: THREE.BufferGeometry, { like }: Frame) {
  for (const name of Object.keys(g.attributes)) g.deleteAttribute(name);
  for (const [name, size, normalized, bytes] of like) g.setAttribute(name, new THREE.BufferAttribute(new (bytes === 1 ? Uint8Array : bytes === 2 ? Int16Array : Float32Array)(size * 3), size, normalized));
}
export function fillMesh(mesh: THREE.Mesh, load: Load) {
  const g = new THREE.BufferGeometry();
  for (const { name, size, normalized, array } of load.columns) g.setAttribute(name, new THREE.BufferAttribute(array, size, normalized));
  if (load.index) g.setIndex(new THREE.BufferAttribute(load.index, 1));
  if (mesh instanceof CellMesh) { mesh.fill(cellsOf(load.cells!), g); return; }
  g.computeBoundingSphere(); g.computeBoundingBox();
  mesh.geometry.dispose(); mesh.geometry = g;
}

/** The pieces that make one mesh, and all that is said about it. */
export interface Lot { mat: string; zone?: string; batch?: string; cast: boolean; of: number[] }

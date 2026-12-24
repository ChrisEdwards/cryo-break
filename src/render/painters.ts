// Textures painted in code, off the main thread while a level loads. A texture exists at once and gets its pixels when
// its painter is done; `paintsDry` is the moment to draw the first frame. Outside a load (or without workers: tests,
// node) a job is painted in place, so nothing ever shows up blank.
import type * as THREE from 'three';
import { breathe } from '../boot/breathe';
import { paint, washBrushes, type Painted, type PaintJob } from './paint-jobs';

interface Task { id: number; job: PaintJob; again?: () => PaintJob; done: (p: Painted) => void; by: Painter }
/** Jobs painted since the studio opened, and jobs ordered. */
export const easels = { done: 0, asked: 0 };
interface Painter { worker: Worker; ready: boolean; load: number }
let open = false, shut = false, painters: Painter[] = [], next = 0, settled: (() => void)[] = [], arrived: (() => void)[] = [];
const tasks = new Map<number, Task>(), owed = new Map<THREE.Texture, Task>();

/**
 * A level starts to load: jobs may go to workers until `paintsDry`. Call it as early as you can, and wait for `staffed`
 * before keeping the page busy: a message to a worker that is still starting lies there until the page has a moment.
 */
export function openStudio() {
  if (open || typeof Worker === 'undefined') return;
  open = true; easels.done = easels.asked = 0;
  // One core stays with the page, one with the GPU's process.
  const most = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 2));
  while (painters.length < most) hire();
}
/** The painters are at their easels (or it's taking so long that waiting costs more than it saves). */
export const staffed = () => Promise.race([new Promise<void>((r) => { arrived.push(r); if (painters.every((p) => p.ready)) r(); }), new Promise<void>((r) => setTimeout(r, 400))]);

/** Nothing here will be drawn (a worker that builds a level for its geometry): textures stay blank. */
export function shutStudio() { shut = true; }
export const studioShut = () => shut;

/** Whether a job would go to a worker. */
export const studioOpen = () => open && !shut;
/** Paint, and hand over the pixels: now, or before `paintsDry` resolves. `fills` are the textures waiting for them.
 * `give`: what the job hands over for good, and how to make the job again should its painter fail. */
export function commission(job: PaintJob, fills: THREE.Texture[], done: (p: Painted) => void, give?: { away: Transferable[]; again: () => PaintJob }) {
  if (shut) return;
  if (!open) { done(paint(job)); return; }
  const by = painters.reduce((x, y) => (y.load < x.load ? y : x)), task: Task = { id: next++, job, again: give?.again, done, by };
  for (const t of fills) owed.set(t, task);
  // Dealt out at once, not as they fall idle: the page is too busy to hear that one has.
  easels.asked++; tasks.set(task.id, task); by.load += cost(job); by.worker.postMessage({ id: task.id, job }, give?.away ?? []);
}
/** About how many ms a job takes. */
const cost = (job: PaintJob) => (job.kind === 'weather' || job.kind === 'skin' ? (job.kind === 'skin' ? job.size : job.args[0]) ** 2 / 7000 : job.kind === 'pattern' ? { ice: 500, rime: 370, ripple: 120 }[job.name] : job.kind === 'deck' ? 25 : 110);

const chores: (() => void)[] = [];
/** Pixels the page has to work out itself (they hang on functions, or a canvas). While a level loads they wait until
 * everything else is under way: then they fill time the page would spend waiting for painters and shaders. `work` fills
 * arrays that a texture already holds. */
export function chore(work: () => void) { if (shut) return; if (open) chores.push(work); else work(); }

const promised: Promise<unknown>[] = [];
/** Pixels on their way from somewhere else: the first frame waits for them too. */
export function owe(pixels: Promise<unknown>) { pixels.catch(() => {}); promised.push(pixels); }

/** Do something with a texture's pixels as soon as it has them: now, or, while a level loads, before `paintsDry` resolves. */
export function whenPainted(t: THREE.Texture, work: () => void) {
  if (shut) return;
  const task = owed.get(t); if (!task) { work(); return; }
  const { done } = task; task.done = (p) => { done(p); work(); };
}
/** Every job is done. Lets the workers go, and their scratch memory with them. */
export async function paintsDry() {
  while (chores.length) { chores.shift()!(); await breathe(); }
  const from = performance.now();
  if (tasks.size) await new Promise<void>((r) => settled.push(r));
  await Promise.all(promised.splice(0));
  performance.measure('load:waited for paint', { start: from });
  open = false; for (const p of painters) p.worker.terminate(); painters = [];
  washBrushes();
}

function hire() {
  const painter: Painter = { worker: new Worker(new URL('./paint.worker.ts', import.meta.url), { type: 'module' }), ready: false, load: 0 };
  painter.worker.onmessage = ({ data }: MessageEvent<{ id: number; made: Painted } | 'ready'>) => {
    if (data !== 'ready') { const task = tasks.get(data.id); if (task) finish(task, data.made); return; }
    painter.ready = true; if (painters.every((p) => p.ready)) for (const r of arrived.splice(0)) r();
  };
  // A worker that can't start or throws: do its work here, and don't send it more.
  painter.worker.onerror = (e) => {
    e.preventDefault(); console.warn('painters: a worker failed, painting on the page instead:', e.message);
    painters = painters.filter((p) => p !== painter); painter.worker.terminate();
    if (!painters.length) open = false;
    for (const task of [...tasks.values()]) if (task.by === painter) finish(task, paint(task.again?.() ?? task.job));
  };
  painters.push(painter);
}
function finish(task: Task, made: Painted) {
  if (!tasks.delete(task.id)) return;
  easels.done++;
  for (const [t, k] of owed) if (k === task) owed.delete(t);
  task.done(made);
  if (!tasks.size) for (const r of settled.splice(0)) r();
}

/** Give a square RGBA DataTexture its pixels. */
export function fill(t: THREE.DataTexture, px: Uint8Array | Uint8ClampedArray) {
  t.image.data = px as Uint8Array; t.image.width = t.image.height = Math.sqrt(px.length / 4);
  t.needsUpdate = true;
}

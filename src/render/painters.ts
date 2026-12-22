// Textures painted in code, off the main thread while a level loads. A texture exists at once and gets its pixels when
// its painter is done; `paintsDry` is the moment to draw the first frame. Outside a load (or without workers: tests,
// node) a job is painted in place, so nothing ever shows up blank.
import type * as THREE from 'three';
import { paint, washBrushes, type Painted, type PaintJob } from './paint-jobs';

interface Task { id: number; job: PaintJob; done: (p: Painted) => void }
let open = false, shut = false, workers: Worker[] = [], idle: Worker[] = [], next = 0, settled: (() => void)[] = [];
const waiting: Task[] = [], running = new Map<number, { task: Task; worker: Worker }>(), owed = new Map<THREE.Texture, Task>();

/** A level starts to load: jobs may go to workers until `paintsDry`. */
export function openStudio() { open = typeof Worker !== 'undefined'; }

/** Nothing here will be drawn (a worker that builds a level for its geometry): textures stay blank. */
export function shutStudio() { shut = true; }

/** Paint, and hand over the pixels: now, or before `paintsDry` resolves. `fills` are the textures waiting for them. */
export function commission(job: PaintJob, fills: THREE.Texture[], done: (p: Painted) => void) {
  if (shut) return;
  if (!open) { done(paint(job)); return; }
  const task: Task = { id: next++, job, done };
  for (const t of fills) owed.set(t, task);
  // Skins take longest by far: start them first, so the last worker isn't left alone with one.
  if (job.kind === 'weather') waiting.unshift(task); else waiting.push(task);
  staff(); hand();
}
/** For code that reads a texture's pixels back while the level is still loading: paint it here and now if it's still owed. */
export function needPixels(t: THREE.Texture) { const task = owed.get(t); if (task) finish(task, paint(task.job)); }

/** Every job is done. Lets the workers go, and their scratch memory with them. */
export async function paintsDry() {
  const from = performance.now();
  if (waiting.length || running.size) await new Promise<void>((r) => settled.push(r));
  performance.measure('load:waited for paint', { start: from });
  open = false; for (const w of workers) w.terminate(); workers = []; idle = [];
  washBrushes();
}

function staff() {
  // One core stays with the page, one with the GPU's process.
  const most = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 2));
  if (workers.length >= most || idle.length) return;
  const w = new Worker(new URL('./paint.worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = ({ data }: MessageEvent<{ id: number; made: Painted }>) => { const r = running.get(data.id); idle.push(w); if (r) finish(r.task, data.made); hand(); };
  // A worker that can't start or throws: do its work here, and don't send it more.
  w.onerror = (e) => {
    e.preventDefault(); console.warn('painters: a worker failed, painting on the page instead:', e.message);
    workers = workers.filter((x) => x !== w); idle = idle.filter((x) => x !== w); w.terminate();
    for (const { task, worker } of [...running.values()]) if (worker === w) finish(task, paint(task.job));
    if (!workers.length) for (const task of [...waiting]) finish(task, paint(task.job));
    hand();
  };
  workers.push(w); idle.push(w);
}
function hand() {
  while (idle.length && waiting.length) { const worker = idle.pop()!, task = waiting.shift()!; running.set(task.id, { task, worker }); worker.postMessage({ id: task.id, job: task.job }); }
}
function finish(task: Task, made: Painted) {
  const at = waiting.indexOf(task);
  if (at >= 0) waiting.splice(at, 1); else if (!running.delete(task.id)) return;
  for (const [t, k] of owed) if (k === task) owed.delete(t);
  task.done(made);
  if (!waiting.length && !running.size) { for (const r of settled) r(); settled = []; }
}

/** Give a square RGBA DataTexture its pixels. */
export function fill(t: THREE.DataTexture, px: Uint8Array | Uint8ClampedArray) {
  t.image.data = px as Uint8Array; t.image.width = t.image.height = Math.sqrt(px.length / 4);
  t.needsUpdate = true;
}

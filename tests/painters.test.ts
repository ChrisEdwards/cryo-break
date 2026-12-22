// Textures painted by workers while a level loads (src/render/painters.ts), with the worker replaced by one we drive.
import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { paint, type PaintJob } from '../src/render/paint-jobs';

const job: PaintJob = { kind: 'recipe', name: 'rubber' };
class FakeWorker {
  static made: FakeWorker[] = [];
  sent: { id: number; job: PaintJob }[] = []; stopped = false;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: ((e: { message: string; preventDefault(): void }) => void) | null = null;
  constructor() { FakeWorker.made.push(this); }
  postMessage(m: { id: number; job: PaintJob }) { this.sent.push(m); }
  terminate() { this.stopped = true; }
  answer() { const { id, job: j } = this.sent.at(-1)!; this.onmessage!({ data: { id, made: paint(j) } }); }
}
const studio = async () => {
  vi.resetModules(); FakeWorker.made = []; vi.stubGlobal('Worker', FakeWorker);
  return import('../src/render/painters');
};
const blank = () => new THREE.DataTexture(null, 1, 1);
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('paints in place unless a level is loading', async () => {
  const p = await studio(), t = blank();
  p.commission(job, [t], (px) => p.fill(t, px.albedo!));
  expect(FakeWorker.made.length).toBe(0);
  expect([t.image.width, t.version]).toEqual([512, 1]);
});

it('waits for every painter, then lets them go', async () => {
  const p = await studio(), t = blank(); let dry = false;
  p.openStudio(); p.commission(job, [t], (px) => p.fill(t, px.albedo!));
  const wait = p.paintsDry().then(() => { dry = true; });
  await Promise.resolve();
  expect([dry, t.version]).toEqual([false, 0]);
  FakeWorker.made[0]!.answer(); await wait;
  expect([t.image.width, FakeWorker.made[0]!.stopped]).toEqual([512, true]);
});

it('paints a texture at once for code that must read it, and ignores the late copy', async () => {
  const p = await studio(), t = blank(); let times = 0;
  p.openStudio(); p.commission(job, [t], (px) => { times++; p.fill(t, px.albedo!); });
  p.needPixels(t); expect(t.image.width).toBe(512);
  FakeWorker.made[0]!.answer(); await p.paintsDry();
  expect(times).toBe(1);
});

it('does the work on the page when a worker fails', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const p = await studio(), t = blank();
  p.openStudio(); p.commission(job, [t], (px) => p.fill(t, px.albedo!));
  FakeWorker.made[0]!.onerror!({ message: 'no', preventDefault() {} });
  await p.paintsDry(); expect(t.image.width).toBe(512);
});

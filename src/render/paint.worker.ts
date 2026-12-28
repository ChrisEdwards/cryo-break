import { paint, type PaintJob } from './paint-jobs';
import { signFont } from './sign-font';

const lettered = signFont();

addEventListener('message', ({ data: { id, job } }: MessageEvent<{ id: number; job: PaintJob }>) => {
  // Thrown outside the promise, so the page hears of a failure as this worker's error.
  lettered.then(() => work(id, job)).catch((e) => setTimeout(() => { throw e; }));
});
function work(id: number, job: PaintJob) {
  const start = performance.now(), made = paint(job); performance.measure(`paint: ${job.kind} ${'name' in job ? job.name : ''}`, { start });
  (postMessage as (m: unknown, t: Transferable[]) => void)({ id, made }, Object.values(made).map((a) => a.buffer));
}
// A worker's first canvas waits until the page has a moment, and skins come on one: have it now, while the page waits for "ready".
if (typeof OffscreenCanvas !== 'undefined') { const c = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })!; c.drawImage(c.canvas.transferToImageBitmap(), 0, 0); c.getImageData(0, 0, 1, 1); }
// Not before this script has run to its end: until then the page puts messages to it aside, and hands them on when next idle.
setTimeout(() => postMessage('ready'));

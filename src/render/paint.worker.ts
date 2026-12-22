import { paint, type PaintJob } from './paint-jobs';

addEventListener('message', ({ data: { id, job } }: MessageEvent<{ id: number; job: PaintJob }>) => {
  const made = paint(job);
  (postMessage as (m: unknown, t: Transferable[]) => void)({ id, made }, Object.values(made).map((a) => a.buffer));
});
postMessage('ready');

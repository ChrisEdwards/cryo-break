import { paint, type PaintJob } from './paint-jobs';

addEventListener('message', ({ data: { id, job } }: MessageEvent<{ id: number; job: PaintJob }>) => {
  const start = performance.now(), made = paint(job); performance.measure(`paint: ${job.kind} ${'name' in job ? job.name : ''}`, { start });
  (postMessage as (m: unknown, t: Transferable[]) => void)({ id, made }, Object.values(made).map((a) => a.buffer));
});
postMessage('ready');

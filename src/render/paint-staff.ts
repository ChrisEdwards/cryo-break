// Hiring painters (painters.ts).
import { hire, type Hired } from '../staff';

/** One core stays with the page, one with the GPU's process. */
export const paintersWanted = () => Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 2));
const hirePainter = () => hire(new Worker(new URL('./paint.worker.ts', import.meta.url), { type: 'module' }));
const ahead: Hired[] = [];
export function hirePaintersAhead() { while (ahead.length < paintersWanted()) ahead.push(hirePainter()); }
export const painter = () => ahead.shift() ?? hirePainter();

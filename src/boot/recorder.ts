// The load report: what each load did and when, written to this browser's storage as it goes, so that after a freeze it can
// still be read and copied. It never leaves the machine by itself.
import { counted, type Progress } from './progress';

export interface LoadRecord {
  at: string; level: string; address: string; browser: string; machine: string; gpu: string; screen: string; settings: string;
  /** How it ended: 'ready', 'failed: ...', 'graphics lost', 'left' (the page was closed). Empty: it never did. */
  ended: string;
  /** Once loaded, while shaders are still being got ready behind the title or the game: what it is doing. Empty again when that is over, or the page is closed. */
  after?: string;
  /** Seconds in, when this was last written. */
  seconds: number;
  /** What it was doing then. */
  doing: string;
  stages: string[];
  /** ms: the longest time the page couldn't answer */
  longestHold: number;
  /** The shaders that took longest, slowest first. */
  shaders: [name: string, seconds: number][];
  notes: string[];
  /** In play: the sound's buffer, and how often it has dropped out. */
  sound?: string;
}
const KEY = 'cryo-break.loads', KEEP = 4, EVERY = 500;

export const loadsBefore = (store: Pick<Storage, 'getItem'> = localStorage): LoadRecord[] => {
  try { const all = JSON.parse(store.getItem(KEY) ?? '[]') as LoadRecord[]; return Array.isArray(all) ? all : []; } catch { return []; }
};
/** The last load, if the page froze or crashed in it or soon after. */
export function unfinished(records: readonly LoadRecord[]): LoadRecord | null {
  const last = records[0]; return last && (!last.ended && last.seconds > 2 || last.after) ? last : null;
}

export class Recorder {
  readonly record: LoadRecord;
  private before: LoadRecord[];
  private wrote = -Infinity;
  constructor(level: string, private progress: Progress, facts: Pick<LoadRecord, 'address' | 'browser' | 'machine' | 'gpu' | 'screen' | 'settings'>, private store: Pick<Storage, 'getItem' | 'setItem'> = localStorage, private clock: () => number = () => performance.now()) {
    this.before = loadsBefore(store).slice(0, KEEP - 1);
    this.record = { at: new Date().toISOString(), level, ...facts, ended: '', seconds: 0, doing: '', stages: [], longestHold: 0, shaders: [], notes: [] };
  }
  note(text: string) { if (this.record.notes.length < 12) this.record.notes.push(text.slice(0, 400)); this.write(true); }
  /** Bring the record up to date. Storage is written a few times a second at most, or at once if it matters. */
  write(now = false) {
    const t = this.clock(); if (!now && t - this.wrote < EVERY) return;
    this.wrote = t;
    const { record: r, progress: p } = this, secs = (ms: number) => +(ms / 1000).toFixed(1), c = p.current;
    r.seconds = secs(t - p.began);
    r.doing = c ? `${c.name}${c.total ? ` ${counted(c)}` : ''}${c.note ? ` (${c.note})` : ''}` : 'done';
    r.stages = p.stages.map((s) => `${s.name}: ${s.state === 'waiting' ? 'not started' : `${counted(s) || s.state}, from ${secs(s.began - p.began)} s, ${s.state === 'done' ? `took ${secs(s.ended - s.began)} s` : `last moved at ${secs(s.moved - p.began)} s`}`}`);
    try { this.store.setItem(KEY, JSON.stringify([r, ...this.before])); } catch { /* storage full or off: the load matters more */ }
  }
  end(how: string) { const r = this.record; if (r.ended && r.ended !== 'ready') return; r.ended = r.ended ? `${r.ended}, then ${how}` : how; r.after = ''; this.write(true); }
  /** What goes on after the load, or '' when nothing does that could freeze the page. */
  follow(text: string) { this.record.after = text; this.write(true); }
}

/** The records as text to paste into a message. */
export function report(records: readonly LoadRecord[]): string {
  return ['CRYO-BREAK load report', ...records.map((r, i) => [
    `\n--- ${i === 0 ? 'this load' : `${i} before`} · ${r.at} · level ${r.level}`,
    `ended: ${r.ended ? `${r.ended}${r.after ? ' (froze, crashed or still open after it)' : ''}` : 'NEVER (page froze, crashed or is still loading)'} · ${r.seconds} s in · doing: ${r.after || r.doing}`,
    `graphics: ${r.gpu}`, `browser: ${r.browser}`, `machine: ${r.machine} · screen ${r.screen}`, `settings: ${r.settings} · ${r.address}`,
    ...r.stages.map((s) => `  ${s}`),
    `longest the page couldn't answer: ${r.longestHold} ms`,
    r.shaders.length ? `slowest shaders: ${r.shaders.map(([n, s]) => `${n} ${s} s`).join(', ')}` : '',
    r.sound ? `sound: ${r.sound}` : '',
    ...r.notes.map((n) => `note: ${n}`),
  ].filter(Boolean).join('\n'))].join('\n');
}

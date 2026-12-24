// How far a load has come. Every stage counts something real (bytes, sections, textures, shaders); the whole is their
// weighted sum. Nothing here ever goes back, and the whole isn't 100% before the last stage says it's done.
export type StageId = 'download' | 'engine' | 'level' | 'surfaces' | 'shaders' | 'frame' | 'shadows';

export interface Stage {
  readonly id: StageId;
  readonly name: string;
  /** Its share of the bar, against the other stages'. */
  readonly weight: number;
  state: 'waiting' | 'running' | 'done';
  /** Counted so far, of how many. `total` can grow while more work turns up; what is shown never falls for it. */
  done: number; total: number; open: boolean;
  /** 0..1, never less than it was */
  share: number;
  /** What it is on now: a file, a shader. */
  note: string;
  began: number; ended: number;
  /** When it last moved. */
  moved: number;
}

const STAGES: Record<StageId, readonly [name: string, weight: number]> = {
  download: ['Download', 30], engine: ['Start the engine', 6], level: ['Build the deck', 22], surfaces: ['Paint surfaces', 8],
  shaders: ['Compile shaders', 26], frame: ['Light the deck', 8], shadows: ['Compile moving shadows', 14],
};

export class Progress {
  readonly stages: Stage[];
  /** Called when anything changes. */
  onChange: (stage: Stage) => void = () => {};
  readonly began: number;
  private top = 0;
  constructor(ids: readonly StageId[], private clock: () => number = () => performance.now()) {
    this.began = clock();
    this.stages = ids.map((id) => ({ id, name: STAGES[id][0], weight: STAGES[id][1], state: 'waiting', done: 0, total: 0, open: false, share: 0, note: '', began: 0, ended: 0, moved: 0 }));
  }
  /** Null for a stage this load doesn't have. */
  stage(id: StageId) { return this.stages.find((s) => s.id === id) ?? null; }

  /** So much of a stage is done. The first count starts it. `open`: more may turn up, so `total` isn't shown yet, and the bar
   *  keeps room for it. */
  count(id: StageId, done: number, total: number, note = '', open = false) {
    const s = this.stage(id); if (!s || s.state === 'done') return;
    if (s.state === 'waiting') { s.state = 'running'; s.began = s.moved = this.clock(); }
    // Not less than was counted before, and no more than there is.
    const next = Math.max(s.done, Math.min(done, total)), share = total > 0 ? Math.min(1, next / total) * (open ? 0.6 : 1) : 0;
    if (next !== s.done || total !== s.total) s.moved = this.clock();
    s.done = next; s.total = total; s.open = open; s.share = Math.max(s.share, share); s.note = note;
    this.onChange(s);
  }
  finish(id: StageId) {
    const s = this.stage(id); if (!s || s.state === 'done') return;
    s.ended = s.moved = this.clock(); if (s.state === 'waiting') s.began = s.ended;
    s.state = 'done'; s.done = s.total; s.open = false; s.share = 1; if (id !== 'download') s.note = '';
    this.onChange(s);
  }
  get finished() { return this.stages.every((s) => s.state === 'done'); }
  /** 0..1 */
  get whole() {
    let sum = 0, all = 0; for (const s of this.stages) { sum += s.share * s.weight; all += s.weight; }
    return this.top = Math.max(this.top, all ? sum / all : 0);
  }
  /** What to print: whole numbers, and 100 only when every stage is done. */
  get percent() { return this.finished ? 100 : Math.min(99, Math.floor(this.whole * 100)); }
  /** The stage everything is waiting for: the first that is running and not done. */
  get current(): Stage | null { return this.stages.find((s) => s.state === 'running') ?? this.stages.find((s) => s.state === 'waiting') ?? null; }
  /** ms since anything moved */
  get still() { return this.clock() - Math.max(this.began, ...this.stages.map((s) => s.moved)); }
}

const MB = 1024 * 1024;
export const megabytes = (bytes: number) => (bytes / MB).toFixed(1);
/** "7.4 of 13.3 MB", "61 of 118", or "61" while nobody knows of how many */
export function counted(s: Stage): string {
  if (!s.total || s.id === 'engine') return '';
  if (s.id === 'level') return `${Math.floor(s.share * 100)}%`;
  if (s.open) return `${Math.floor(s.done)}`;
  return s.id === 'download' ? `${megabytes(s.done)} of ${megabytes(s.total)} MB` : `${Math.floor(s.done)} of ${s.total}`;
}

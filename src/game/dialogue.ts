// Dialogue director: decides WHEN (and whether) a SPARK / HALCYON line is spoken.
// The old queue was strictly first-in-first-out, so a hint could arrive long after you'd already done the thing
// ("Grab the wrench" with the wrench in your hand). Every line now carries a relevance check and a shelf life:
//  - a stale line is dropped before it starts, or cut short if it goes stale while playing;
//  - hints that wait too long behind other talk expire instead of arriving late;
//  - urgent combat call-outs jump the queue and interrupt idle hints;
//  - repeat call-outs ("it's frozen") have a cooldown and a play limit;
//  - delays run on the dialogue clock, so they pause with the game (no setTimeout).
// Pure logic with no three.js, so it is unit-tested headless (tests/dialogue.test.ts).

import type { Who } from '../audio/lines';

/** who speaks: SPARK (radio), HALCYON (station PA) or the player (the Engineer, inside the helmet) */
/** Briggs and the officer are only read so far: no voice has been cast for them. */
export type Speaker = Who | 'briggs' | 'officer';
/** chatter < hint < story < urgent. A higher rank plays first and may interrupt a lower-ranked hint or chatter. */
export type Priority = 'chatter' | 'hint' | 'story' | 'urgent';
const RANK: Record<Priority, number> = { chatter: 0, hint: 1, story: 2, urgent: 3 };
/** how long a line may wait to start before it is no longer timely (story lines always wait their turn) */
const SHELF: Record<Priority, number> = { chatter: 4, hint: 7, story: Infinity, urgent: 2.5 };

export interface LineOpts {
  /** still worth saying? checked before the line starts and every frame while it plays */
  valid?: () => boolean;
  /** once it starts, let it finish even if `valid` turns false (an urgent call-out can still interrupt a hint) */
  finish?: boolean;
  /** default: SPARK lines are hints, HALCYON lines are story */
  priority?: Priority;
  /** seconds (dialogue clock) before the line may start. Lines queued behind it don't wait: in a conversation, queue the lot when the first is due */
  after?: number;
  /** seconds of quiet before this line, from the end of the one before it, however long that one ran (a silence that means something) */
  pause?: number;
  /** seconds the line may wait once eligible; then it is dropped as stale */
  maxWait?: number;
  /** de-duplication id: the same key is never queued twice at once */
  key?: string;
  /** with key: seconds after it is spoken before it may be queued again */
  cooldown?: number;
  /** with key: total number of times it may ever be spoken */
  limit?: number;
  /** said in its place if the line goes stale before it starts (e.g. "…or that works") */
  instead?: { who?: Speaker; text: string };
  /** scene id: every line of one scene (a guided moment) can be counted with pending() and cut at once with cut() */
  group?: string;
  /** relative speech level and whether to play the speaker's radio/PA tone */
  volume?: number;
  cue?: boolean;
  /** called as the line starts (a scene cue timed to the words: the board drops as SPARK says it) */
  onStart?: () => void;
}

export interface Line { who: Speaker; text: string; opts: LineOpts; pr: Priority; rank: number; due: number; queuedAt: number; t: number; voiced: boolean }

/** what the director drives: subtitles + log + voice */
export interface DialogueSink {
  /** a line starts; returns true when a voice will be heard (the line then waits for it to finish) */
  start(line: Line): boolean;
  /** the line ended (finished or was cut); `cut` = it was interrupted, so stop any voice */
  end(line: Line, cut: boolean): void;
  /** is the voice for the current line still playing? */
  voiceBusy(): boolean;
}

export class Dialogue {
  queue: Line[] = [];
  current: Line | null = null;
  /** reading-time multiplier (DIALOGUE PACE setting) */
  pace = 1;
  clock = 0;
  private hold = 0;
  /** since the last line ended */
  private quiet = Infinity;
  private spoken = new Map<string, { n: number; at: number }>();
  constructor(private sink: DialogueSink) {}

  get speaking(): Speaker | null { return this.current?.who ?? null; }

  say(who: Speaker, text: string, opts: LineOpts = {}): boolean {
    const pr = opts.priority ?? (who === 'spark' ? 'hint' : 'story');
    if (opts.key) {
      const s = this.spoken.get(opts.key);
      if (s && opts.limit !== undefined && s.n >= opts.limit) return false;
      if (s && opts.cooldown !== undefined && this.clock - s.at < opts.cooldown) return false;
      if (this.queue.some((l) => l.opts.key === opts.key) || this.current?.opts.key === opts.key) return false;
    }
    if (this.current?.text === text || this.queue.some((l) => l.text === text)) return false;
    this.queue.push({ who, text, opts, pr, rank: RANK[pr], due: this.clock + (opts.after ?? 0), queuedAt: this.clock, t: 0, voiced: false });
    return true;
  }

  /** drop everything queued below a rank (on death: pending hints are meaningless) and cut a lower-ranked current line */
  flush(below: Priority = 'story') {
    const r = RANK[below];
    this.queue = this.queue.filter((l) => l.rank >= r);
    if (this.current && this.current.rank < r) this.finish(true);
  }

  /** how many lines of a scene are still queued or playing */
  pending(group: string) { return this.queue.filter((l) => l.opts.group === group).length + (this.current?.opts.group === group ? 1 : 0); }

  /** end a scene now: drop its queued lines and cut the one playing (a skipped guided moment). No grace, no `instead`. */
  cut(group: string) {
    this.queue = this.queue.filter((l) => l.opts.group !== group);
    if (this.current?.opts.group === group) { this.finish(true); this.hold = 0.15; }
  }

  /** forget all pending talk (restart) */
  clear() { this.queue = []; if (this.current) this.finish(true); this.hold = 0; }

  /** reading time for a line: ~15 chars/s with a 3 s floor, scaled by pace */
  readTime(text: string) { return Math.max(3, 1.2 + text.length / 15) * this.pace; }

  update(dt: number) {
    this.clock += dt;
    // 1. prune the queue: stale lines go (or are replaced by their `instead`), overdue lines expire
    const kept: Line[] = [];
    for (const l of this.queue) {
      const eligibleFor = this.clock - Math.max(l.due, l.queuedAt);
      const stale = l.opts.valid && !l.opts.valid();
      if (stale) {
        if (l.opts.instead) kept.push({ ...l, who: l.opts.instead.who ?? l.who, text: l.opts.instead.text, opts: { maxWait: 4 }, queuedAt: this.clock, due: this.clock });
        continue;
      }
      const shelf = l.opts.maxWait ?? SHELF[l.pr];
      if (this.clock >= l.due && eligibleFor > shelf) continue;
      kept.push(l);
    }
    this.queue = kept;

    // 2. the current line: cut if it went stale (after a short grace so it never just flickers) or if outranked
    const c = this.current;
    if (c) {
      c.t += dt;
      const top = this.next();
      if ((!c.opts.finish && c.opts.valid && !c.opts.valid() && c.t > 0.4) || (top && top.rank === RANK.urgent && c.rank <= RANK.hint)) { this.finish(true); this.hold = 0.15; }
      else {
        const read = this.readTime(c.text);
        const done = c.voiced ? (!this.sink.voiceBusy() && c.t > 1) || c.t > read * 2.5 : c.t > read;
        if (done) { this.finish(false); this.hold = 0.35; }
      }
    }
    if (this.current) return;
    this.quiet += dt;
    if (this.hold > 0) { this.hold -= dt; return; }

    // 3. start the most important eligible line (FIFO within a rank)
    const n = this.next();
    if (!n || this.quiet < (n.opts.pause ?? 0)) return;
    this.queue.splice(this.queue.indexOf(n), 1);
    this.current = n; n.t = 0;
    if (n.opts.key) { const s = this.spoken.get(n.opts.key); this.spoken.set(n.opts.key, { n: (s?.n ?? 0) + 1, at: this.clock }); }
    n.voiced = this.sink.start(n);
    n.opts.onStart?.();
  }

  private next(): Line | null {
    let best: Line | null = null;
    for (const l of this.queue) if (l.due <= this.clock && (!best || l.rank > best.rank)) best = l;
    return best;
  }
  private finish(cut: boolean) { const c = this.current!; this.current = null; this.quiet = 0; this.sink.end(c, cut); }
}

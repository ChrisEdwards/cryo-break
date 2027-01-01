// The recorded score: long ElevenLabs-composed tracks (scripts/music.ts -> public/music/), one per zone plus shared
// combat / purge tracks, mixed adaptively:
//  - every zone's EXPLORE track crossfades with the COMBAT track as threat rises and falls (with hysteresis, so a
//    single wasp doesn't flip the music back and forth);
//  - zone changes crossfade over a few seconds; a zone you return to resumes where it left off;
//  - tracks start, and loop back, at their BODY (where the music is already going: slow intros are skipped, so a
//    zone change never fades into near-silence); loops crossfade a second copy in a few seconds before the end;
//  - a track that has been parked never starts over: it picks up at the next of its sections (the manifest's `marks`),
//    or where it left off if it has none, so a run of short fights doesn't keep playing the same opening.
//  - a level names its tracks (LevelScript.tracks) and they are fetched one by one from its start; a track that still isn't
//    here when it's wanted leaves the old one playing until it is, so a slow connection is never a hole in the music.
// Audio streams through <audio> elements (decoding ~20 minutes of music to PCM would cost ~400 MB of RAM).
import type { CueId } from './score';

const XF = 3.5;            // loop crossfade, seconds
const ZONE_FADE = 2.5;     // zone change crossfade time constant-ish, seconds
const LATE = 30;          // the longest the old track waits for the new one to arrive, seconds
const COMBAT_IN = 0.28, COMBAT_OUT = 0.12, COMBAT_HOLD = 6; // intensity thresholds + seconds held after it drops
/** which combat track each zone's fights use (null: this cue plays on through them, or is the fight itself) */
const COMBAT_FOR: Record<CueId, string | null> = { hydro: 'hydro_battle', hydro_battle: null, forge: null, forge_battle_2: null, cryobay: 'combat', thaw: 'combat', atrium: 'combat', ward: 'combat', cold: 'combat', lift: null, purge: null, aftermath: null,
  foundry_cold: 'foundry_combat', foundry_combat: null, furnace: 'foundry_combat', titan: null, breach: null };
/** cues that are a fight: they hit at once instead of drifting in */
const BATTLE = new Set<string>(['forge_battle_2']);
/** the section after the one playing at `t`, or the first */
export const nextMark = (marks: number[], t: number) => marks.find((m) => m > t + 1) ?? marks[0] ?? t;

interface Manifest { tracks: Record<string, { file: string; bpm: number; seconds: number; body?: number; marks?: number[] }> }

/** A level's first track, fetched while the level loads: there is no sound engine to play it with before the first click. */
const early = new Map<string, HTMLAudioElement>();
const element = (url: string, preload: 'auto' | 'metadata') => { const el = new Audio(); el.crossOrigin = 'anonymous'; el.preload = preload; el.src = url; return el; };
export async function fetchFirst(base: string, cue: CueId) {
  try {
    const t = ((await (await fetch(base + 'manifest.json')).json()) as Manifest).tracks[cue], url = t && base + t.file;
    if (!url || early.has(url)) return;
    const el = element(url, 'auto'); if (t.body) el.currentTime = t.body;
    early.set(url, el);
  } catch { /* it will be asked for again when it is wanted */ }
}

/** one track: two media elements leapfrogging for a seamless loop, through one level-controlled gain */
class Deck {
  readonly level: GainNode;
  private els: HTMLAudioElement[] = [];
  private gains: GainNode[] = [];
  private wired = false;
  private cur = 0;
  private target = 0;
  private quietSince = -1e12;
  playing = false;
  private heard = false;
  constructor(private ctx: AudioContext, private out: AudioNode, url: string, private body = 0, private marks: number[] = []) {
    this.level = ctx.createGain(); this.level.gain.value = 0;
    for (let i = 0; i < 2; i++) {
      const el = (!i && early.get(url)) || element(url, i ? 'metadata' : 'auto'); if (!i) early.delete(url);
      el.addEventListener('loadedmetadata', () => { if (el.currentTime < this.body) el.currentTime = this.body; }, { once: true });
      const g = ctx.createGain(); g.gain.value = i === 0 ? 1 : 0;
      ctx.createMediaElementSource(el).connect(g); g.connect(this.level);
      this.els.push(el); this.gains.push(g);
    }
  }
  /** there is enough of it here to play */
  get ready() { const el = this.els[this.cur]!; return !!el.error || el.readyState >= 3 && !el.seeking; }
  /** part of the mix only while it plays: a level has up to ten of these */
  private wire(on: boolean) { if (on !== this.wired) { this.wired = on; if (on) this.level.connect(this.out); else this.level.disconnect(); } }
  /** fade toward a level; resumes playback if it was parked */
  fade(to: number, tc = ZONE_FADE / 3) {
    if (to === 0 && this.target > 0) this.quietSince = performance.now();
    this.target = to;
    this.level.gain.setTargetAtTime(to, this.ctx.currentTime, tc);
    if (to > 0 && !this.playing) {
      const el = this.els[this.cur];
      if (this.heard && this.marks.length) el.currentTime = nextMark(this.marks, el.currentTime);
      this.heard = true;
      this.playing = true;
      this.wire(true);
      void this.els[this.cur].play().catch(() => { this.playing = false; });
    }
  }
  tick() {
    // play() refused (autoplay policy before the first real click): keep asking until the page is allowed sound
    if (!this.playing && this.target > 0) { this.playing = true; void this.els[this.cur].play().catch(() => { this.playing = false; }); }
    if (!this.playing) return;
    // parked: fully faded out for a while -> stop decoding
    if (this.target === 0 && (performance.now() - this.quietSince) / 1000 > ZONE_FADE * 3) { this.els.forEach((e) => e.pause()); this.playing = false; this.wire(false); return; }
    const a = this.els[this.cur];
    if (a.duration && a.currentTime > a.duration - XF - 20) this.els[1 - this.cur]!.preload = 'auto'; // the copy it loops into
    if (a.duration && a.currentTime > a.duration - XF) {
      const n = 1 - this.cur, b = this.els[n], t = this.ctx.currentTime;
      b.currentTime = this.body; void b.play().catch(() => {});
      this.gains[n].gain.cancelScheduledValues(t); this.gains[n].gain.setValueAtTime(0, t); this.gains[n].gain.linearRampToValueAtTime(1, t + XF);
      this.gains[this.cur].gain.cancelScheduledValues(t); this.gains[this.cur].gain.setValueAtTime(1, t); this.gains[this.cur].gain.linearRampToValueAtTime(0, t + XF);
      const old = a; setTimeout(() => old.pause(), XF * 1000 + 200);
      this.cur = n;
    }
  }
  /** game pause: hold position */
  hold(p: boolean) { if (!this.playing) return; if (p) this.els.forEach((e) => e.pause()); else void this.els[this.cur].play().catch(() => {}); }
}

export class RecordedScore {
  private manifest: Manifest | null = null;
  private decks = new Map<string, Deck>();
  private cue: CueId = 'cryobay';
  private intensity = 0;
  private combat = false;
  private combatLow = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private last = 0;
  constructor(private ctx: AudioContext, private out: AudioNode, private base: string) {}

  async load(): Promise<boolean> {
    try {
      const r = await fetch(this.base + 'manifest.json');
      if (r.ok) this.manifest = (await r.json()) as Manifest;
    } catch { /* no recorded score: the synth score plays */ }
    return this.available;
  }
  get available() { return !!this.manifest && Object.keys(this.manifest.tracks).length > 0; }
  /** can this cue be played from recordings? */
  has(cue: CueId) { return !!this.manifest?.tracks[cue]; }

  private deck(id: string | null): Deck | null {
    if (!id || !this.manifest?.tracks[id]) return null;
    let d = this.decks.get(id);
    if (!d) { const t = this.manifest.tracks[id]; d = new Deck(this.ctx, this.out, this.base + t.file, t.body ?? 0, t.marks); this.decks.set(id, d); }
    return d;
  }

  private wanted: string[] = [];
  private fetching: { deck: Deck; since: number } | null = null;
  /** tracks that will be wanted, soonest first, each with the one its fights use */
  prepare(cues: readonly CueId[]) {
    this.wanted = [...new Set(cues.flatMap((c) => [c, COMBAT_FOR[c]]))].filter((id): id is string => !!id && !!this.manifest?.tracks[id]);
    if (!this.fetcher) this.fetcher = setInterval(() => this.fetchNext(), 250);
  }
  private fetcher: ReturnType<typeof setInterval> | null = null;
  /** one at a time, so they don't hold each other (or the voices) up */
  private fetchNext() {
    const f = this.fetching;
    if (f && !f.deck.ready && performance.now() - f.since < 15000) return;
    let id = this.wanted.shift(); while (id && this.decks.has(id)) id = this.wanted.shift();
    const deck = this.deck(id ?? null); this.fetching = deck && { deck, since: performance.now() };
    if (!deck && this.fetcher) { clearInterval(this.fetcher); this.fetcher = null; }
  }

  start() {
    if (this.timer) return;
    this.last = performance.now();
    this.timer = setInterval(() => this.tick(), 200);
    this.apply(true);
  }
  stop() {
    if (this.timer) clearInterval(this.timer); this.timer = null;
    this.waiting = null;
    for (const d of this.decks.values()) d.fade(0, 0.5);
  }
  setCue(c: CueId) { if (c === this.cue) return; this.cue = c; if (this.timer) this.apply(false); }
  setIntensity(v: number) { this.intensity = v; }
  pause(p: boolean) { for (const d of this.decks.values()) d.hold(p); }

  private tick() {
    const now = performance.now(), dt = (now - this.last) / 1000; this.last = now;
    if (this.waiting && (this.waiting.deck.ready || now > this.waiting.until)) { this.waiting.until = 0; this.apply(false); }
    const fight = this.fightTrack();
    if (fight && this.has(fight as CueId)) {
      if (!this.combat && this.intensity > COMBAT_IN) { this.combat = true; this.combatLow = 0; this.apply(false); }
      else if (this.combat) {
        this.combatLow = this.intensity < COMBAT_OUT ? this.combatLow + dt : 0;
        if (this.combatLow > COMBAT_HOLD) { this.combat = false; this.apply(false); }
      }
    } else if (this.combat) { this.combat = false; this.apply(false); }
    for (const d of this.decks.values()) d.tick();
  }

  private fightTrack() {
    return COMBAT_FOR[this.cue];
  }

  /** the track being waited for, and until when (ms) */
  private waiting: { deck: Deck; until: number } | null = null;
  /** set every deck's level for the current cue + combat state */
  private apply(first: boolean) {
    const explore = this.deck(this.cue), fight = this.combat ? this.deck(this.fightTrack()) : null;
    const want = new Map<Deck, number>();
    if (explore) want.set(explore, fight ? 0.12 : 1); // a whisper of the zone stays under the fight
    if (fight) want.set(fight, 1);
    // the new one isn't here yet: start it, and let what is playing go on till it is
    const lead = fight ?? explore, now = performance.now(), fadeTo = (d: Deck, to: number) => {
      // combat comes in fast (1 s), leaves slowly; zones crossfade over a few seconds
      d.fade(to, d === fight || (d === explore && BATTLE.has(this.cue)) ? 0.35 : first ? 0.05 : to > 0 ? ZONE_FADE / 3 : ZONE_FADE / 2);
    };
    if (lead) fadeTo(lead, 1);
    if (lead && !lead.ready) { if (this.waiting?.deck !== lead) this.waiting = { deck: lead, until: now + LATE * 1000 }; } else this.waiting = null;
    const hold = !!this.waiting && now < this.waiting.until;
    if (!hold) this.waiting = null;
    if (!hold) for (const d of this.decks.values()) if (d !== lead) fadeTo(d, want.get(d) ?? 0);
  }
}

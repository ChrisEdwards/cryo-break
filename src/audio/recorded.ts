// The recorded score: long ElevenLabs-composed tracks (scripts/music.ts -> public/music/), one per zone plus shared
// combat / purge tracks, mixed adaptively:
//  - every zone's EXPLORE track crossfades with the COMBAT track as threat rises and falls (with hysteresis, so a
//    single wasp doesn't flip the music back and forth);
//  - zone changes crossfade over a few seconds; a zone you return to resumes where it left off;
//  - tracks start, and loop back, at their BODY (where the music is already going: slow intros are skipped, so a
//    zone change never fades into near-silence); loops crossfade a second copy in a few seconds before the end;
//  - combat that has been quiet for a minute restarts from its body instead of mid-bar.
// Audio streams through <audio> elements (decoding ~20 minutes of music to PCM would cost ~400 MB of RAM).
import type { CueId } from './score';

const XF = 3.5;            // loop crossfade, seconds
const ZONE_FADE = 2.5;     // zone change crossfade time constant-ish, seconds
const COMBAT_IN = 0.28, COMBAT_OUT = 0.12, COMBAT_HOLD = 6; // intensity thresholds + seconds held after it drops
/** which combat track each zone's fights use (null: this cue is the whole story, e.g. the purge itself). With several, each new
 *  fight takes the next one, and a fight that outlasts its track moves on to the next instead of looping. */
const COMBAT_FOR: Record<CueId, string | string[] | null> = { forge: ['forge_fight', 'forge_fight_2'], forge_fight: null, forge_fight_2: null, cryobay: 'combat', thaw: 'combat', atrium: 'combat', ward: 'combat', cold: 'combat', lift: null, purge: null, aftermath: null,
  foundry_cold: 'foundry_combat', foundry_combat: null, furnace: 'foundry_combat', titan: null, breach: null };

interface Manifest { tracks: Record<string, { file: string; bpm: number; seconds: number; body?: number }> }

/** one track: two media elements leapfrogging for a seamless loop, through one level-controlled gain */
class Deck {
  readonly level: GainNode;
  private els: HTMLAudioElement[] = [];
  private gains: GainNode[] = [];
  private cur = 0;
  private target = 0;
  /** it has come round to its end since it was last asked */
  ended = false;
  private quietSince = -1e12;
  playing = false;
  constructor(private ctx: AudioContext, out: AudioNode, url: string, private body = 0) {
    this.level = ctx.createGain(); this.level.gain.value = 0; this.level.connect(out);
    for (let i = 0; i < 2; i++) {
      const el = new Audio(); el.src = url; el.preload = 'auto'; el.crossOrigin = 'anonymous';
      el.addEventListener('loadedmetadata', () => { if (el.currentTime < this.body) el.currentTime = this.body; }, { once: true });
      const g = ctx.createGain(); g.gain.value = i === 0 ? 1 : 0;
      ctx.createMediaElementSource(el).connect(g); g.connect(this.level);
      this.els.push(el); this.gains.push(g);
    }
  }
  /** fade toward a level; resumes playback if it was parked */
  fade(to: number, tc = ZONE_FADE / 3, restart = false) {
    if (to === 0 && this.target > 0) this.quietSince = performance.now();
    this.target = to;
    this.level.gain.setTargetAtTime(to, this.ctx.currentTime, tc);
    if (to > 0 && !this.playing) {
      if (restart) { this.els.forEach((e) => (e.currentTime = this.body)); this.cur = 0; this.gains[0].gain.value = 1; this.gains[1].gain.value = 0; }
      this.playing = true;
      void this.els[this.cur].play().catch(() => { this.playing = false; });
    }
  }
  /** seconds since this deck was last faded out (0 while audible) */
  get silentFor() { return this.target > 0 ? 0 : (performance.now() - this.quietSince) / 1000; }
  tick() {
    // play() refused (autoplay policy before the first real click): keep asking until the page is allowed sound
    if (!this.playing && this.target > 0) { this.playing = true; void this.els[this.cur].play().catch(() => { this.playing = false; }); }
    if (!this.playing) return;
    // parked: fully faded out for a while -> stop decoding
    if (this.target === 0 && (performance.now() - this.quietSince) / 1000 > ZONE_FADE * 3) { this.els.forEach((e) => e.pause()); this.playing = false; return; }
    const a = this.els[this.cur];
    if (a.duration && a.currentTime > a.duration - XF) {
      const n = 1 - this.cur, b = this.els[n], t = this.ctx.currentTime;
      b.currentTime = this.body; void b.play().catch(() => {});
      this.gains[n].gain.cancelScheduledValues(t); this.gains[n].gain.setValueAtTime(0, t); this.gains[n].gain.linearRampToValueAtTime(1, t + XF);
      this.gains[this.cur].gain.cancelScheduledValues(t); this.gains[this.cur].gain.setValueAtTime(1, t); this.gains[this.cur].gain.linearRampToValueAtTime(0, t + XF);
      this.ended = true;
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
  private turn = -1;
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
    if (!d) { const t = this.manifest.tracks[id]; d = new Deck(this.ctx, this.out, this.base + t.file, t.body ?? 0); this.decks.set(id, d); }
    return d;
  }

  start() {
    if (this.timer) return;
    this.last = performance.now();
    this.timer = setInterval(() => this.tick(), 200);
    this.apply(true);
  }
  stop() {
    if (this.timer) clearInterval(this.timer); this.timer = null;
    for (const d of this.decks.values()) d.fade(0, 0.5);
  }
  setCue(c: CueId) { if (c === this.cue) return; this.cue = c; if (this.timer) this.apply(false); }
  setIntensity(v: number) { this.intensity = v; }
  pause(p: boolean) { for (const d of this.decks.values()) d.hold(p); }

  private tick() {
    const now = performance.now(), dt = (now - this.last) / 1000; this.last = now;
    const fight = this.fightTrack();
    if (fight && this.has(fight as CueId)) {
      if (this.combat && Array.isArray(COMBAT_FOR[this.cue]) && this.deck(fight)?.ended) { this.next(); this.apply(false); }
      if (!this.combat && this.intensity > COMBAT_IN) { this.next(); this.combat = true; this.combatLow = 0; this.apply(false); }
      else if (this.combat) {
        this.combatLow = this.intensity < COMBAT_OUT ? this.combatLow + dt : 0;
        if (this.combatLow > COMBAT_HOLD) { this.combat = false; this.apply(false); }
      }
    } else if (this.combat) { this.combat = false; this.apply(false); }
    for (const d of this.decks.values()) d.tick();
  }

  private fightTrack() {
    const f = COMBAT_FOR[this.cue];
    return Array.isArray(f) ? f[Math.max(0, this.turn) % f.length] : f;
  }
  private next() {
    this.turn++;
    const d = this.deck(this.fightTrack()); if (d) d.ended = false;
  }

  /** set every deck's level for the current cue + combat state */
  private apply(first: boolean) {
    const explore = this.deck(this.cue), fight = this.combat ? this.deck(this.fightTrack()) : null;
    const want = new Map<Deck, number>();
    if (explore) want.set(explore, fight ? 0.12 : 1); // a whisper of the zone stays under the fight
    if (fight) want.set(fight, 1);
    for (const d of this.decks.values()) {
      const to = want.get(d) ?? 0;
      // combat comes in fast (1 s), leaves slowly; zones crossfade over a few seconds
      const tc = d === fight ? 0.35 : first ? 0.05 : to > 0 ? ZONE_FADE / 3 : ZONE_FADE / 2;
      d.fade(to, tc, d === fight && d.silentFor > 60);
    }
  }
}

// Spoken dialogue. Recorded performances (ElevenLabs, made by scripts/voices.ts, listed in public/voice/manifest.json)
// play through the audio engine's character chains (see AudioEngine.playLine). Any line without a recording, or a
// browser where the clip can't load, falls back to the browser's speech engine with a per-character voice;
// with neither, subtitles time themselves by reading speed.
import { audio } from './index';
import { lineKey, type Who } from './lines';

export type VoiceWho = Who;

const PREFS: Record<VoiceWho, { names: string[]; pitch: number; rate: number }> = {
  // SPARK: quick, bright, a little clipped
  spark: { names: ['Daniel', 'Google UK English Male', 'Aaron', 'Arthur', 'Alex', 'Tom', 'Microsoft Ryan', 'Microsoft Guy', 'Microsoft David'], pitch: 1.2, rate: 1.08 },
  // the station AI: slow, soft, unhurried
  halcyon: { names: ['Samantha', 'Serena', 'Google UK English Female', 'Karen', 'Moira', 'Microsoft Sonia', 'Microsoft Aria', 'Microsoft Zira'], pitch: 0.8, rate: 0.86 },
  // the Engineer: a low, unhurried American man of few words (never SPARK's voice: a different name list, and lower)
  player: { names: ['Alex', 'Fred', 'Google US English', 'Microsoft Mark', 'Microsoft David', 'Microsoft Guy', 'Tom', 'Aaron'], pitch: 0.72, rate: 0.9 },
};

const BASE = (import.meta.env?.BASE_URL ?? '/') + 'voice/';

class VoiceBox {
  enabled = true;
  volume = 1;
  private voices: Partial<Record<VoiceWho, SpeechSynthesisVoice>> = {};
  private current: SpeechSynthesisUtterance | null = null; // keep a reference: Chrome GCs utterances mid-sentence otherwise
  private speaking = false;
  /** recorded clips: key -> file, raw bytes (fetched at load), decoded buffer (once audio is up) */
  private files = new Map<string, { file: string; who: VoiceWho }>();
  private raw = new Map<string, Promise<ArrayBuffer | null>>();
  private decoded = new Map<string, AudioBuffer>();
  private clip: { stop(): void } | null = null;
  private clipToken = 0;
  get tts() { return typeof speechSynthesis !== 'undefined'; }
  /** number of recorded lines available */
  get recorded() { return this.files.size; }

  /** settles once the clip list has loaded (or failed to) */
  private listed: Promise<void>;
  private isListed = false;

  constructor() {
    this.listed = this.loadManifest().finally(() => { this.isListed = true; });
    if (!this.tts) return;
    const pick = () => {
      const all = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
      for (const who of Object.keys(PREFS) as VoiceWho[]) {
        const want = PREFS[who].names;
        // two men share the airwaves: the Engineer never borrows SPARK's voice if the system has another
        const taken = who === 'player' ? this.voices.spark : undefined;
        const found = want.flatMap((n) => all.filter((v) => v.name.includes(n)));
        this.voices[who] = found.find((v) => v !== taken) ?? found[0] ?? all[0];
      }
    };
    pick();
    speechSynthesis.addEventListener?.('voiceschanged', pick);
    addEventListener('beforeunload', () => speechSynthesis.cancel());
  }

  private async loadManifest() {
    if (typeof fetch === 'undefined') return;
    try {
      const r = await fetch(BASE + 'manifest.json');
      if (!r.ok) return;
      const m = (await r.json()) as { lines: Record<string, { file: string; who: VoiceWho }> };
      for (const [k, e] of Object.entries(m.lines)) {
        this.files.set(k, e);
        // prefetch every clip now (they're small), after whatever the level is waiting for; decoding waits for the AudioContext
        this.raw.set(k, fetch(BASE + e.file, { priority: 'low' }).then((x) => (x.ok ? x.arrayBuffer() : null)).catch(() => null));
      }
    } catch { /* no recordings: speech engine only */ }
  }

  private async buffer(k: string): Promise<AudioBuffer | null> {
    const hit = this.decoded.get(k);
    if (hit) return hit;
    const data = await this.raw.get(k);
    if (!data) return null;
    const b = await audio.decode(data, this.files.get(k)?.who);
    if (b) this.decoded.set(k, b);
    return b;
  }

  /** decode every clip ahead of time once the audio engine is up, so the first line never waits */
  warm() { for (const k of this.files.keys()) void this.buffer(k); }

  /** returns false when nothing will be spoken (caller then times the line by reading speed) */
  speak(who: VoiceWho, text: string, volume = 1): boolean {
    this.stop();
    if (!this.enabled || this.volume <= 0) return false;
    const k = lineKey(who, text);
    // A line asked for in the first moments of a level can arrive before the audio engine (started by the same click)
    // or the clip list is up. It waits for them, a beat at most, rather than falling back to the speech engine: the
    // fallback is for lines with no recording, not for recordings that are still on their way.
    const starting = audio.audioReady ? null : audio.starting;
    if ((this.files.has(k) || !this.isListed) && (audio.audioReady || starting)) {
      const token = ++this.clipToken;
      this.speaking = true;
      const ready = this.decoded.get(k);
      const go = (b: AudioBuffer | null) => {
        if (token !== this.clipToken) return; // superseded or stopped while decoding
        if (!b) { this.speaking = false; this.speakTTS(who, text, volume); return; }
        const h = audio.playLine(b, who, volume);
        if (!h) { this.speaking = false; return; }
        this.clip = h;
        void h.ended.then(() => { if (token === this.clipToken) { this.speaking = false; this.clip = null; } });
      };
      if (ready) go(ready);
      else void Promise.all([starting, this.listed]).then(() => (audio.audioReady && this.files.has(k) ? this.buffer(k) : null)).then(go);
      return true;
    }
    return this.speakTTS(who, text, volume);
  }

  private speakTTS(who: VoiceWho, text: string, volume: number): boolean {
    if (!this.tts) return false;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/—/g, ', ').replace(/…/g, '... '));
    const p = PREFS[who];
    const v = this.voices[who];
    if (v) u.voice = v;
    u.pitch = p.pitch; u.rate = p.rate; u.volume = Math.min(1, this.volume * volume);
    u.onend = u.onerror = () => { if (this.current === u) { this.speaking = false; this.current = null; } };
    this.current = u; this.speaking = true;
    speechSynthesis.speak(u);
    return true;
  }

  get busy() { return this.speaking; }
  stop() {
    this.clipToken++;
    this.clip?.stop(); this.clip = null;
    if (this.tts && this.current) speechSynthesis.cancel();
    this.speaking = false; this.current = null;
  }
  /** recorded clips pause with the AudioContext; only the speech engine needs telling */
  pause(p: boolean) { if (!this.tts || !this.current) return; if (p) speechSynthesis.pause(); else speechSynthesis.resume(); }
}

export const voice = new VoiceBox();

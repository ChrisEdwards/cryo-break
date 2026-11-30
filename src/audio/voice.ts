// Spoken dialogue through the browser's speech engine (no audio assets). Each character gets its own voice,
// pitch and rate. Degrades silently: no speechSynthesis => subtitles still time themselves by reading speed.
export type VoiceWho = 'spark' | 'lullaby';

const PREFS: Record<VoiceWho, { names: string[]; pitch: number; rate: number }> = {
  // SPARK: quick, bright, a little clipped
  spark: { names: ['Daniel', 'Google UK English Male', 'Aaron', 'Arthur', 'Alex', 'Tom', 'Microsoft Ryan', 'Microsoft Guy', 'Microsoft David'], pitch: 1.2, rate: 1.08 },
  // the station AI: slow, soft, unhurried
  lullaby: { names: ['Samantha', 'Serena', 'Google UK English Female', 'Karen', 'Moira', 'Microsoft Sonia', 'Microsoft Aria', 'Microsoft Zira'], pitch: 0.8, rate: 0.86 },
};

class VoiceBox {
  enabled = true;
  volume = 1;
  private voices: Partial<Record<VoiceWho, SpeechSynthesisVoice>> = {};
  private current: SpeechSynthesisUtterance | null = null; // keep a reference: Chrome GCs utterances mid-sentence otherwise
  private speaking = false;
  get available() { return typeof speechSynthesis !== 'undefined'; }
  constructor() {
    if (!this.available) return;
    const pick = () => {
      const all = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
      for (const who of Object.keys(PREFS) as VoiceWho[]) {
        const want = PREFS[who].names;
        this.voices[who] = want.map((n) => all.find((v) => v.name.includes(n))).find(Boolean) ?? all[0];
      }
    };
    pick();
    speechSynthesis.addEventListener?.('voiceschanged', pick);
    addEventListener('beforeunload', () => speechSynthesis.cancel());
  }
  /** returns false when nothing will be spoken (caller then times the line by reading speed) */
  speak(who: VoiceWho, text: string): boolean {
    if (!this.enabled || !this.available || this.volume <= 0) return false;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/—/g, ', ').replace(/…/g, '... '));
    const p = PREFS[who];
    const v = this.voices[who];
    if (v) u.voice = v;
    u.pitch = p.pitch; u.rate = p.rate; u.volume = Math.min(1, this.volume);
    u.onend = u.onerror = () => { if (this.current === u) { this.speaking = false; this.current = null; } };
    this.current = u; this.speaking = true;
    speechSynthesis.speak(u);
    return true;
  }
  get busy() { return this.speaking; }
  stop() { if (this.available) speechSynthesis.cancel(); this.speaking = false; this.current = null; }
  pause(p: boolean) { if (!this.available) return; if (p) speechSynthesis.pause(); else speechSynthesis.resume(); }
}

export const voice = new VoiceBox();

import { afterEach, describe, expect, it, vi } from 'vitest';
import { lineKey } from '../src/audio/lines';

const LINE = "…Then we stay cold. Check your HUD. That's how hot we look from out there.";
const engine = vi.hoisted(() => {
  let up!: () => void;
  const starting = new Promise<void>((r) => { up = r; });
  const state = { ready: false, played: [] as string[] };
  return {
    up: () => { state.ready = true; up(); },
    state,
    audio: {
      get audioReady() { return state.ready; },
      get starting() { return state.ready ? null : starting; },
      decode: async () => ({ duration: 2 }) as unknown as AudioBuffer,
      playLine: (_b: AudioBuffer, who: string) => { state.played.push(who); return { stop() {}, ended: new Promise<void>(() => {}) }; },
    },
  };
});
vi.mock('../src/audio/index', () => ({ audio: engine.audio }));

describe('recorded voice at level start', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('waits for the audio engine still starting rather than falling back to the speech engine', async () => {
    const tts = vi.fn();
    vi.stubGlobal('speechSynthesis', { getVoices: () => [], cancel: () => {}, speak: tts, addEventListener: () => {} });
    vi.stubGlobal('SpeechSynthesisUtterance', class {});
    vi.stubGlobal('addEventListener', () => {});
    vi.stubGlobal('fetch', async (url: string) => ({
      ok: true,
      json: async () => ({ lines: { [lineKey('spark', LINE)]: { file: 'spark-10a7f6df.mp3' } } }),
      arrayBuffer: async () => new ArrayBuffer(8),
      url,
    }));
    const { voice } = await import('../src/audio/voice');
    expect(voice.speak('spark', LINE)).toBe(true); // the level's first frame: the engine isn't up yet
    expect(voice.busy).toBe(true);
    await new Promise((r) => setTimeout(r, 0));
    expect(engine.state.played).toEqual([]);
    engine.up();
    await vi.waitFor(() => expect(engine.state.played).toEqual(['spark']));
    expect(tts).not.toHaveBeenCalled();
  });
});

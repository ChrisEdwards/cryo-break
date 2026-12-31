// How each character's recorded lines sound in the game: the filters, level and room between a clip and the mix.
//   SPARK    a drone near your right shoulder: close, dry, a touch of comms speaker, and he is heard from where he hovers.
//   HALCYON  the station itself, on the PA: band-limited, multi-horn slapback, a big wet send into the room.
//   PLAYER   you: not a radio and not a speaker, dead centre, almost no room, low and close. But a deep voice is mostly
//            below 250 Hz, where nobody hears words, so what carries them (2-5 kHz) is brought up to meet the chest.
// `npm run voice-levels` measures all three against each other, alone and over a fight.
import type { Who } from './lines';
import { loudness } from './loudness';
import { clamp, dbToGain } from './synth';

const PLAYER = {
  /** LUFS his clips are brought to (they were recorded 8 LU under everyone else's), how much of the gap is closed (the
   *  rest is performance: a whisper stays a little quieter), and the most a clip is ever raised */
  target: -19.5, share: 0.8, most: 14,
  chest: 1, mud: -3, presence: 8, air: 5, // dB at 180, 330, 3000 and 6500 Hz
  out: 0.62,
  /** of the raw clip, so the fog on his visor doesn't follow the mix */
  meter: 1.35,
};
/** dB off the effects, and out of the band the words live in, while he speaks. Guns stay loud, but stop covering him */
export const PLAYER_POCKET = { effects: -4, words: -7, hz: 2600, q: 0.6 };
/** SPARK's usual place, ahead of your right shoulder, comes out at the 0.3 he was mixed for */
const SPARK_WIDTH = 0.47;

/** dB that levels one of the player's clips */
export function levelling(lufs: number): number {
  return Number.isFinite(lufs) ? clamp((PLAYER.target - lufs) * PLAYER.share, -PLAYER.most, PLAYER.most) : 0;
}
const levels = new WeakMap<AudioBuffer, number>();
/** measured once per clip: call it as the clip is decoded, so the line itself never waits */
export function levelOf(buf: AudioBuffer): number {
  let db = levels.get(buf);
  if (db === undefined) levels.set(buf, db = levelling(loudness([buf.getChannelData(0)], buf.sampleRate)));
  return db;
}

/** left/right for a voice at `to`, from where the listener stands and faces */
export function voicePan(listener: { x: number; z: number }, forward: { x: number; z: number }, to: { x: number; z: number }): number {
  const dx = to.x - listener.x, dz = to.z - listener.z, far = Math.hypot(dx, dz), ahead = Math.hypot(forward.x, forward.z);
  if (far < 1e-3 || ahead < 1e-3) return 0;
  return SPARK_WIDTH * (dz * forward.x - dx * forward.z) / (far * ahead);
}

export interface VoiceChain { out: GainNode; send: GainNode; /** SPARK's: left/right */ pan?: StereoPannerNode; /** the player's: his clip as recorded */ meter?: AudioNode }

/** `spot`: SPARK's own place in the world (stage.ts), for headphones; without it he is panned left and right */
export function voiceChain(ctx: BaseAudioContext, src: AudioBufferSourceNode, who: Who, volume: number, to: AudioNode, spot?: AudioNode): VoiceChain {
  const filter = (type: BiquadFilterType, hz: number, gain = 0, q = 0.707) => {
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = hz; f.gain.value = gain; f.Q.value = q;
    return f;
  };
  const out = ctx.createGain(), send = ctx.createGain();
  out.connect(send);
  const run = (...nodes: AudioNode[]) => nodes.reduce((a, b) => { a.connect(b); return b; });
  if (who === 'spark') {
    run(src, filter('highpass', 150, 0, 1), filter('peaking', 3000, 3.5, 0.8), filter('lowpass', 11000, 0, 1), out);
    out.gain.value = 1.15 * volume; send.gain.value = 0.1;
    if (spot) { out.connect(spot); return { out, send }; }
    const pan = ctx.createStereoPanner(); pan.pan.value = 0.3;
    run(out, pan, to);
    return { out, send, pan };
  }
  if (who === 'player') {
    const level = ctx.createGain(); level.gain.value = dbToGain(levelOf(src.buffer!));
    // holds the loud syllables down and the ends of his sentences up
    const hold = ctx.createDynamicsCompressor();
    hold.threshold.value = -26; hold.knee.value = 10; hold.ratio.value = 3; hold.attack.value = 0.006; hold.release.value = 0.14;
    const meter = ctx.createGain(); meter.gain.value = PLAYER.meter;
    src.connect(meter);
    run(src, filter('highpass', 75), level, filter('lowshelf', 180, PLAYER.chest), filter('peaking', 330, PLAYER.mud, 0.9),
      filter('peaking', 3000, PLAYER.presence, 0.7), filter('highshelf', 6500, PLAYER.air), filter('lowpass', 15000), hold, out, to);
    out.gain.value = PLAYER.out * volume; send.gain.value = 0.03;
    return { out, send, meter };
  }
  run(src, filter('highpass', 320, 0, 1), filter('peaking', 1700, 4, 0.7), filter('lowpass', 6500, 0, 1), out, to);
  out.gain.value = volume; send.gain.value = 0.6;
  // the other PA horns down the station's halls, each a beat later and duller, left/right alternating
  for (const [dt, g, side] of [[0.075, 0.3, -0.4], [0.19, 0.16, 0.5], [0.42, 0.07, -0.6]] as const) {
    const d = ctx.createDelay(1); d.delayTime.value = dt;
    const dg = ctx.createGain(); dg.gain.value = g;
    const p = ctx.createStereoPanner(); p.pan.value = side;
    run(out, d, filter('lowpass', 5000 - dt * 3000, 0, 1), dg, p, to);
  }
  return { out, send };
}

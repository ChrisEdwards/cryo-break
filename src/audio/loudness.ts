// How loud a recording sounds: integrated loudness in LUFS (ITU-R BS.1770: K-weighted, gated so pauses don't count).
// Pure, so the game, the tests and scripts/voice-levels.ts all measure with the same ruler.

/** a biquad run over the samples (RBJ-style coefficients, already divided by a0) */
function biquad(x: Float32Array, [b0, b1, b2, a1, a2]: readonly number[]): Float32Array {
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b0! * x[i]! + b1! * x1 + b2! * x2 - a1! * y1 - a2! * y2;
    x2 = x1; x1 = x[i]!; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}

/** the two K-weighting stages at any sample rate: the head's treble lift, then the low cut */
function kWeighting(rate: number) {
  const shelf = () => {
    const K = Math.tan(Math.PI * 1681.974450955533 / rate), Q = 0.7071752369554196, Vh = 10 ** (3.999843853973347 / 20), Vb = Vh ** 0.4996667741545416;
    const a0 = 1 + K / Q + K * K;
    return [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
  };
  const cut = () => {
    const K = Math.tan(Math.PI * 38.13547087602444 / rate), Q = 0.5003270373238773, a0 = 1 + K / Q + K * K;
    return [1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0];
  };
  return [shelf(), cut()] as const;
}

/** integrated loudness of one or two channels, in LUFS (-Infinity for silence) */
export function loudness(channels: readonly Float32Array[], rate: number): number {
  const [shelf, cut] = kWeighting(rate);
  const weighted = channels.map((c) => biquad(biquad(c, shelf), cut));
  const block = Math.round(rate * 0.4), hop = Math.round(rate * 0.1), length = channels[0]?.length ?? 0;
  const powers: number[] = [];
  // a clip shorter than one block is measured whole
  for (let from = 0; from === 0 || from + block <= length; from += hop) {
    const to = Math.min(length, from + block);
    let sum = 0;
    for (const c of weighted) for (let i = from; i < to; i++) sum += c[i]! * c[i]!;
    powers.push(sum / Math.max(1, to - from));
  }
  const lufs = (p: number) => -0.691 + 10 * Math.log10(p);
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
  const loud = powers.filter((p) => p > 0 && lufs(p) > -70);
  if (!loud.length) return -Infinity;
  const gate = lufs(mean(loud)) - 10;
  return lufs(mean(loud.filter((p) => lufs(p) > gate)));
}

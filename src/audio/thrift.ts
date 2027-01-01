// The sound thread has under 3 ms to make each slice of sound, and a slice made late is a gap you hear. On Linux (a Steam
// machine) browsers run that thread like any other, behind whatever else is busy. So: ask for more time there, and do less.

/** s of sound the browser keeps in hand. Only an exact number gets a longer buffer out of Chrome on Linux: 'balanced' means
 *  10 ms there, often less than the card's own. macOS and Windows put the sound thread first, and keep the short one. */
export const latencyFor = (agent: string): AudioContextLatencyCategory | number => /Linux|X11|CrOS/.test(agent) && !/Android/.test(agent) ? 0.045 : 'interactive';

const PLACE = ['positionX', 'positionY', 'positionZ', 'orientationX', 'orientationY', 'orientationZ'], FACE = ['forwardX', 'forwardY', 'forwardZ', 'upX', 'upY', 'upZ'];
/** work these out once a slice (375 times a second), not for every sample */
function bySlice(node: object, names: readonly string[]): void {
  for (const n of names) { const p = (node as Record<string, AudioParam | undefined>)[n]; if (p && 'automationRate' in p) p.automationRate = 'k-rate'; }
}
/** Every filter and panner made in this context, and its listener, moves by the slice. Gliding per sample cost the mixer
 *  three times as much for each sound that moves, and nobody can hear the difference. */
export function thrifty<C extends BaseAudioContext>(ctx: C): C {
  const filter = ctx.createBiquadFilter.bind(ctx), panner = ctx.createPanner.bind(ctx);
  ctx.createBiquadFilter = () => { const f = filter(); bySlice(f, ['frequency', 'Q', 'gain', 'detune']); return f; };
  ctx.createPanner = () => { const p = panner(); bySlice(p, PLACE); return p; };
  bySlice(ctx.listener, [...PLACE.slice(0, 3), ...FACE]);
  return ctx;
}

/** Chrome's own count of the gaps it has let through; other browsers don't say */
export interface PlaybackStats { underrunDuration: number; underrunEvents: number }

// A load is seconds of work on the page's one thread. Between two pieces of it, let the page draw and answer.
let since = 0, waiting: (() => void)[] = [], channel: MessageChannel | null = null;
/** After whatever the browser has to do now, a frame included if one is due. (Timers would cost 4 ms each, and a second in a hidden tab.) */
export const turn = () => new Promise<void>((r) => {
  if (!channel) { channel = new MessageChannel(); channel.port1.onmessage = () => { for (const go of waiting.splice(0)) go(); }; }
  waiting.push(r); if (waiting.length === 1) channel.port2.postMessage(0);
});
/** The same, if the page has been held for `most` ms since the last time. */
export async function breathe(most = 14) { if (performance.now() - since < most) return; await turn(); since = performance.now(); }
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

import { readSheet } from './sheet-pixels';

const { base, n } = JSON.parse(self.name) as { base: string; n: number }, send = postMessage as (m: unknown, t?: Transferable[]) => void;
readSheet(base, n).then((made) => send(made, [...made.color, ...made.data].map((l) => l.data.buffer)), () => send(null));

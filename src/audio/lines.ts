// Voice-line identity, shared by the game (looks up a recorded clip) and scripts/voices.ts (records it).
// A line is keyed by speaker + exact text, so editing a line in the source automatically marks it for re-recording,
// and a line with no clip yet falls back to the browser's speech engine instead of going silent.
export type Who = 'spark' | 'halcyon' | 'player';
export const SPEAKERS: Who[] = ['spark', 'halcyon', 'player'];
export interface VoiceLine { who: Who; text: string; urgent: boolean }

/** stable 8-hex-digit key (FNV-1a over UTF-16 code units) */
export function lineKey(who: Who, text: string): string {
  let h = 0x811c9dc5;
  const s = who + '|' + text;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** read a quoted string literal starting at src[i] (a quote char); returns [value, indexAfter] */
function readString(src: string, i: number): [string, number] {
  const q = src[i]; let out = ''; i++;
  while (i < src.length && src[i] !== q) {
    if (src[i] === '\\') { const n = src[i + 1]; out += n === 'n' ? '\n' : n === 't' ? '\t' : n; i += 2; } else out += src[i++];
  }
  return [out, i + 1];
}

/** split a call's argument list (starting just after '(') into top-level argument source ranges */
function callArgs(src: string, i: number): string[] {
  const args: string[] = []; let depth = 0, start = i;
  while (i < src.length) {
    const c = src[i];
    if (c === "'" || c === '"' || c === '`') { i = readString(src, i)[1]; continue; }
    if (c === '(' || c === '{' || c === '[') depth++;
    else if (c === ')' || c === '}' || c === ']') { if (depth === 0) { args.push(src.slice(start, i)); return args; } depth--; }
    else if (c === ',' && depth === 0) { args.push(src.slice(start, i)); start = i + 1; }
    i++;
  }
  return args;
}

/** every string literal in an expression, e.g. both branches of `all ? 'a' : 'b'` */
function literals(expr: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < expr.length; i++) if (expr[i] === "'" || expr[i] === '"') { const [s, j] = readString(expr, i); out.push(s); i = j - 1; }
  return out;
}

/**
 * Every spoken line in a source file: `say('spark' | 'halcyon' | 'player', <text>, <opts>)` calls (any receiver), all literal
 * branches of the text, each `instead: { who?, text }` fallback, and every `{ who, text }` entry.
 */
export function extractLines(src: string): VoiceLine[] {
  const out: VoiceLine[] = [];
  const re = /\bsay\(\s*(['"])(spark|halcyon|player)\1\s*,/g;
  for (let m; (m = re.exec(src));) {
    const who = m[2] as Who;
    const [text, opts = ''] = callArgs(src, re.lastIndex);
    const urgent = /priority:\s*'urgent'/.test(opts);
    for (const t of literals(text)) if (t.length > 1) out.push({ who, text: t, urgent });
    const inst = /instead:\s*\{\s*(?:who:\s*'(spark|halcyon|player)'\s*,\s*)?text:\s*(['"])((?:\\.|(?!\2).)*)\2/.exec(opts);
    if (inst) out.push({ who: (inst[1] as Who) ?? who, text: readString(inst[2] + inst[3] + inst[2], 0)[0], urgent: false });
  }
  // lines written as data ({ who, text }): guided moments, and pools picked from at run time (reinforce.ts).
  // `instead:` objects are taken with their say() call above
  const entry = /(?<!instead:\s*)\{\s*who:\s*'(spark|halcyon|player)'\s*,\s*text:\s*(['"])/g;
  for (let l; (l = entry.exec(src));) {
    const [value, end] = readString(src, entry.lastIndex - 1);
    out.push({ who: l[1] as Who, text: value, urgent: false });
    entry.lastIndex = end;
  }
  return out;
}

/** the text argument of each say() call that holds no string: its line is only found if it is written as { who, text } */
export function unreadableSays(src: string): string[] {
  const out: string[] = [];
  const re = /\bsay\(\s*(['"])(spark|halcyon|player)\1\s*,/g;
  while (re.exec(src)) {
    const text = callArgs(src, re.lastIndex)[0] ?? '';
    if (!literals(text).length) out.push(text.trim());
  }
  return out;
}

/** de-duplicate by key, keeping first-seen order */
export function uniqueLines<L extends VoiceLine>(lines: L[]): L[] {
  const seen = new Set<string>();
  return lines.filter((l) => { const k = lineKey(l.who, l.text); if (seen.has(k)) return false; seen.add(k); return true; });
}

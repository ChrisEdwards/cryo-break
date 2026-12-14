import { describe, it, expect } from 'vitest';
import { extractLines, uniqueLines, unreadableSays, lineKey } from '../src/audio/lines';
import { LEVELS } from '../src/levels';

// spoken lines live in the engine (src/game) and in each level's script (src/levels/<level>/)
const files = import.meta.glob(['../src/game/*.ts', '../src/levels/**/*.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const sources = Object.values(files);
const manifests = import.meta.glob('../public/voice/manifest.json', { import: 'default', eager: true }) as Record<string, { lines: Record<string, { file: string }> }>;
const clips = new Set(Object.keys(import.meta.glob('../public/voice/*.mp3')).map((p) => p.split('/').pop()));

describe('voice line extraction', () => {
  it('finds both branches of a conditional line and the `instead` fallback', () => {
    const src = `g.say('spark', all ? 'Shields are down — hit it!' : 'Shield segment down.', all ? { priority: 'urgent' } : {});
      this.say('spark', "I can't open it.", { valid: asleep, instead: { text: '…Or that. That works.' } });
      this.say('halcyon', 'Noted.', { after: 2.2 });`;
    expect(extractLines(src).map((l) => `${l.who}:${l.text}:${l.urgent}`)).toEqual([
      'spark:Shields are down — hit it!:true', 'spark:Shield segment down.:true',
      "spark:I can't open it.:false", 'spark:…Or that. That works.:false', 'halcyon:Noted.:false',
    ]);
  });

  it('accounts for every say() call in the game', () => {
    const calls = sources.reduce((n, s) => n + (s.match(/\bsay\(\s*'(spark|halcyon|player)'/g)?.length ?? 0), 0);
    const lines = sources.flatMap(extractLines);
    expect(calls).toBeGreaterThan(30);
    expect(lines.length).toBeGreaterThanOrEqual(calls);
    for (const l of lines) expect(l.text.length).toBeGreaterThan(1);
  });

  it("finds the player's lines, and an `instead` fallback handed to another speaker", () => {
    const src = `g.say('player', '…Yeah. I hear you.', { priority: 'story' });
      g.say('spark', 'Grab it.', { valid: ok, instead: { who: 'player', text: 'Got it.' } });`;
    expect(extractLines(src).map((l) => `${l.who}:${l.text}`)).toEqual(['player:…Yeah. I hear you.', 'spark:Grab it.', 'player:Got it.']);
  });

  it('keys are stable and speaker-specific', () => {
    expect(lineKey('spark', 'Noted.')).toBe(lineKey('spark', 'Noted.'));
    expect(lineKey('spark', 'Noted.')).not.toBe(lineKey('halcyon', 'Noted.'));
    expect(lineKey('player', 'Noted.')).not.toBe(lineKey('spark', 'Noted.'));
    expect(lineKey('halcyon', 'Noted.')).toMatch(/^[0-9a-f]{8}$/);
  });

  it('records the dialogue on a guided camera turn', () => {
    const src = `g.guided(board, [{ who: 'spark', text: "Read the count.", onStart: () => drop(712) },
      { who: 'player', text: 'I see it.' }], { id: 'board' });`;
    expect(extractLines(src)).toEqual([
      { who: 'spark', text: 'Read the count.', urgent: false },
      { who: 'player', text: 'I see it.', urgent: false },
    ]);
  });

  it('reads pools written as { who, text }, without counting an `instead` twice', () => {
    const src = `const POOL = [{ who: 'halcyon', text: 'More units.' }, { who: 'halcyon', text: "Dispatched.", rising: true }];
      g.say('spark', 'Grab it.', { instead: { who: 'player', text: 'Got it.' } });`;
    expect(extractLines(src).map((l) => l.text)).toEqual(['Grab it.', 'Got it.', 'More units.', 'Dispatched.']);
  });

  it('has no say() call whose line the voice tooling cannot see', () => {
    // a line passed by variable is never recorded unless its source is written as { who, text }
    const pooled = ['../src/game/heat-director.ts: line']; // SQUAD_LINES, reinforce.ts
    const hidden = Object.entries(files).flatMap(([f, s]) => unreadableSays(s).map((arg) => `${f}: ${arg}`));
    expect(hidden).toEqual(pooled);
  });

  it('has a clip for every line in a shipped level', () => {
    // known gaps, waiting on a recording session: take each out as it is recorded, never add one to get CI green
    const awaiting = [
      'You are running hot, Engineer. I am sending help.',
      'Please cool down, Engineer. I would rather send units than lose sleepers.',
      'Every degree you add is a risk to fourteen hundred people. More units are coming.',
      'That heat is a signal. I am sending units before something else answers it.',
      'Your temperature is rising, Engineer. So is my response.',
      'You leave me no gentler treatment. More units are coming.',
      'Hull temperature climbing. Units dispatched.',
    ];
    const shipped = LEVELS.filter((l) => l.status === 'playable').map((l) => `../src/levels/${l.id}/`);
    for (const dir of shipped) expect(Object.keys(files).some((f) => f.startsWith(dir)), dir).toBe(true);
    const played = Object.entries(files).filter(([f]) => ['../src/game/', '../src/levels/shared/', ...shipped].some((dir) => f.startsWith(dir)));
    const manifest = Object.values(manifests)[0]!.lines;
    const silent = uniqueLines(played.flatMap(([, s]) => extractLines(s)))
      .filter((l) => !clips.has(manifest[lineKey(l.who, l.text)]?.file))
      .map((l) => l.text);
    expect(silent.sort()).toEqual(awaiting.sort());
  });

  it('every recorded line in the manifest has its clip on disk', () => {
    const m = Object.values(manifests)[0];
    if (!m) return;
    const live = new Set(uniqueLines(sources.flatMap(extractLines)).map((l) => lineKey(l.who, l.text)));
    for (const [k, e] of Object.entries(m.lines)) {
      expect(clips.has(e.file)).toBe(true);
      expect(live.has(k)).toBe(true);
    }
  });

  it('ships recordings for the finale and every Engineer line', () => {
    const manifest = Object.values(manifests)[0]!.lines;
    const lines = uniqueLines(sources.flatMap(extractLines));
    const finale = [
      'You were always my most difficult patient.',
      'Shutters are opening. The lift — go!',
      'Up we go. Get you to the transmitter, call Earth — and everybody goes home.',
      'There is no one to call, Engineer.',
    ];
    for (const title of finale) expect(lines.some((line) => line.text === title)).toBe(true);
    for (const { who, text } of lines.filter((line) => line.who === 'player' || finale.includes(line.text))) {
      expect(manifest[lineKey(who, text)]?.file, text).toBeDefined();
    }
  });
});

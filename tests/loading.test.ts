// What the loading screen says has to be true: it never goes back, never says 100% early, and counts bytes that came.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchAll, missing, type FileList, type Tally } from '../src/boot/downloads';
import { judge } from '../src/boot/graphics';
import { counted, Progress, type StageId } from '../src/boot/progress';
import { loadsBefore, Recorder, report, unfinished } from '../src/boot/recorder';
import { LevelBuilder } from '../src/game/level';
import { Physics } from '../src/game/physics';
import { LEVEL_FILES } from '../src/levels/files';
import { hydroponicsSections, SECTIONS } from '../src/levels/hydroponics/build';
import { LEVELS } from '../src/levels';
import { ringSurfaces } from '../src/render/materials/ring';

const PUBLIC = Object.keys(import.meta.glob('../public/{loading,textures}/**/*', { query: '?url' }));
const ALL: StageId[] = ['download', 'engine', 'level', 'surfaces', 'shaders', 'frame', 'shadows'];
afterEach(() => vi.unstubAllGlobals());

describe('progress', () => {
  it('never goes back, and is 100% only at the end, whatever the stages say in whatever order', () => {
    let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let round = 0; round < 200; round++) {
      const p = new Progress(ALL, () => 0); let shown = 0, bar = 0;
      const look = () => { expect(p.percent).toBeGreaterThanOrEqual(shown); expect(p.whole).toBeGreaterThanOrEqual(bar); shown = p.percent; bar = p.whole; if (!p.finished) expect(shown).toBeLessThan(100); };
      for (let i = 0; i < 80; i++) {
        const id = ALL[Math.floor(rand() * ALL.length)]!;
        if (rand() < 0.04) p.finish(id); else p.count(id, rand() * 150, rand() * 100, '', rand() < 0.4);
        look();
      }
      for (const id of ALL) { p.finish(id); look(); }
      expect(p.percent).toBe(100);
    }
  });
  it('keeps room for work that may still turn up', () => {
    const p = new Progress(['shaders'], () => 0);
    p.count('shaders', 10, 10, '', true); expect(p.whole).toBeLessThan(0.7); expect(counted(p.stages[0]!)).toBe('10');
    p.count('shaders', 10, 40); expect(p.percent).toBe(60); expect(counted(p.stages[0]!)).toBe('10 of 40');
    p.count('shaders', 40, 40); expect(p.percent).toBe(99);
    p.finish('shaders'); expect(p.percent).toBe(100);
  });
  it('knows how long nothing has moved', () => {
    let t = 0; const p = new Progress(['download'], () => t);
    p.count('download', 5, 9); t = 4000; p.count('download', 5, 9); expect(p.still).toBe(4000);
    p.count('download', 6, 9); expect(p.still).toBe(0);
  });
  it('prints megabytes', () => {
    const p = new Progress(['download'], () => 0), MB = 1024 * 1024;
    p.count('download', 1.7 * MB, 8.74 * MB); expect(counted(p.stages[0]!)).toBe('1.7 of 8.7 MB');
  });
});

describe('downloads', () => {
  const list: FileList = { files: { 'a.js': [100, 400], 'b.avif': [300, 300], 'c.avif': [50, 50] }, engine: ['a.js'], levels: { one: ['b.avif', 'c.avif'] } };
  it('counts bytes as they come over the wire, leaves out what fails, and ends at the total', async () => {
    const told: Tally[] = [];
    vi.stubGlobal('performance', { ...performance, getEntriesByName: () => [{ transferSize: 9 }], now: () => 0 });
    vi.stubGlobal('fetch', async (url: string) => url.endsWith('c.avif') ? new Response(null, { status: 404 })
      : new Response(new ReadableStream({ start(c) { const n = url.endsWith('a.js') ? 100 : 75; for (let i = 0; i < 4; i++) c.enqueue(new Uint8Array(n)); c.close(); } })));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), files = missing(list, 'one', true);
    expect(files).toEqual(['a.js', 'b.avif', 'c.avif']);
    await fetchAll(list, files, (t) => told.push(t), undefined, 'http://game/x/').all;
    expect(told[0]).toMatchObject({ total: 450 }); expect(told.at(-1)).toMatchObject({ done: 400, total: 400, cached: false });
    for (let i = 1; i < told.length; i++) expect(told[i]!.done).toBeGreaterThanOrEqual(told[i - 1]!.done);
    expect(warn).toHaveBeenCalledOnce(); expect(missing(list, 'one', true)).toEqual(['c.avif']); // (only what never came is asked for again)
  });
  it('lists files that exist, for every level', () => {
    for (const { id } of LEVELS) { expect(LEVEL_FILES[id], id).toBeDefined(); for (const f of [...LEVEL_FILES[id]!, `loading/${id}.avif`]) expect(PUBLIC).toContain(`../public/${f}`); }
  });
  it('lists the surfaces Hydroponics asks for, and the level comes in as many sections as it says', async () => {
    const method = () => {}; vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect: method, strokeRect: method, fillText: method, measureText: () => ({ width: 0 }) }) }) });
    const p = new Physics(); await p.init();
    expect([...hydroponicsSections(new LevelBuilder(p))]).toHaveLength(SECTIONS);
    for (const layer of ringSurfaces()) expect(LEVEL_FILES.hydroponics).toContain(`textures/ring/${layer}.color.avif`);
  });
});

describe('the load report', () => {
  const facts = { address: 'here', browser: 'some browser', machine: '16 threads', gpu: 'ANGLE (NVIDIA)', screen: '1x1', settings: 'quality high' };
  function store() { const kept = new Map<string, string>(); return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } }; }
  it('survives a page that froze, and says where', () => {
    let t = 0; const s = store(), p = new Progress(['level', 'shaders'], () => t), r = new Recorder('one', p, facts, s, () => t);
    p.finish('level'); t = 9000; p.count('shaders', 12, 136, 'steel'); r.write(true);
    const last = unfinished(loadsBefore(s))!; expect(last.doing).toBe('Compile shaders 12 of 136 (steel)'); expect(last.seconds).toBe(9);
    const again = new Recorder('one', new Progress(['level'], () => t), facts, s, () => t); again.write(true);
    expect(unfinished(loadsBefore(s).slice(1))).toMatchObject({ doing: last.doing });
    expect(report(loadsBefore(s))).toMatch(/NEVER[\s\S]*NVIDIA/);
  });
  it('tells of a freeze behind the title too, but not of a page that was closed', () => {
    let t = 0; const s = store(), r = new Recorder('one', new Progress(['level'], () => t), facts, s, () => t);
    t = 5000; r.end('ready'); r.follow('at the title, compiling shaders 9 of 40'); expect(unfinished(loadsBefore(s))?.after).toMatch(/title/); expect(report(loadsBefore(s))).toMatch(/froze[\s\S]*9 of 40/);
    r.follow(''); expect(unfinished(loadsBefore(s))).toBeNull();
    r.end('failed: graphics context lost'); expect(loadsBefore(s)[0]!.ended).toBe('ready, then failed: graphics context lost');
  });
  it('is quiet about a load that ended, and keeps only a few', () => {
    const s = store();
    for (let i = 0; i < 9; i++) { let t = 0; const r = new Recorder(`l${i}`, new Progress(['level'], () => t), facts, s, () => t); t = 5000; r.end('ready'); }
    expect(unfinished(loadsBefore(s))).toBeNull(); expect(loadsBefore(s).map((r) => r.level)).toEqual(['l8', 'l7', 'l6', 'l5']);
  });
  it('puts up with storage that is full, off or spoiled', () => {
    expect(loadsBefore({ getItem: () => '{oh' })).toEqual([]);
    const r = new Recorder('one', new Progress(['level'], () => 0), facts, { getItem: () => { throw new Error(); }, setItem: () => { throw new Error(); } }); expect(() => r.end('ready')).not.toThrow();
  });
});

it('tells a graphics card from what stands in for one', () => {
  const says = { fine: ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M4 Max, Unspecified Version)', 'ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (AMD, AMD Radeon RX 6600 Direct3D11 vs_5_0 ps_5_0, D3D11)'],
    software: ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)'],
    integrated: ['ANGLE (Intel, Intel(R) UHD Graphics 770 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)'] };
  for (const [health, names] of Object.entries(says)) for (const name of names) expect(judge(name), name).toBe(health);
});

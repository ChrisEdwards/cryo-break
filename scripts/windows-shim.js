// Runs in the page before the game (npm run load-time -- <level> --windows): makes this Mac's shaders take as long, and hold
// the page in the same places, as Chrome does on Windows. There a shader goes through Direct3D's own compiler on worker
// threads, seconds each, and whoever asks a program anything before it is done (its status, a uniform, a draw) waits for it.
// The seconds are what that compiler took for this game's shaders (docs/performance.md); the threads are a guess.
// As Linux (`--linux`, __shimLine): one queue, which the browser's own drawing waits in too. `behind` is the longest it would have waited.
(() => {
  const LINE = !!window.__shimLine, THREADS = LINE ? 1 : window.__shimThreads ?? 8, SPEED = window.__shimSpeed ?? (LINE ? 0.15 : 1);
  /** ms for one program, by what is in it */
  const cost = (vs, fs) => {
    if (/#define MOVING_SHADOW_PATCH/.test(fs)) return /movingShadowCount\.y/.test(fs) ? 2300 : 5000;
    if (!/#define (STANDARD|LAMBERT|PHONG|TOON)\b/.test(fs)) return 15 + fs.length / 1000;
    if (!/#define USE_SHADOWMAP\b/.test(fs)) return 600;
    return /#define NO_MOVING_SHADOWS/.test(fs) ? 1150 : 4700;
  };
  const S = window.__shim = { programs: 0, behind: 0, blocks: [], seconds: 0 }, P = WebGL2RenderingContext.prototype, now = () => performance.now();
  const kind = new WeakMap(), source = new WeakMap(), parts = new WeakMap(), ends = new WeakMap(), free = Array(THREADS).fill(0); let using = null;
  const wrap = (name, f) => { const own = P[name]; P[name] = function (...a) { return f.call(this, (...b) => own.apply(this, b), ...a); }; };
  const hold = (what, program) => { const end = ends.get(program); if (!end) return; const from = now(); ends.delete(program); if (end <= from) return; while (now() < end); S.blocks.push({ what: `${what} ${(parts.get(program)?.fs.match(/SHADER_NAME (.*)/) ?? [])[1] ?? ''}`, at: Math.round(from), ms: Math.round(now() - from), by: now() - from > 100 ? `${(parts.get(program)?.fs.match(/#define (SHADER_TYPE \w+|NO_MOVING_SHADOWS|MOVING_SHADOW_PATCH)/g) ?? []).join()} ${(Error.stackTraceLimit = 30, new Error()).stack.split('\n').slice(3, 24).map((l) => l.trim().slice(3).split(" (")[0].slice(0, 30)).join(' < ')}` : '' }); };
  wrap('createShader', (go, type) => { const s = go(type); kind.set(s, type); return s; });
  wrap('shaderSource', (go, s, text) => { source.set(s, text); go(s, text); });
  wrap('attachShader', (go, p, s) => { const had = parts.get(p) ?? {}; had[kind.get(s) === 35633 ? 'vs' : 'fs'] = source.get(s); parts.set(p, had); go(p, s); });
  wrap('linkProgram', (go, p) => {
    const { vs, fs } = parts.get(p), ms = cost(vs, fs) * SPEED, i = free.indexOf(Math.min(...free)); free[i] = Math.max(now(), free[i]) + ms;
    ends.set(p, free[i]); S.programs++; S.behind = Math.max(S.behind, free[i] - now()); S.seconds += ms / 1000; go(p);
  });
  const DONE = 0x91B1;
  wrap('getProgramParameter', (go, p, q) => { if (q === DONE) return (ends.get(p) ?? 0) <= now() && go(p, q); hold('status', p); return go(p, q); });
  if (LINE) {
    const passes = new WeakMap();
    wrap('fenceSync', (go, ...a) => { const sync = go(...a); if (sync) passes.set(sync, free[0]); return sync; });
    wrap('getSyncParameter', (go, sync, q) => q === 0x9114 && now() < (passes.get(sync) ?? 0) ? 0x9118 : go(sync, q));
  }
  for (const name of ['getProgramInfoLog', 'getUniformLocation', 'getAttribLocation', 'getActiveUniform', 'getActiveAttrib', 'getUniformBlockIndex']) wrap(name, (go, p, ...a) => { hold(name, p); return go(p, ...a); });
  wrap('useProgram', (go, p) => { using = p; if (p) hold('use', p); go(p); });
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) wrap(name, (go, ...a) => { if (using) hold('draw', using); go(...a); });
  S.long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) S.long.push({ at: Math.round(e.startTime), ms: Math.round(e.duration) }); }).observe({ entryTypes: ['longtask'] });
  S.sum = () => { const ms = (l) => l.reduce((n, b) => n + b.ms, 0), most = (l) => Math.max(0, ...l.map((b) => b.ms)); return { programs: S.programs, ...(LINE ? { browserWaited: `${(S.behind / 1000).toFixed(1)} s at most` } : {}), compiler: `${S.seconds.toFixed(0)} s`, waits: S.blocks.length, waited: ms(S.blocks), longestWait: most(S.blocks), held: ms(S.long), longestHeld: most(S.long) }; };
})();

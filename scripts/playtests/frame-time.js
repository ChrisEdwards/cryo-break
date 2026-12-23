// Where a frame's time goes, at any spots. Hold every slot first: a busy machine added 2 to 5 ms in a 17 ms frame. It rests
// before each timing: under steady load one still view drifted from 20 ms to 37 in 12 s, and was back after 4 s.
//   npm run playtest -- hydroponics --hud --size 2268x1290 -e "globalThis.ONLY=['gh1']" --run scripts/playtests/frame-time.js
// `frame`: frames sent back to back, as the game sends them. This sets the frame rate.
// `step`, `cpu`: the page's own share, the game's update and three.js. When they come to less than `frame`, the card is the limit.
// `saves`: what the frame gets back without each part. The parts overlap on the card, so they needn't add up.
// Don't use the browser's GPU timer (EXT_disjoint_timer_query) here: on a Mac it counts overlapping work twice, 59 ms in a 17 ms frame.
// BRIEF: no parts. GROUPS: also what each material costs, the dearest first.
const { spots } = await (await fetch(`/src/levels/${g.def.id}/playtest.json`)).json();
const names = globalThis.ONLY ?? Object.keys(spots), out = {};
const { renderer } = c, { post } = g, gl = renderer.getContext(), pixel = new Uint8Array(4), N = globalThis.FRAMES ?? 24;
const drain = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
const ms = (n) => +n.toFixed(1);
const rest = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));
const frame = async (n = N, pause = 0.35) => {
  await rest(pause);
  for (let i = 0; i < 3; i++) { p.step(); p.render(); }
  drain();
  const t = performance.now();
  for (let i = 0; i < n; i++) { p.step(); p.render(); }
  drain();
  return (performance.now() - t) / n;
};
const swap = (object, key, value) => { const own = Object.hasOwn(object, key), was = object[key]; object[key] = value; return () => { if (own) object[key] = was; else { delete object[key]; if (object[key] !== was) object[key] = was; } }; };
const off = (pass) => swap(pass, 'enabled', false);
/** Hide what matches by moving it to a layer no camera sees: `visible` belongs to the game and the AO pass. */
const hide = (test) => {
  const undo = [];
  g.scene.traverseVisible((o) => { if (o.material && test(o)) { const was = o.layers.mask; o.layers.mask = 1 << 30; undo.push(() => { o.layers.mask = was; }); } });
  return () => undo.forEach((f) => f());
};
const first = (o) => [o.material].flat()[0], label = (o) => first(o).name || o.name || first(o).type;
const plants = new Set(); for (const { root } of g.foliage?.living ?? []) root.traverse((o) => plants.add(o));
const world = post.composer.inputBuffer, passes = post.composer.passes, ao = post.ao;
const resample = (n) => { const was = world.samples; world.samples = n; world.dispose(); return () => { world.samples = was; world.dispose(); }; };
const PARTS = {
  'lamp shadows': () => swap(renderer.shadowMap, 'render', () => {}),
  'contact shadows (AO)': () => off(ao),
  'AO: see-through things drawn again': () => swap(ao, 'renderTransparency', () => {}),
  'AO at half size': () => swap(ao.configuration, 'halfRes', true),
  'two samples': () => resample(0),
  'bloom': () => off(passes.at(-2)),
  'mist and heat passes': () => { const undo = passes.slice(1, -2).filter((q) => q !== ao && q.enabled && q.constructor.name === 'EffectPass').map(off); return () => undo.forEach((f) => f()); },
  'plants': () => hide((o) => plants.has(o)),
  'water': () => hide((o) => /water|lake|pond|wet|rink/i.test(label(o))),
  'light in the air': () => hide((o) => first(o).transparent && first(o).blending === 2),
  'other see-through': () => hide((o) => first(o).transparent && first(o).blending !== 2),
  'all solid but plants': () => hide((o) => !first(o).transparent && !plants.has(o)),
};
/** Turn and turn about with the whole picture, so a slow moment on the machine falls on both. */
const saving = async (part) => {
  const gains = [];
  for (let i = 0; i < 3; i++) { const whole = await frame(N / 2), undo = part(); let less; try { less = await frame(N / 2); } finally { undo(); } gains.push(whole - less); }
  return median(gains);
};

g.player.god = true;
for (const name of names) {
  const s = spots[name];
  p.pose(s.from, s.at, s.yaw); p.step(2); p.clearRobots(); p.step(0.2); await frame(6, 1);
  const step = [], cpu = [];
  for (let i = 0; i < N; i++) { const a = performance.now(); p.step(); const b = performance.now(); p.render(); step.push(b - a); cpu.push(performance.now() - b); }
  const row = { frame: ms(median([await frame(), await frame(), await frame()])), step: ms(median(step)), cpu: ms(median(cpu)) };
  if (!globalThis.BRIEF) { row.saves = {}; for (const [k, part] of Object.entries(PARTS)) row.saves[k] = ms(await saving(part)); }
  if (globalThis.GROUPS) {
    const groups = new Set(); g.scene.traverseVisible((o) => { if (o.material) groups.add(label(o)); });
    const costs = []; for (const k of groups) costs.push([k, ms(await saving(() => hide((o) => label(o) === k)))]);
    row.groups = Object.fromEntries(costs.sort((a, b) => b[1] - a[1]).slice(0, 14));
  }
  const f = c.render();
  Object.assign(row, { draws: f.calls - f.shadowCalls, kTriangles: Math.round((f.triangles - f.shadowTriangles) / 1000) });
  out[name] = row;
}
const all = Object.values(out).map((r) => r.frame).sort((a, b) => a - b);
return { size: `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`, median: all[all.length >> 1], worst: all.at(-1), out };

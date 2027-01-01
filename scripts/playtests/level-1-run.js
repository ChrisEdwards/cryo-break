// Level 1 in one go, as a player gets it: the first frame, the thaw, every room in order with its secrets, both cards, the crane,
// the strike, the purge, Prime, the ride. No teleports and no story events sent by hand. It writes down everything that
// happens, in order, so that two versions of the level can be compared: `node scripts/level-1-run.ts` (which goes on
// into Level 2). The player is unhurt and never runs dry unless `mortal`.
(() => {
const FRAME = 1 / 60, r1 = (n) => +n.toFixed(1);
globalThis.playLevel1 = async function ({ c, shot }, { mortal = false, skip = false, to = null, gpu = false } = {}) {
  const p = c.playtest, g = c.game, { player } = g, w = g.weapons, log = [], seen = new Set(), snags = [], views = []; let stopped = null;
  const REACHED = new Error(`reached "${to}"`), now = () => g.time.now, note = (kind, what) => log.push([r1(clock), kind, what]);
  let clock = 0, frames = 0, stageName = 'start', peak = {}, objective = '', zone = '';
  const once = (kind, what) => { const k = `${kind} ${what}`; if (!seen.has(k)) { seen.add(k); note(kind, what); } };
  const wrap = (o, name, before) => { const was = o[name]; o[name] = function (...a) { before(...a); return was.apply(this, a); }; };
  wrap(g.dialogue.sink, 'start', (line) => note('line', `${line.who}: ${line.text}`));
  wrap(g, 'emit', (id) => once('event', id));
  wrap(g.hud, 'toast', (m) => note(/^\+20 CELLS|AMMO|OVERCLOCK/.test(m) ? 'drop' : 'toast', m)); wrap(g.hud, 'boss', (m) => note('boss', m || 'gone'));
  wrap(g.hud, 'caption', (m) => note('caption', [].concat(m).join(' / ')));
  const fin = g.onFinish; let finished = false; g.onFinish = () => { finished = true; note('finish', JSON.stringify({ kills: g.stats.kills, secrets: [...g.stats.secrets].sort(), deaths: g.stats.deaths })); fin?.(); };
  const taken = new Set(), doors = new Map(), waves = new Map(); let music;
  function watch() {
    const o = g.objectiveText?.() ?? g.script.objective(); if (o !== objective) { objective = o; note('objective', o); }
    if (g.zone?.id !== zone) { zone = g.zone?.id; note('room', zone); }
    for (const k of g.pickups) if (k.taken && !k.drop && !taken.has(k)) { taken.add(k); note('pickup', `${k.kind} at ${k.pos.toArray().map(Math.round)}`); }
    for (const d of g.doors) if (d.open > 0.5 && !doors.has(d)) { doors.set(d, 1); note('door', d.def.id); }
    for (const q of g.waves) { const s = `${q.idx}${q.done ? ' done' : ''}`; if (waves.get(q) !== s) { if (waves.has(q)) note('wave', `${q.def.id} ${s}`); waves.set(q, s); } }
    for (const f of g.flags) if (!f.startsWith('ev:')) once('flag', f);
  }
  // What the page asks of the machine in play: each of these is a burst of work on other threads, and on Linux the sound
  // is mixed on an ordinary one (skill `sfx`). Shaders by their mesh, pictures by their size, and slow steps.
  let sent = 0;
  if (gpu) {
    const R = c.renderer, draw = R.renderBufferDirect, P = R.getContext();
    R.renderBufferDirect = function (...a) {
      const had = R.info.programs.length; draw.apply(this, a); if (R.info.programs.length === had) return;
      const m = a[3], path = []; for (let q = a[4]; q && path.length < 4; q = q.parent) path.push(q.name || q.type);
      once('shader', `${m.name || m.type} on ${path.join(' < ')}`);
    };
    const size = (a) => { const x = a.find((v) => v && typeof v === 'object'); return x?.byteLength ?? (x?.width ? x.width * x.height * 4 : 0); };
    for (const n of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'compressedTexImage2D', 'compressedTexSubImage2D', 'bufferData', 'bufferSubData']) { const real = P[n]; P[n] = function (...a) { sent += size(a); return real.apply(this, a); }; }
  }
  function step(opts) {
    const began = performance.now(); sent = 0;
    if (!mortal) { player.health = 100; if (w.owned.has('pulse') && w.cells < 40) w.cells = 40; }
    p.step(FRAME, opts); const took = performance.now() - began; clock += FRAME; frames++; watch();
    if (gpu) { p.render(); if (took > 25) note('slow step', `${took.toFixed(0)} ms`); if (sent > 2e7) note('sent', `${(sent / 1e6).toFixed(0)} MB`); }
    if (frames % 12 === 0) { const q = (p.render(), c.render()), calls = q.calls - (q.shadowCalls ?? 0); const k = zone ?? '-'; const was = peak[k] ?? 0; if (calls > was) { peak[k] = calls; peak[`${k} at`] = `${stageName} ${player.pos.toArray().map(r1)} yaw ${r1(player.yaw)}`; if (calls > 280) peak[`${k} parts`] = parts(); } }
  }
  /** Who drew it: draws by room, then the commonest materials that no room owns. */
  function parts() {
    const by = {}, undo = [];
    g.scene.traverseVisible((o) => { if (!o.isMesh && !o.isPoints && !o.isSprite) return; const was = o.onAfterRender; undo.push([o, was]); let at = o; while (at && !at.userData.zone) at = at.parent; const z = at?.userData.zone, m = [].concat(o.material)[0]; const bot = !z && g.enemies.find((e) => { for (let q = o; q; q = q.parent) if (q === e.group || q === e.root) return true; return false; });
      const k = z ? String(z) : bot ? `robot ${bot.type}${bot.dead ? ' (dead)' : ''}` : `- ${o.name || o.parent?.name || ''} ${m.name || m.type}`; o.onAfterRender = (r, s, cam, ...rest) => { was.call(o, r, s, cam, ...rest); if (cam === g.camera) by[k] = (by[k] ?? 0) + 1; }; });
    p.render(); for (const [o, was] of undo) o.onAfterRender = was;
    return Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, n]) => `${k} ${n}`).join(', ');
  }
  const wait = (s, opts) => { for (let t = 0; t < s; t += FRAME) step(opts); };
  const where = () => `${player.pos.toArray().map(r1)} in ${zone}, "${objective}"`;
  const until = (what, test, seconds, opts) => { for (let t = 0; t < seconds && !test(); t += FRAME) step(typeof opts === 'function' ? opts() : opts); if (!test()) throw new Error(`${what}: ${where()}`); };
  const look = ([x, y, z]) => { const e = player.eye(); player.yaw = Math.atan2(e.x - x, e.z - z); player.pitch = Math.atan2(y - e.y, Math.hypot(e.x - x, e.z - z)); };
  /** A swing needs a fresh click, which only the pad gives. */
  const swing = () => frames % 34 < 5 ? { buttons: ['r2'] } : {};
  const foes = (reach = 40) => g.enemies.filter((e) => !e.dead && !e.suspended && !e.stowed && e.chest.distanceTo(player.eye()) < reach && g.physics.los(player.eye(), e.chest)).sort((a, b) => a.chest.distanceTo(player.pos) - b.chest.distanceTo(player.pos));
  let hot = false;
  /** One frame: feet toward `to`, gun on the nearest robot in sight. */
  function act(to, armed = true) {
    const foe = armed && foes()[0], keys = []; let fire = false, punch = false;
    if (foe) {
      const d = foe.chest.distanceTo(player.eye()); look(foe.chest.clone().addScaledVector(foe.vel ?? foe.chest.clone().set(0, 0, 0), d / 90).toArray());
      if (!w.owned.has('pulse')) { to = foe.pos.toArray(); punch = d < 2.7; }
      else { if (w.current !== 'pulse') w.select('pulse'); hot = w.heat > 0.86 || (hot && w.heat > 0.3); fire = !hot; }
    }
    if (to) {
      const dx = to[0] - player.pos.x, dz = to[2] - player.pos.z, d = Math.hypot(dx, dz) || 1;
      if (!foe) { player.yaw = Math.atan2(-dx, -dz); player.pitch *= 0.9; }
      const f = (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d, r = (Math.cos(player.yaw) * dx - Math.sin(player.yaw) * dz) / d;
      if (f > 0.38) keys.push('KeyW'); if (f < -0.38) keys.push('KeyS'); if (r > 0.38) keys.push('KeyD'); if (r < -0.38) keys.push('KeyA');
    }
    step(punch ? { keys, ...swing() } : { keys, fire });
  }
  /** Through each point in turn. */
  function go(points, { armed = true, near = 0.7, limit = 40, stop = () => false } = {}) {
    for (const to of points) {
      let best = Infinity, better = clock, tries = 0; const from = clock;
      while (!stop() && !(Math.hypot(player.pos.x - to[0], player.pos.z - to[2]) < near && Math.abs(player.pos.y - to[1]) < 1.4)) {
        const d = Math.hypot(player.pos.x - to[0], player.pos.z - to[2]); if (d < best - 0.2) { best = d; better = clock; }
        if (clock - better > 1.5) { { const foe = armed && foes()[0]; snags.push(`stuck at ${where()} going to ${to}${foe ? `, after a ${foe.type} at ${foe.pos.toArray().map(r1)}` : ''}`); } const side = tries++ % 2 ? 'KeyA' : 'KeyD', long = 24 + 12 * tries; for (let i = 0; i < long; i++) { look([to[0], to[1] + 1, to[2]]); step({ keys: i < 3 ? ['KeyW', 'Space'] : i < long * 0.7 ? [side] : ['KeyW', side] }); } better = clock; best = Infinity; }
        if (clock - from > limit) throw new Error(`could not get to ${to}: ${where()}`);
        act(to, armed);
      }
    }
  }
  /** Round and round the room, shooting, until it is over. */
  function fight(loop, over, limit = 600) {
    const from = clock; let i = 0, lost = clock;
    while (!over()) { if (clock - from > limit) throw new Error(`fight not over: ${where()} left ${g.enemies.filter((e) => !e.dead).map((e) => `${e.type} ${e.pos.toArray().map(Math.round)}`).join('; ')}`); 
      if (foes()[0]) lost = clock;
      // a poor shot: past two minutes, Prime gives way as it would to a good one, a stage at a time
      const prime = clock - from > 120 && g.enemies.find((e) => e.type === 'prime' && !e.dead);
      if (prime) { const blow = { amount: 60, point: prime.chest.clone(), dir: prime.chest.clone().sub(player.pos).normalize(), kind: 'pulse' }, s = prime.segs.findIndex((q) => q.hp > 0); if (s >= 0) prime.segmentHit(s, blow); else prime.damage(blow); }
      // out of sight too long (down the well, on the catwalk): go and look for it
      const gone = clock - lost > 8 && g.enemies.find((e) => !e.dead && !e.stowed); if (gone) { for (let k = 0; k < 120 && !over() && !foes()[0]; k++) act(gone.pos.toArray()); lost = clock - 5; }
      go([loop[i++ % loop.length]], { stop: over }); }
  }
  /** Shoot, or swing, at a thing until it gives. */
  function breakIt(at, done, seconds = 12) { until(`break ${at.map(r1)}`, done, seconds, () => { look(at); return w.owned.has('pulse') ? { fire: w.heat < 0.85 } : swing(); }); }
  const panel = (id) => g.fracts.find((f) => f.def.id === id), middle = (f) => f.def.min.map((v, i) => (v + f.def.max[i]) / 2), dead = (id) => () => { const f = panel(id); return !f || f.dead || f.broken; };
  const quiet = (s = 14) => { for (let t = 0; t < s && g.dialogue.current; t += FRAME) step(); };
  async function stage(name) { stageName = name; note('stage', name); p.render(); await shot(name); if (name === to) throw REACHED; }
  try {
    watch(); await stage('first-frame');
    if (skip) { wait(5.5); until('skip', () => g.script.coldOpen.phase === 'free', 6, { keys: ['Space'] }); }
    else { wait(6); await stage('in the pod'); until('the thaw lets go', () => g.script.coldOpen.phase === 'free' && g.script.coldOpen.glassAllowed(), 90); }
    quiet(); await stage('thawed');
    breakIt(middle(panel('podGlass')), () => g.flags.has('awake'), 20); wait(1);
    go([[0, 0.35, -4.5], [0, 0, -9], [2.6, 0, -12.4], [3.1, 0, -13]], { armed: false, stop: () => w.owned.has('wrench') }); await stage('wrench');
    fight([[0, 0, -14], [0, 0, -10]], () => { const o = g.script.openingWasp; return o.dead; }, 60); quiet(); await stage('first wasp down');
    { const h = middle(panel('pod13')); go([[-5, 0, h[2]], [-6.9, h[1] - 1.1, h[2]]], { near: 0.5 }); breakIt(h, dead('pod13')); const t = g.level.triggers.find((q) => q.id === 'secret_S1'), m = t.min.map((v, i) => (v + t.max[i]) / 2);
      go([[-9.5, h[1] - 1.1, h[2]], [m[0], m[1], h[2]], [m[0], m[1], -1.7]], { near: 0.45 }); wait(0.5); await stage('secret 1'); go([[m[0], m[1], h[2]], [-9.5, m[1], h[2]], [-6.5, m[1], h[2]], [0, 0, -12]], { near: 0.5 }); }
    // the gun first: with only the wrench it would run off the edge after a Wasp hovering over the pit
    go([[0, 0, -20], [0, 0, -26.5], [0, 0, -30], [3.4, 0, -30]], { near: 0.6, armed: false, stop: () => w.owned.has('pulse') }); until('the Pulse Repeater', () => w.owned.has('pulse'), 3, { keys: ['KeyW'] }); await stage('pulse');
    go([[1.2, 0, -30], [0, 0, -31.2]]); player.yaw = 0; player.pitch = 0; until('the edge', () => player.pos.z < -35.2, 3, { keys: ['KeyW'] }); step({ keys: ['KeyW', 'Space'] }); wait(0.24, { keys: ['KeyW'] }); step({ keys: ['KeyW', 'ShiftLeft'] }); until('over the pit', () => player.grounded, 3, { keys: ['KeyW'] });
    note('landed', player.pos.z < -44 ? 'far side' : 'fell'); const corridor = () => g.waves.filter((q) => /corridor/.test(q.def.id)).every((q) => q.done);
    fight([[0, 0, -46], [1.4, 0, -48], [-1.4, 0, -48]], corridor, 90); await stage('corridor clear');
    go([[0, 0, -48], [0, 0, -52]]); breakIt(middle(panel('S4panel')), dead('S4panel')); go([[2.9, 0, -52], [4.6, 0, -52]], { near: 0.5 }); wait(0.4); go([[5.2, 0, -52.8], [2.9, 0, -52], [0, 0, -52], [0, 0, -58], [0, 0, -62.5]], { near: 0.5 }); await stage('the atrium');
    const hall = [[10.5, 0, -69.6], [12, 0, -76], [12.5, 0, -81], [11, 0, -88.6], [0, 0, -91.6], [-11, 0, -88.6], [-12.5, 0, -81], [-12, 0, -76], [-10.5, 0, -69.6]];
    fight(hall, () => g.flags.has('atrium_clear')); wait(2.5); quiet(20); await stage('atrium clear');
    go([[-12, 0, -76], [-14, 0, -81], [-23, 0, -81]]);
    const ward = [[-27, 0, -77], [-27, 0, -88.2], [-31.5, 0, -88.2], [-31, 0, -81]]; fight(ward, () => g.waves.find((q) => q.def.id === 'ward').done, 120); await stage('ward clear');
    { const f = panel('S2grate'); go([[-27, 0, -88.2], [-27, 0, -90.8]]); breakIt(middle(f), dead('S2grate')); go([[-27, 0, -94], [-27, 0, -96.8]], { near: 0.5, stop: () => w.owned.has('lance') }); wait(0.4); await stage('secret 2'); go([[-27, 0, -94], [-27, 0, -90]]); }
    go([[-31, 0, -88.2], [-33, 0, -88.2], [-34.9, 0, -88.2]]); fight([[-34.7, 0, -88], [-34.7, 0, -81], [-34.7, 0, -73.5]], () => g.flags.has('theatre_done'), 180); await stage('theatre clear');
    { const k = g.pickups.find((q) => q.kind === 'card_cyan'); go([[-34.7, 0, -81], [k.pos.x + 1.1, 0, k.pos.z]], { near: 0.5, stop: () => k.taken }); until('blue card', () => k.taken, 4, () => { look(k.pos.toArray()); return { keys: ['KeyW'] }; }); } await stage('blue card'); quiet();
    go([[-34.7, 0, -81], [-34.7, 0, -88.2], [-31, 0, -88.2], [-27, 0, -87], [-25, 0, -81], [-18, 0, -81], [-12.5, 0, -81], [-11, 0, -70], [11, 0, -70], [12.5, 0, -81], [18.5, 0, -81], [23, 0, -81]]); await stage('cold storage');
    fight([[26.4, 0, -80], [26.4, 0, -92], [41.6, 0, -92], [41.6, 0, -73.1], [26.4, 0, -73.1]], () => g.flags.has('cold_clear')); await stage('cold clear'); g.guide && until('the reveal ends', () => !g.guide.frame.owns, 30);
    go([[41.6, 0, -73.1], [44, 0, -70.4]]); breakIt(middle(panel('S3ice')), dead('S3ice'), 20); go([[44, 0, -66.4], [44.6, 0, -64.4]], { near: 0.5 }); wait(0.4); await stage('secret 3');
    go([[44, 0, -66.4], [44, 0, -70.6], [41.6, 0, -73.1], [26.4, 0, -73.1], [26.4, 0, -70.15], [28, 0, -70.15], [43, 5, -70.15], [44.6, 5, -70.15], [45, 5, -74.4], [45.6, 5, -76.8], [45.4, 5, -79.6], [44.45, 5, -82.45]], { limit: 60 });
    const crane = () => g.script.coldStorage.state, lever = g.level.handGears?.find?.((q) => q.signal === 'crane_drive')?.pos ?? [45.8, 6.0, -81.9];
    const pull = (from) => until('the drive master', () => crane() !== from, 14, () => { look(lever); return { keys: ['KeyE'] }; });
    pull('standby'); until('the crane stalls', () => crane() === 'locked', 30); until('hands back', () => !g.guide.frame.owns, 30); await stage('crane stalled');
    const down = [[45.4, 5, -79.6], [45.6, 5, -76.8], [45, 5, -74.4], [44.6, 5, -70.15], [43, 5, -70.15], [28, 0, -70.15], [26.4, 0, -73.1]], up = [...down].reverse();
    go([...down, [27.5, 0, -80]]); wait(0.5); breakIt([32.45, 1.34, -81.2], () => crane() === 'vented', 15); wait(1.2); go([[26.6, 0, -81]]); wait(0.6);
    until('the vapour lights', () => crane() !== 'vented', 20, () => { look([33.8, 2.6 + Math.sin(frames * 0.05) * 1.6, -82.4]); return { fire: w.heat < 0.85 }; }); wait(0.7); await stage('fireball');
    until('the brakes clear', () => crane() === 'ready', 40); go([...up, [44.45, 5, -82.45]], { limit: 60 }); pull('ready'); until('the cab docks', () => crane() === 'docked', 40); quiet(20); await stage('crane docked');
    { const k = g.pickups.find((q) => q.kind === 'card_amber'); until('amber card', () => k.taken, 12, () => { look([k.pos.x, k.pos.y, k.pos.z]); player.pitch = 0; return { keys: ['KeyW'] }; }); } await stage('amber card'); quiet();
    go([[44.45, 5, -82.45], ...down, [23.5, 0, -81], [18.5, 0, -81], [12.5, 0, -81]], { limit: 60, stop: () => g.guide.frame.owns || g.script.atrium.incoming || g.script.atrium.revealing }); await stage('the strike');
    until('the lockdown', () => g.flags.has('coolant_purge'), 90, () => ({ keys: g.guide.frame.owns ? [] : [] })); await stage('the purge');
    fight(hall, () => g.enemies.some((e) => e.type === 'prime' && !e.dead), 300); await stage('prime');
    fight(hall, () => g.flags.has('purge_done'), 300); await stage('prime down'); wait(3); quiet(20);
    go([[-12, 0, -88], [-8, 0, -90.5], [-2.4, 0, -91.5], [-2.4, 1.2, -97], [0, 1.2, -99.6], [0, 1.2, -102.2], [0.6, 1.2, -104.8]], { near: 0.6 }); await stage('aboard');
    if (!p.work('exit')) throw new Error('the lift button'); wait(4); await stage('the climb');
    until('the report', () => finished, 120); await stage('report');
  } catch (e) { note('stopped', e.message); if (e !== REACHED) stopped = `${stageName}: ${e.message}`; try { p.render(); await shot('stopped'); } catch {} }
  return { log, snags, stopped, peak, health: player.health };
};
})();

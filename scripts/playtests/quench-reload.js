// foundry-refit --run scripts/playtests/quench-reload.js   (checks the reload in play, 8 s)
// foundry-refit --size 640x360 --sheet -e 'globalThis.FILM="stand"' --run scripts/playtests/quench-reload.js
// The quench gun's reload from the player's eye, frame by frame. FILM: stand, every (each 1/60 s; narrow it with FROM and TO), run, turn,
// up, down, fov (60, 80, 100 and 120), away (switch and back), hand (a button pressed halfway), dry (the last canister, then a find).
const w = g.weapons, pl = g.player, F = 1 / 60;
p.clearRobots();
p.pose([-60, 0, -46], [-79, 0.3, -46]);
w.give('quench'); w.select('quench'); w.coolant = 10;
p.step(1);
const film = globalThis.FILM;
const fire = (o = {}) => p.step(F, { ...o, fire: true });
/** shots at these times after the trigger, holding keys, with `each` before every frame */
async function reel(name, times, o = {}, each) {
  let f = 0;
  for (const t of times) {
    const to = Math.round(t / F);
    for (; f < to; f++) { each?.(f * F); p.step(F, { ...o, fire: f === 0 }); }
    await shot(name + ' ' + t.toFixed(2));
  }
}
const beats = [0.03, 0.08, 0.13, 0.18, 0.23, 0.27, 0.33, 0.4, 0.47, 0.53, 0.59, 0.65, 0.71, 0.77, 0.83, 0.87, 0.91, 0.95, 1.0, 1.05, 1.11, 1.15, 1.18, 1.22, 1.27, 1.33, 1.4, 1.5];
const few = [0.03, 0.25, 0.45, 0.6, 0.72, 0.84, 0.92, 1.0, 1.1, 1.19, 1.3, 1.5];
if (film === 'stand') await reel('', beats);
if (film === 'every') await reel('', Array.from({ length: Math.round(((globalThis.TO ?? 1.5) - (globalThis.FROM ?? 0)) / F) }, (_, i) => (globalThis.FROM ?? 0) + (i + 1) * F));
if (film === 'run') { p.step(0.5, { keys: ['KeyW'] }); await reel('run', few, { keys: ['KeyW'] }); }
if (film === 'up' || film === 'down') { pl.pitch = film === 'up' ? 1.2 : -1.2; p.step(0.4); await reel(film, few); }
if (film === 'turn') { await reel('turn', few, {}, (t) => { pl.yaw += 0.06; pl.pitch = 0.4 * Math.sin(t * 9); }); }
if (film === 'fov') for (const fov of [60, 80, 100, 120]) { g.settings.fov = fov; p.step(1.6); await reel('fov' + fov, [0.25, 0.6, 0.72, 0.88, 1.0, 1.1]); }
if (film === 'away') {
  w.give('pulse'); w.select('quench'); p.step(1);
  await reel('', [0.6, 0.7]); w.select('pulse');
  for (let i = 0; i < 4; i++) { p.step(0.034); await shot('away ' + i); }
  w.select('quench');
  for (let i = 0; i < 6; i++) { p.step(0.05); await shot('back ' + w.reload.t.toFixed(2)); }
}
if (film === 'dry') {
  w.coolant = 1; p.step(0.1); await reel('last', [0.2, 0.4, 0.8, 1.6]);
  w.coolant += 5; for (let i = 0; i < 12; i++) { p.step(0.1); await shot('found ' + w.reload.t.toFixed(2)); }
}
/** in front of the freight lift's button, near enough to press it */
function atButton() {
  const { pos: [x, y, z], yaw } = g.level.handGear.find((d) => d.signal === 'freight_go');
  p.pose([x + Math.sin(yaw) * 0.75, y - 1.05, z + Math.cos(yaw) * 0.75], [x, y, z]);
}
if (film === 'hand') {
  atButton(); p.step(1); await reel('', [0.6]);
  for (let i = 0; i < 60; i++) { p.step(1 / 30, { keys: i < 3 ? ['KeyE'] : [] }); if (i % 3 === 0) await shot(i + ' ' + w.reload.t.toFixed(2)); }
}
if (film) return [w.reload.t, w.coolant];

const { audio } = await import('/src/audio/index.ts');
const out = {}, K = 1.5, eps = 1e-6;
const check = (ok, msg) => { if (!ok) throw Error(msg + ' ' + JSON.stringify(out)); };
const reset = () => { p.pose([-60, 0, -46], [-79, 0.3, -46]); w.coolant = 10; w.select('quench'); w.resetReload(); p.step(1); };
/** seconds from now until the next canister leaves, doing `o` */
const next = (o = { fire: true }, max = 4) => { const n = w.coolant; let s = 0; while (w.coolant === n && s < max) { p.step(F, typeof o === 'function' ? o(s) : o); s += F; } return +s.toFixed(3); };
// Every sound asked for, and which of them were cut short.
const heard = [], cut = [], real = audio.play.bind(audio);
audio.play = (name, o) => { heard.push(name); const stop = real(name, o); return () => { cut.push(name); stop?.(); }; };

// it loads itself, trigger held or not, with every sound in order
reset(); fire(); heard.length = 0;
out.held = next();
out.sounds = [...new Set(heard.filter((n) => n.startsWith('quench_') && !['quench_spent', 'quench_fire', 'quench_rupture'].includes(n)))];
check(out.held >= K - eps && out.held < K + 0.05, 'a held trigger fires as soon as it is loaded, and no sooner');
check(String(out.sounds) === 'quench_open,quench_eject,quench_draw,quench_shove,quench_shut,quench_charge', 'the sounds');
check(!cut.length, 'a sound was cut in a reload nobody touched');
p.step(1.6); check(w.reload.ready && w.coolant === 8, 'loads with the trigger let go');
// (a click is the pad's trigger here: `fire` only holds) A pull just before it is ready still counts, and one long before does not
fire(); p.step(K - 0.1 - F); p.step(F, { buttons: ['r2'] }); p.step(0.2); out.early = w.coolant; check(w.coolant === 6, 'an eager trigger is kept');
p.step(1.6); fire(); p.step(0.6); p.step(F, { buttons: ['r2'] }); p.step(1.5); check(w.coolant === 5, 'a trigger pulled long before is not');
// it never slows you
const dash = (shoot) => { reset(); const at = pl.pos.clone(); p.step(F, { keys: ['KeyW'], fire: shoot }); p.step(1.2, { keys: ['KeyW'] }); return pl.pos.distanceTo(at); };
out.run = [dash(false), dash(true)].map((m) => +m.toFixed(2)); check(Math.abs(out.run[0] - out.run[1]) < 0.05, 'the reload slows you');
// put away and taken back: the clock never stops and never hurries, and its sounds stop with it
w.give('pulse'); w.give('wrench');
out.away = [];
for (const [gone, back] of [[0.45, 0.6], [0.45, 1.3], [0.9, 1.0], [1.2, 1.45], [0.45, 2.4]]) {
  reset(); fire(); let s = F; cut.length = 0;
  for (; s < gone; s += F) p.step(F);
  w.select('wrench'); p.step(F); s += F;
  for (; s < back; s += F) p.step(F);
  w.select('quench'); s += next();
  out.away.push([gone, back, +s.toFixed(2)]);
  check(s >= Math.max(K, back) - eps && s < Math.max(K, back) + 0.25, 'switching changed the reload');
  check(gone > 0.5 || cut.includes('quench_draw'), 'a sound went on without the gun');
}
// a hand on a button: the reload waits for it, and goes on
atButton(); w.coolant = 10; w.resetReload(); p.step(1); fire(); p.step(0.6 - F);
p.step(0.1, { keys: ['KeyE'] }); const at = w.reload.t; p.step(0.3); check(w.reload.t === at && !w.reload.ready, 'it loads with the hand on a button');
p.step(1.9); out.button = [+at.toFixed(2), w.reload.ready]; check(w.reload.ready, 'the reload never came back');
// a controller
reset(); p.step(F, { buttons: ['r2'] }); check(w.coolant === 9, 'the controller fires'); out.pad = next({ buttons: ['r2'] }); check(out.pad >= K - eps && out.pad < K + 0.05, 'controller reload');
// the last one, then a find
reset(); w.coolant = 1; fire(); p.step(3); out.dry = [w.reload.empty, +w.reload.t.toFixed(2)]; check(w.reload.empty && !w.reload.ready, 'it loads without a canister');
p.step(0.3, { fire: true }); check(w.coolant === 0, 'fires dry'); w.coolant = 5; p.step(1.2); check(w.reload.ready, 'a find starts it');
// the empties: real, capped, and they come to rest on the floor
reset(); heard.length = 0;
for (let i = 0; i < 9; i++) { w.coolant = 10; fire(); p.step(0.5); out.empties = Math.max(out.empties ?? 0, w.spent.live.length); w.reload.reset(); }
p.step(1.5); const lying = w.spent.live.map((s) => s.body.translation().y - pl.pos.y);
out.empties = [out.empties, w.spent.live.length, heard.filter((n) => n === 'quench_spent').length, +Math.min(...lying).toFixed(2), +Math.max(...lying).toFixed(2)];
check(out.empties[0] <= 7 && out.empties[1] <= 6 && lying.every((y) => y > -0.05 && y < 0.3), 'the empties');
// death in the middle, and back at the checkpoint
reset(); fire(); p.step(0.6); pl.god = false; pl.damage(1e4, null); check(pl.dead, 'dies'); p.step(0.5);
for (let i = 0; i < 200 && pl.dead; i++) p.step(0.1);
check(!pl.dead && w.reload.ready && !w.spent.live.length, 'a restart gives you a loaded gun and a clean floor');
audio.play = real;
return out;

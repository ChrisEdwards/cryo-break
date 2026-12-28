// foundry-refit --size 640x360 --sheet --run scripts/playtests/quench-reload.js
// The quench gun's reload from the player's eye, frame by frame. FILM picks what to film: stand (the default), every (each 1/60 s; narrow it with
// FROM and TO), run, up, down, fov (60, 80, 100 and 120), away (switch and back), lever, dry. Without --sheet it only runs the checks.
const w = g.weapons, pl = g.player, F = 1 / 60;
p.clearRobots();
p.pose([-60, 0, -46], [-79, 0.3, -46]);
w.give('quench'); w.select('quench'); w.coolant = 10;
p.step(1);
const film = globalThis.FILM ?? 'stand';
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
return [w.reload.t, w.coolant];

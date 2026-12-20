// The Arc-Wrench's charge: the ready cue against what the hit really does, at every way a charge can end. Takes the HUD
// shots (partial, ready, held, released) and measures the synthesized cues next to the wrench's other sounds.
// Run it at --size 960x540 too: nothing on the HUD may sit under the ring.
// npm run playtest -- wake-cycle --hud --size 1280x720 --run scripts/playtests/wrench-charge.js
const { audio } = await import('/src/audio/index.ts');
const { T } = await import('/src/tuning.ts');
const { SFX } = await import('/src/audio/sfx.ts');
const { Voice, NoiseBank } = await import('/src/audio/synth.ts');

const check = (ok, message) => { if (!ok) throw new Error(message); };
const STEP = 1 / 60, FULL = T.wrench.tap + T.wrench.chargeTime;
const pl = g.player, w = g.weapons, ring = document.getElementById('chargering');
const heard = [], live = new Set(), play = audio.play;
audio.play = (name, opts) => {
  heard.push(name);
  const stop = play.call(audio, name, opts);
  if (!opts?.interruptible) return stop;
  const tag = { name }; live.add(tag);
  return () => { live.delete(tag); stop?.(); };
};
const count = (name) => heard.filter((n) => n === name).length;
const lit = () => ring.classList.contains('ready'), shown = () => getComputedStyle(ring).visibility !== 'hidden';
const hold = (s) => p.step(s, { fire: true });
const idle = (what) => { check(!shown() && !lit(), `${what}: the ring is still up`); check(!live.size, `${what}: still sounding ${[...live].map((t) => t.name)}`); };

w.give('wrench'); w.give('pulse'); w.select('wrench');
p.clearRobots();
// the first checkpoint with a clear arm's reach ahead of it (the first zone's is inside your pod)
const { at, yaw } = p.info().zones.slice(1).map((z) => ({ at: new V(...z.checkpoint), yaw: z.yaw })).find(({ at, yaw }) => {
  pl.teleport(at, yaw); pl.pitch = 0;
  const eye = pl.eye();
  return g.physics.los(eye, eye.clone().addScaledVector(pl.forward(), 4));
});
g.checkpoint = { pos: at.clone(), yaw };
let bot;
/** a fresh robot, standing still in arm's reach */
function target() {
  p.clearRobots();
  pl.teleport(at, yaw); pl.pitch = -0.05;
  const f = pl.forward();
  bot = g.spawnEnemy('bulwark', new V(at.x + f.x * 2.6, at.y, at.z + f.z * 2.6), true);
  bot.hold = true; bot.update = () => {};
  bot.hp = bot.maxHp = 1000; // its back is a weak point, and a dead robot can't freeze
  p.step(1);
  heard.length = 0;
}

try {
  // every release time from a tap to well past full: the cue and the freeze agree, to the frame
  const times = [0.1, 0.2, 0.4, 0.8, 1.1, 1.2, FULL - 2 * STEP, FULL - STEP, FULL, FULL + STEP, FULL + 2 * STEP, 1.6, 3];
  const table = [];
  for (const s of times) {
    target();
    hold(s);
    const ready = lit(), cue = count('wrench_ready'), up = shown();
    p.step(0.5);
    const froze = bot.frozen > 0;
    table.push(`${s.toFixed(3)}s ring ${up ? (ready ? 'READY' : 'charging') : 'off'} -> ${froze ? 'froze' : count('wrench_swing') ? 'swung' : 'nothing'}`);
    check(ready === froze && cue === (froze ? 1 : 0), `held ${s}s: ready ${ready}, cue ${cue}, froze ${froze}`);
    check(up === s > T.wrench.tap, `held ${s}s: ring ${up ? 'up' : 'missing'}`);
    if (s < T.wrench.tap) check(!up && count('wrench_swing') === 1 && !count('wrench_charge'), `a ${s}s tap showed or sounded a charge`);
    idle(`held ${s}s, let go`);
  }

  // the pictures
  target();
  hold(0.35); await shot('charge-1-early');
  hold(0.45); await shot('charge-2-partial');
  while (!lit()) hold(STEP);
  await shot('charge-3-ready');
  // clear of everything else on the HUD, all of it showing at its longest, at the largest HUD scale and subtitles
  const hud = document.getElementById('hud'), body = document.body.dataset, was = [hud.style.getPropertyValue('--hud'), body.subs];
  g.hud.prompt('CLICK — STRIKE THE GLASS'); g.hud.toast('NO LANCE ROUNDS — PRESS 2', 9);
  g.hud.subtitle({ who: 'spark', text: 'Break the glass. Grab the wrench on your right. Click to swing. Hold to charge a thermal shock. It freezes whatever it hits.' });
  const overlaps = [], show = document.getElementById('traversal');
  for (const scale of [1.4, 1]) for (const subs of ['xl', 'm']) {
    hud.style.setProperty('--hud', scale); body.subs = subs; hold(STEP); show.hidden = false;
    const spot = [ring, ring.querySelector('.lbl')].map((e) => e.getBoundingClientRect());
    for (const id of ['prompt', 'toast', 'subtitle', 'traversal', 'vitals', 'armament', 'station-heat', 'hostiles', 'boss', 'cards', 'zone', 'lockmsg', 'crit']) {
      const r = document.getElementById(id).getBoundingClientRect();
      if (r.width && spot.some((a) => a.left < r.right && r.left < a.right && a.top < r.bottom && r.top < a.bottom)) overlaps.push(`${id} at scale ${scale}, subtitles ${subs}`);
    }
    if (scale === 1 && subs === 'm') { await new Promise((done) => setTimeout(done, 500)); await shot('charge-4-crowded'); } // the fades run in real time
  }
  // a four-line HUGE subtitle reaches the crosshair itself in a short window; it paints over the ring and stays readable
  const bad = overlaps.filter((o) => innerHeight >= 720 || !/^subtitle.*xl$/.test(o));
  check(innerHeight < 540 || !bad.length, `under the ring: ${bad}`);
  hud.style.setProperty('--hud', was[0] || 1); if (was[1]) body.subs = was[1]; else delete body.subs;
  g.hud.prompt(''); g.hud.toast('', 0); g.hud.subtitle(null);
  hold(T.wrench.readyBeat - 0.1); await shot('charge-5-held');
  hold(T.wrench.readyBeat * 1.5); await shot('charge-6-held-low');
  check(count('wrench_hold') >= 2, 'the hold never pulsed');
  p.step(0.1); await shot('charge-7-strike');
  p.step(0.5); await shot('charge-8-after');
  check(bot.frozen > 0, 'the pictured strike never froze');

  // everything else that can end a charge, part-way and at full
  const ends = {
    switch: () => w.select('pulse'),
    death: () => { pl.god = false; pl.shield = 0; pl.damage(9999); check(pl.dead, 'still alive'); },
    pause: () => document.dispatchEvent(new Event('pointerlockchange')), // no pointer lock here, so the game pauses
    checkpoint: () => g.restartCheckpoint(),
    'guided moment': () => g.restraint.hold('test'),
  };
  for (const [name, end] of Object.entries(ends)) for (const s of [0.8, 2.2]) {
    target();
    hold(s); check(shown() && lit() === s > FULL, `${name} at ${s}s: no charge to end (${JSON.stringify([shown(), lit(), w.current, w.wind.charge, w.switchT, g.restraint.who(), pl.handsBusy, g.time.scale])})`);
    const swings = () => count('wrench_release') + count('wrench_swing');
    end();
    check(!live.size || name === 'guided moment', `${name}: the charge kept sounding`);
    if (name === 'pause') { check(document.getElementById('hud').style.visibility === 'hidden', 'pause left the HUD up'); c.resume(); }
    p.step(STEP);
    if (name === 'death') check(!shown(), 'death left the ring up');
    p.step(0.2); idle(name);
    check(!swings() && !bot.frozen, `${name}: it swung on its own`);
    g.restraint.release('test');
    for (let i = 0; pl.dead && i < 600; i++) p.step(STEP);
    check(!pl.dead, 'never respawned'); pl.god = true; w.select('wrench'); p.step(0.5); idle(`${name}, after`);
  }
  // hurt but alive: the charge is still held, and still true
  target(); pl.god = false; hold(0.8); pl.damage(15, bot.chest); hold(0.6);
  check(lit(), 'a hit dropped the charge'); await shot('charge-9-hurt');
  p.step(0.5); check(bot.frozen > 0, 'hurt mid-charge: shown ready, never froze'); pl.god = true;

  // loudness of the cues, rendered offline
  const levels = {};
  for (const name of ['wrench_swing', 'wrench_hit', 'wrench_release', 'wrench_ready', 'wrench_hold', 'wrench_fizzle', 'ui_confirm']) {
    const ctx = new OfflineAudioContext(1, 48000, 48000), out = ctx.createGain();
    out.gain.value = SFX[name].gain ?? 1; out.connect(ctx.destination);
    SFX[name].run(new Voice(ctx, new NoiseBank(ctx), 0.004, 1, out, ctx.createGain()));
    const d = (await ctx.startRendering()).getChannelData(0);
    let peak = 0, sum = 0; for (const v of d) { peak = Math.max(peak, Math.abs(v)); } for (let i = 0; i < 14400; i++) sum += d[i] * d[i];
    levels[name] = `peak ${peak.toFixed(2)} rms ${Math.sqrt(sum / 14400).toFixed(3)}`;
  }
  return { table, levels, size: ring.getBoundingClientRect().width, overlaps };
} catch (e) { await shot('charge-failed'); return { error: e.message }; } finally { audio.play = play; }

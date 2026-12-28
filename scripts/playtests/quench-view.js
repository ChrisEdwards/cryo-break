// foundry-refit --size 960x540 --sheet --run scripts/playtests/quench-view.js
const w = g.weapons;
p.pose([-60, 0, -46], [-79, 0.3, -46]);
for (const id of ['pulse', 'scatter', 'lance', 'nova', 'quench']) {
  w.give(id);
  w.select(id);
  p.step(0.65);
  await shot(id);
}
if (globalThis.fills) {
  for (const count of [10, 3, 0]) {
    w.coolant = count;
    p.step(0.8);
    await shot('fill' + count);
  }
  w.coolant = 10;
  for (const name of ['t07', 'pooled07']) {
    p.step(1.1);
    p.step(1 / 60, { fire: true });
    p.step(0.07 - 1 / 60);
    await shot(name);
  }
  return w.coolant;
}
const start = w.muzzleWorld().toArray();
p.step(1 / 60, { fire: true });
await shot('launch');
for (const [time, stage] of [
  [0.1, 'open'],
  [0.18, 'feed'],
  [0.24, 'seat'],
  [0.37, 'ice'],
]) {
  p.step(time);
  await shot(stage);
}
const { NoiseBank, Voice } = await import('/src/audio/synth.ts');
const { SFX } = await import('/src/audio/sfx.ts');
const db = (v) => Math.round(20 * Math.log10(v));
const rows = [];
for (const name of ['nova_fire', 'nova_cycle', 'canister_burst', 'quench_fire', 'quench_open', 'quench_eject', 'quench_spent', 'quench_draw', 'quench_shove', 'quench_shut', 'quench_charge', 'quench_rupture']) {
  const ctx = new OfflineAudioContext(1, 48000, 48000),
    bank = new NoiseBank(ctx),
    dry = ctx.createGain();
  dry.gain.value = SFX[name].gain ?? 1;
  dry.connect(ctx.destination);
  SFX[name].run(new Voice(ctx, bank, 0.05, 1, dry, ctx.createGain()));
  const data = (await ctx.startRendering()).getChannelData(0);
  const rms = (a, b) => db(Math.sqrt(data.slice(a, b).reduce((s, x) => s + x * x, 0) / (b - a)));
  rows.push([name, db(data.reduce((s, x) => Math.max(s, Math.abs(x)), 0)), rms(2400, 12000), rms(12000, 26400)]);
}
return { start, ammo: w.coolant, levels: rows };

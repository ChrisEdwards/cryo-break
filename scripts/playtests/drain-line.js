// The drain line in every valve state, both orders: what sounds in the lane, the vault and the hall, the stream in the
// return channel, and how loud and how bright each state is, rendered offline.
// npm run playtest -- hydroponics --run scripts/playtests/drain-line.js
const L = '/src/levels/hydroponics/';
const W = await import(L + 'tower-layout.ts'), J = await import(L + 'jacket-layout.ts'), C = await import(L + 'coil-layout.ts');
const { DRAIN_OPEN, SUPPLY_SHUT } = await import(L + 'ring-valves.ts');
const { TOWER_FIRST_CLEAR } = await import(L + 'pump-layout.ts');
const { T } = await import('/src/tuning.ts');
const { audio } = await import('/src/audio/index.ts');
const { Emitters } = await import('/src/audio/emitters.ts');
const { NoiseBank, Voice } = await import('/src/audio/synth.ts');
const { SFX } = await import('/src/audio/sfx.ts');
const check = (ok, message) => { if (!ok) throw new Error(message); };

let cues = [];
const play = audio.play;
audio.play = function (name, opts) { if (name.startsWith('pipe_')) cues.push(name); return play.call(this, name, opts); };
const count = (name) => cues.filter((n) => n === name).length;

/** Level (dB) and brightness (Hz) of what a listener at `ear` hears from these emitters. Single cues: pass `sfx`. */
async function measure(defs, ear, sfx) {
  const seconds = 2.5, ctx = new OfflineAudioContext(1, 48000 * seconds, 48000), noises = new NoiseBank(ctx);
  const out = ctx.createGain(); out.connect(ctx.destination);
  ctx.listener.positionX.value = ear.x; ctx.listener.positionY.value = ear.y; ctx.listener.positionZ.value = ear.z;
  if (sfx) {
    const gain = ctx.createGain(), send = ctx.createGain();
    gain.gain.value = SFX[sfx].gain ?? 1; gain.connect(out);
    SFX[sfx].run(new Voice(ctx, noises, 0.3, 1, gain, send));
  } else {
    const emitters = new Emitters(ctx, out, noises, () => {});
    emitters.defs = defs;
    emitters.update(1, ear);
  }
  const data = (await ctx.startRendering()).getChannelData(0).subarray(sfx ? 14400 : 48000, sfx ? 14400 + 36000 : undefined);
  let sum = 0, slope = 0, peak = 0;
  for (let i = 1; i < data.length; i++) { sum += data[i] ** 2; slope += (data[i] - data[i - 1]) ** 2; peak = Math.max(peak, Math.abs(data[i])); }
  return { dB: +(10 * Math.log10(sum / data.length)).toFixed(1), Hz: Math.round(Math.sqrt(slope / sum) * 48000 / (2 * Math.PI)), peak: +peak.toFixed(2) };
}

const results = {};
const mid = J.LANE_ROUTE[9], views = {
  ramp: [[100.4, W.BASIN_FLOOR, -99.4], [99.3, W.BASIN_FLOOR + 1.6, -112]],
  mouth: [[103.6, W.CHANNEL_FLOOR, -121.1], [98.5, W.CHANNEL_FLOOR, -118.3]],
  channel: [[112, W.CHANNEL_FLOOR, -120.2], [122, W.CHANNEL_FLOOR, -121.8]],
  bridge: [[100.9, W.TENDING_DECK, -114], [99.3, W.BASIN_FLOOR + 3, -115.6]],
};
for (const first of [DRAIN_OPEN, SUPPLY_SHUT]) {
  if (first === SUPPLY_SHUT) check(await c.load('hydroponics'), 'Could not reload Hydroponics');
  const game = c.game, order = first === DRAIN_OPEN ? 'drain first' : 'supply first', log = results[order] = {};
  game.player.god = true;
  p.unlock(); p.clearRobots();
  game.emit(TOWER_FIRST_CLEAR);
  const runoff = game.scene.getObjectByName('Running return channel'), ice = game.scene.getObjectByName('tower-hall frozen basin');
  const lane = () => game.level.sounds.filter(({ kind }) => kind === 'pipe_run');
  const hall = () => game.level.sounds.filter(({ kind, pos }) => ['pipe_water', 'trickle'].includes(kind) && pos[2] < -100 && pos[0] < 140).length;
  const vault = () => game.level.sounds.find(({ kind, pos }) => kind === 'pipe_water' && Math.abs(pos[0] - C.DRAIN_WHEEL[0]) < 0.1);
  const look = async (name) => { p.pose(...views[name]); p.step(0.3); await shot(`${order.replace(' ', '-')}-${name}`); const f = c.render(); return { calls: f.calls - f.shadowCalls }; };
  async function inLane(label, seconds = 8) {
    cues = []; p.pose(mid, J.LANE_ROUTE[6]); p.step(seconds);
    const ear = game.player.eye();
    log[label] = { loops: lane().length, gurgles: count('pipe_gurgle'), drips: count('pipe_drip'), ...(lane().length ? await measure(lane(), ear) : {}) };
    return log[label];
  }
  const emitAtValve = (flag) => {
    // The valves only latch with the player in their room.
    if (flag === DRAIN_OPEN) p.pose(C.COIL_HIGH_CHECKPOINT, C.DRAIN_WHEEL); else p.pose([173.1, 14.8, -68.6], [170, 15, -60]);
    p.step(0.2); game.emit(flag);
    check(game.flags.has(flag), `${flag} did not latch in ${game.zone?.id}`);
    p.step(0.2);
  };

  let now = await inLane('neither');
  check(now.loops + now.gurgles + now.drips === 0 && hall() === 0 && !runoff.visible, `${order}: water before a valve was turned`);
  if (first === DRAIN_OPEN) log.hallDryDraws = (await look('bridge')).calls;
  emitAtValve(first);
  if (first === DRAIN_OPEN) {
    p.step(T.coilVault.drainSettle + 0.3);
    const fed = vault().water.rush;
    check(Math.abs(fed - T.coilVault.drainFed) < 0.01, `The fed drain settled at ${fed}`);
    log.vaultFed = await measure([vault()], new V(...vault().pos).add(new V(0, 0, 3)));
    now = await inLane('drain only');
    check(now.loops > 6 && now.gurgles === 0, 'The fed line must run steadily, with no gurgles');
    check(runoff.visible && !ice.visible && hall() === 3 && !game.level.iceFloors.some(({ max }) => Math.abs(max[2] + 94.5) < 0.1), 'The hall needs its stream, and no rink yet');
    game.playerDied(); p.step(3.5); game.restartCheckpoint(); p.step(1);
    check(lane().length === now.loops && hall() === 3 && runoff.visible, 'A death or restart changed the fed line');
    for (const name of Object.keys(views)) log[`draws ${name}`] = (await look(name)).calls;
  } else {
    now = await inLane('supply only');
    check(now.loops + now.gurgles === 0 && hall() === 0 && !runoff.visible, 'The drain still holds the water back');
  }
  emitAtValve(first === DRAIN_OPEN ? SUPPLY_SHUT : DRAIN_OPEN);
  p.step(T.coilVault.drainSettle + 0.3);
  check(Math.abs(vault().water.rush - T.coilVault.drainRunoff) < 0.01, `The vault drain did not drop to runoff: ${vault().water.rush}`);
  if (first === DRAIN_OPEN) log.vaultRunoff = await measure([vault()], new V(...vault().pos).add(new V(0, 0, 3)));
  check(ice.visible && runoff.visible && hall() === 2 && runoff.geometry.drawRange.count < Infinity, 'The return did not take over the stream cleanly');
  now = await inLane('both');
  check(now.loops > 6 && now.gurgles > 6, 'The draining line must gurgle');
  p.pose(C.COIL_HIGH_CHECKPOINT, C.DRAIN_WHEEL); p.step(0.2);
  game.emit(W.TOWER_RETURN_CLEAR); p.step(6);
  check(lane().length === 0, 'The empty line still runs');
  now = await inLane('won', 40);
  check(now.drips === T.drainLine.drips && now.gurgles === 0, `The empty line dripped ${now.drips} times`);
  now = await inLane('won, later', 20);
  check(now.drips + now.loops === 0, 'The empty line never fell silent');
}
results.cues = { gurgle: await measure(null, new V(), 'pipe_gurgle'), drip: await measure(null, new V(), 'pipe_drip'), oldDrip: await measure(null, new V(), 'drip'), shut: await measure(null, new V(), 'pipe_shut') };
audio.play = play;
return results;

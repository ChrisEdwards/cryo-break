// Clean plates from a level's reference cameras: no hands, robots or SPARK. Any spot named with two letters and a digit is
// one. The same poses frame the pictures in reference-images/<level>/, so a plate lies straight over its picture.
//   npm run playtest -- hydroponics compare=ph1,ph2      each beside its picture; all of them without a list
//   npm run playtest -- wake-cycle --run scripts/playtests/reference.js --size 1600x900      the plates alone
const level = g.def.id, { spots } = await (await fetch(`/src/levels/${level}/playtest.json`)).json();
const codes = globalThis.ONLY ?? Object.keys(spots).filter((name) => /^[a-z]{2}\d$/.test(name));
const frames = {};
let game = c.game;
const steps = (n, dt = 0.2) => { for (let i = 0; i < n; i++) { p.step(dt); p.clearRobots(); } };
/** Light, haze and exposure ease into a room over about 5 s. Wait until this one's have arrived, and no longer. */
const near = (a, b) => Math.abs(a - b) < 0.01 * Math.max(Math.abs(b), 0.01);
const settled = () => near(game.exposure, game.ambTarget.exposure) && near(game.hemiK, game.ambTarget.k) && near(game.scene.fog.density, game.fogDensityTarget);
const settle = () => { for (let i = 0; i < 35 && !settled(); i++) steps(1); };
/** Pictures of a room after something has happened to it. What a code does stays done for the codes after it. `own: true`
 *  keeps the player's own view (a held camera, someone in the picture); `held: true` stops the clock once the pose is taken. */
const after = {
  hydroponics: {
    ph3: async () => { // the lake has come down
      const { DRAIN_OPEN, SUPPLY_SHUT } = await import('/src/levels/hydroponics/ring-valves.ts'), { COIL_FIGHT_CLEAR } = await import('/src/levels/hydroponics/coil-layout.ts');
      p.pose([166.5, 14.8, -57], [166.5, 15, -50]); // out on the ice
      game.flags.add(DRAIN_OPEN).add(COIL_FIGHT_CLEAR).add(SUPPLY_SHUT);
      steps(40);
    },
  },
  'wake-cycle': {
    ac1: async () => { // lying back in your pod, SPARK's light at the glass
      await c.load(level); game = c.game; p.step(11);
      return { own: true, done: () => { p.ready(() => c.thaw()); } };
    },
    at5: async () => { // the board has just counted down to 1,472
      game.emit('pod_broken'); game.cards.add('amber');
      p.pose([0, 0, -64], [0, 6, -81]);
      game.emit('lockdown'); steps(45);
      game.script.atrium.reportLoss(true); p.step(1);
      return { held: true };
    },
    at6: async () => { // coolant over the well, which lasts only as long as there are robots left to fight
      if (!game.flags.has('lockdown_active')) await after[level].at5();
      game.script.atrium.respawn(); p.step(14);
      const { mist } = game.script.atrium.coolant;
      if (mist.amount < 0.95) throw new Error(`at6: the purge is only at ${mist.amount}`);
      return { held: true };
    },
    at7: async () => { // Prime is down: she is on standby, the bulkheads are up
      if (!game.flags.has('coolant_purge')) await after[level].at6();
      steps(30);
      if (!game.flags.has('purge_done')) game.emit('purge_done');
      game.script.coreArray.standby(); steps(40);
    },
    cs4: async () => { // the fireball has been and the cab is docked
      const cs = game.script.coldStorage, { VALVE } = await import('/src/levels/wake-cycle/coldstorage-props.ts');
      game.emit('cold_clear'); p.pose([44.2, 5, -80.9], [36, 7, -82.4]);
      cs.drive(); steps(50);
      cs.hitVent({ point: new V(...VALVE), kind: 'bullet', amount: 20 }, new V(-1, 0, 0));
      p.pose([40.2, 0, -78.4], [31.3, 0.5, -81.2]); cs.shot(game.player.eye(), new V(31.3, 0.5, -81.2)); steps(50);
      cs.drive(); steps(60);
    },
    sl1: async () => { game.cards.add('amber'); game.flags.add('purge_done'); }, // the dais door has to open
    sl2: async () => { game.script.lift.place(7.4); }, // on the way up
    sl3: async () => { game.script.lift.place(11.9); }, // the Deck 3 landing coming down to meet you
  },
  'foundry-refit': {
    rl5: async () => { await c.load(level); game = c.game; p.ready(() => c.thaw()); }, // every door shut again
    lb1: async () => { for (const f of ['clear_hooks0', 'clear_hooks1', 'clear_cache']) game.flags.add(f); game.cards.add('amber'); game.flags.add('bay_clear'); },
    fl1: async () => { game.flags.add('titan_dead'); game.script.gate.set(false, true); },
    fl2: async () => { game.flags.add('titan_dead'); game.script.gate.set(false, true); },
    tn2: async () => { game.flags.add('titan_dead').add('opened').add('loader_seen'); game.script.mouth.set(false, true); game.script.gate.set(false, true); }, // the way out is open
  },
};
for (const code of codes) {
  game.player.god = true;
  const state = await after[level]?.[code]?.() ?? {};
  const { from: [x, y, z], at } = spots[code];
  if (!state.own) {
    p.pose(spots[code].from, spots[code].at);
    p.clearRobots(); game.projectiles.clearEnemy();
    if (!state.held) { p.step(0.6); settle(); }
    p.camera([x, y + 1.62, z], at); // its own lens: no hands, and no guided moment can turn it
    game.spark.visible = false;
  }
  p.render();
  await new Promise((done) => setTimeout(done, 500)); // photographs load the first time something wearing them is drawn
  p.render();
  const frame = c.render();
  frames[code] = { calls: frame.calls - frame.shadowCalls, triangles: frame.triangles - frame.shadowTriangles };
  await shot(code);
  p.camera();
  game.spark.visible = true;
  state.done?.();
}
return frames;

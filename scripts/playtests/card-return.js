// npm run playtest -- wake-cycle --sheet -e 'globalThis.ONLY=["sprint","run"]' --run scripts/playtests/card-return.js
// (and "stroll", "skip", "pad" in a second run beside it, with its own --out: half the wait)
// From the crane's last pull to the strike, at a sprint (over the rail, dashing), a run (down the ramp) and a stroll, and with
// the crane's guided moment skipped. The lines must come in story order at any speed, and the hall must still show you the
// array and the board from wherever you have got to. Clip lengths are real; the clock is the game's.
const { CRANE_DRIVE, consolePoint } = await import('/src/levels/wake-cycle/coldstorage-props.ts');
const lines = Object.values((await (await fetch('/voice/manifest.json')).json()).lines);
const length = new Map();
const measure = async (text) => {
  const file = lines.find((l) => l.text === text)?.file; if (!file) throw new Error(`no recording of "${text}"`);
  const a = new Audio(`/voice/${file}`); await new Promise((ok, no) => { a.onloadedmetadata = ok; a.onerror = no; }); length.set(text, a.duration);
};
const CHEER = 'Yeah, it worked! Good boy, Spark!', DOG = "Come on, I'm not a dog!", DAIS = 'Amber door, command dais. Back to the atrium.', SEEN = 'It has been seen.', BRACE = 'Brace for impact, Engineer.';
for (const t of [CHEER, DOG, DAIS, SEEN, BRACE]) await measure(t);
const r1 = (n) => +n.toFixed(2), F = 1 / 60;
const over = [[44.3, 5, -80.6], [40, 0, -80.2], [26, 0, -81], [18, 0, -81], [12, 0, -81], [0, 0, -81], [-12, 0, -81]];
const ramp = [[45.2, 5, -79], [45, 5, -74.4], [44.4, 5, -70.15], [28, 0, -70.15], [25, 0, -78], [23, 0, -81], [12, 0, -81], [0, 0, -81], [-12, 0, -81]];
// the short way round the well to the dais, past the east Grav-Lift: the shove lands you on its pad
const pad = [...over.slice(0, 4), [12.6, 0, -85], [12, 0, -88]];
const report = {}, faults = [];
for (const [name, route, how] of [['sprint', over, { dash: true }], ['run', ramp, {}], ['stroll', ramp, { linger: 6 }], ['skip', over, { dash: true, skip: true }], ['pad', pad, {}]]) {
  if (globalThis.ONLY && !globalThis.ONLY.includes(name)) continue;
  await c.load('wake-cycle'); await new Promise((ok) => setTimeout(ok, 3000)); // the title card fades on the browser's clock
  const g = c.game, me = g.player, cs = g.script.coldStorage, log = [], at = {};
  p.ready(() => c.thaw()); g.waves.forEach((w) => { if (w.def.id !== 'purge') w.done = true; }); p.clearRobots(); g.cards.add('cyan'); g.emit('cold_clear');
  let clock = 0, left = 0;
  const note = (what) => { at[what] ??= clock; log.push(`${r1(clock)} ${what}`); };
  g.dialogue.sink = { start: (l) => { note(l.text); left = length.get(l.text) ?? 3; g.hud.subtitle(l); return true; }, end: (l, cut) => { left = 0; g.hud.subtitle(null); note(`${cut ? 'CUT' : 'end'} ${l.text}`); }, voiceBusy: () => left > 0 };
  const step = (o) => { p.step(F, o); clock += F; left -= F; const a = g.script.atrium;
    if (cs.state === 'docked' && at['doors open'] === undefined) note('doors open');
    if (a.due && at['in the hall'] === undefined) note('in the hall');
    if (a.phase === 'incoming' && at.alarm === undefined) { note('alarm'); at.where = me.pos.toArray().map(r1); }
    if (a.phase === 'reaction' && at.hit === undefined) note('hit'); };
  cs.set('ready'); g.handGear.rearm(CRANE_DRIVE);
  p.pose(consolePoint(0.98, 0, -1.4), consolePoint(0.98, 1.16, -0.725));
  g.dialogue.clear(); // the room's own lines are long over by now
  for (let i = 0; i < 180 && cs.state === 'ready'; i++) step({ keys: ['KeyE'] });
  clock = 0; log.length = 0; for (const k of Object.keys(at)) delete at[k];
  if (how.skip) for (let i = 0; i < 90; i++) step(i > 20 ? { keys: ['Space'] } : {});
  if (name === 'sprint') { for (let i = 0; i < 150; i++) step({}); await shot('cheer as the cab comes in'); }
  while (cs.state !== 'docked' || g.guide.frame.owns) step({});
  const card = g.pickups.find((k) => k.kind === 'card_amber');
  const toward = ([x, , z]) => { me.yaw = Math.atan2(me.pos.x - x, me.pos.z - z); me.pitch = 0; };
  for (let i = 0; i < 300 && !card.taken; i++) { toward(card.pos.toArray()); step({ keys: ['KeyW'] }); }
  if (!card.taken) throw new Error(`${name}: could not take the card from ${me.pos.toArray().map(r1)}`);
  note('card');
  for (let i = 0; i < (how.linger ?? 0) * 60; i++) step({});
  for (const to of [[43.9, 5, -82.4], ...route]) {
    for (let i = 0; i < 420 && at.alarm === undefined && Math.hypot(me.pos.x - to[0], me.pos.z - to[2]) > 0.9; i++) {
      toward(to); const rail = to === over[1] && me.grounded && me.pos.y > 4;
      const dash = how.dash && me.pos.y < 4 && i % 20 === 5;
      step({ keys: ['KeyW', ...(rail && i % 10 < 5 ? ['Space'] : []), ...(dash ? ['ShiftLeft'] : [])] });
    }
  }
  for (let i = 0; i < 120 && at.alarm === undefined; i++) step({});
  if (at.alarm === undefined) throw new Error(`${name}: no alarm; at ${me.pos.toArray().map(r1)} ${log.join(' | ')}`);
  for (let i = 0; i < 90; i++) step({}); await shot(`${name}: alarm`);
  while (at.hit === undefined && clock < 60) step({});
  for (let i = 0; i < 1800 && g.guide.frame.id !== 'atrium-sleeper-board'; i++) step({});
  for (let i = 0; i < 150; i++) step({}); await shot(`${name}: board`);
  if (me.pos.y > 3) faults.push(`${name}: flung up to ${me.pos.toArray().map(r1)} during the reveal`);
  const say = [CHEER, DOG, DAIS, SEEN, 'alarm', BRACE, 'hit'], order = say.map((k) => at[k]);
  if (order.some((t, i) => t === undefined || t < (order[i - 1] ?? 0))) faults.push(`${name}: out of order ${say.map((k, i) => `${k} ${order[i] === undefined ? 'never' : r1(order[i])}`).join(', ')}`);
  for (const t of [CHEER, DOG, SEEN, BRACE]) if (at[`CUT ${t}`] !== undefined) faults.push(`${name}: "${t}" was cut short`);
  if (at.alarm < at[`end ${SEEN}`]) faults.push(`${name}: the alarm came over her warning`);
  if (at.alarm - at['in the hall'] > 2) faults.push(`${name}: the alarm waited ${r1(at.alarm - at['in the hall'])} s`);
  report[name] = { log: log.filter((l) => !/^\S+ end /.test(l) || l.includes(DOG) || l.includes(SEEN)), waited: r1(at.alarm - at['in the hall']), alarmAt: at.where };
}
if (faults.length) throw new Error(faults.join('\n') + '\n' + JSON.stringify(report, null, 1));
return report;

// SPARK in the stranded car, line by line: a labelled strip from your eyes. Fails if he is ever outside before the lid is over,
// out of sight while he speaks, or touches the roof on his way out.
// npm run playtest -- hydroponics --intro --hud --sheet --run scripts/playtests/lift-spark.js
// ('SKIP' first, `-e 'globalThis.SKIP=true'`: the scene skipped at his first line; `globalThis.RESTART=true`: Restart Checkpoint there.)
const { ROOF_Y, HATCH_X, HATCH_Z } = await import('/src/levels/shared/liftcar.ts');
const { STRANDED_Y } = await import('/src/levels/hydroponics/layout.ts');
await c.load('hydroponics');
const game = c.game, said = [], sink = game.dialogue.sink, { start } = sink;
sink.start = (line) => { said.push(line.text); return start.call(sink, line); };
const car = game.scene.getObjectByName('Car trim').parent, problems = new Set();
const local = () => car.worldToLocal(game.spark.position.clone());
/** he is a third of a metre across with his pods */
const R = 0.17;
function look() {
  const s = local(), roof = s.y > ROOF_Y - 0.18 - R && s.y < ROOF_Y + R;
  if (roof && !(Math.abs(s.x - HATCH_X) < 0.7 - R && s.z > HATCH_Z + R && s.z < HATCH_Z + 1.36 - R)) problems.add(`through the roof at ${s.toArray().map((n) => n.toFixed(2))}`);
  if (s.y < ROOF_Y && (Math.abs(s.x) > 2.3 || Math.abs(s.z) > 2.3)) problems.add(`through a wall at ${s.toArray().map((n) => n.toFixed(2))}`);
  if (s.y > ROOF_Y - 0.2 && !game.level.ladders.some((l) => Math.abs(l.base.y - STRANDED_Y) < 0.1) && car.children.every((o) => Math.abs(o.rotation.z) < 0.5)) problems.add('out before the lid was over');
}
const step = (seconds, input) => { for (let left = seconds; left > 1e-6; left -= 1 / 60) { p.step(1 / 60, input); look(); } };
const until = (n) => { for (let i = 0; i < 9000 && said.length < n; i++) step(1 / 60); };
const seen = () => { const q = game.spark.position.clone().project(game.camera); return q.z < 1 && Math.abs(q.x) < 0.95 && Math.abs(q.y) < 0.8; };
step(1 / 60);
if (!seen()) problems.add('not in view on the first frame');
step(0.6); await shot('0.6 s'); step(0.8); await shot('the brake'); step(1.4); await shot('dark'); step(2.6); await shot('battery lamp');
if (globalThis.SKIP) { until(1); step(1.3, { keys: ['Space'] }); await shot('skipped'); }
else if (globalThis.RESTART) { until(2); step(1); game.restartCheckpoint(); step(1 / 60); await shot('restarted'); }
else for (const [n, wait, name] of [[2, 2.6, 'you say his name'], [3, 0.8, 'Seen by who?'], [4, 3.6, 'It looks for heat'], [7, 3, 'I lit a fireball'], [9, 2, 'seven hundred and twelve'], [11, 0.6, 'Then we stay cold'], [11, 1.6, 'Check your HUD'], [11, 1.6, 'on the meter']]) {
  until(n); step(wait);
  if (n !== 4 && !seen()) problems.add(`out of view at ${name}`);
  await shot(name);
}
if (!globalThis.RESTART) until(globalThis.SKIP ? 2 : 12);
for (const at of [0.3, 0.7, 1.0, 1.3, 1.6, 2.2, 3.5]) { step(at - (globalThis.AT ?? 0)); globalThis.AT = at; await shot(`released ${at}`); }
return { problems: [...problems], spark: local().toArray() };

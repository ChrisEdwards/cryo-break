// foundry-refit --sheet --run scripts/playtests/freight-join.js
const clips = Object.values((await (await fetch('/voice/manifest.json')).json()).lines);
const ctx = new OfflineAudioContext(1, 1, 44100), durations = new Map();
for (const line of (await import('/src/levels/foundry-refit/lines.ts')).lines.lift) {
  const clip = clips.find(l => l.text === line.text);
  durations.set(line.text, (await ctx.decodeAudioData(await (await fetch('/voice/' + clip.file)).arrayBuffer())).duration);
}
let until = 0;
g.dialogue.sink.start = line => {
  until = g.time.now + (durations.get(line.text) ?? 0);
  return true;
};
g.dialogue.sink.voiceBusy = () => g.time.now < until;
p.clearRobots();
g.player.teleport(new V(-30.2, 0.1, -72.2), 0);
p.step(0.35);
g.flags.add('titan_dead');
if (!p.work('freight_go')) throw Error('button');
let next = 6;
for (let i = 0; i < 220 && !g.finished; i++) {
  p.step(0.1);
  if (g.player.pos.y >= next) {
    if (next !== 9) await shot('rise-' + next);
    next += 1.5;
  }
  if (next > 6 && !g.guide.active) break;
}
const end = g.player.pos.y;
const look = (eye, dir) => p.camera(eye, eye.map((v,i) => v + dir[i]));
look([-31.5,end+1.6,-70.5], [3,-1,-7]);
await shot('back-foundry');
p.camera();
p.step(0.05);
await shot('fade');
if (globalThis.onlyFoundry) return end;
if (!await c.load('habitation')) throw Error('load');
const game = c.game;
await new Promise(resolve => setTimeout(resolve, 1700)); // loading card uses real time
p.step(0.7);
const pitch = game.player.pitch;
game.player.pitch = 0.85;
p.step();
await shot('same-pitch');
look([0.75,1.6,39.5], [-7,-1,-3]);
await shot('back-habitation');
p.camera();

game.player.pitch = pitch;
for (const [dt, name] of [[0.1,'opening'],[2.4,'approach'],[1.5,'docks'],[1.5,'passing'],[5,'receiving'],[2.8,'arrived']]) {
  p.step(dt);
  await shot(name);
}
if (!game.flags.has('arrived')) throw Error('arrival');
return end;

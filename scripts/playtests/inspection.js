// foundry-refit --hud --run scripts/playtests/inspection.js
// Exercise each cue through the dialogue director, without moving the scene camera.
p.clearRobots();
g.player.god = true;
g.dialogue.sink.start = (line) => {
  g.hud.subtitle(line);
  return false;
};
for (const f of ['loader_seen', 'clear_hooks0', 'clear_hooks1', 'clear_cache']) g.emit(f);
g.cards.add('amber');
g.player.teleport(new V(-70.8, -2.95, -111), -2.35);
const frames = [];
let last;
for (let t = 0; t < 140 && !g.flags.has('bay_clear'); t += 0.25) {
  p.step(0.25);
  const line = g.dialogue.current;
  if (line?.opts.group !== 'guide:satellite' || line === last || g.guide.active?.id !== 'satellite') continue;
  last = line;
  p.step(0.78);
  p.render();
  await new Promise((resolve) => setTimeout(resolve, 230));
  frames.push([line.text, ...g.camera.position.toArray().map((n) => +n.toFixed(2))]);
  await shot('guide-' + String(frames.length).padStart(2, '0'));
}
if (!g.flags.has('bay_clear') || frames.length !== 12) throw Error(JSON.stringify([frames, g.zone?.id, g.guide.active?.id]));
return frames;

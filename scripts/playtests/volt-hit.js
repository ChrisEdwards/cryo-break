// The Volt Lance landing on a crawler, the Titan and a wall, a few frames of each.
//   npm run -s playtest -- foundry-refit --run scripts/playtests/volt-hit.js --out /tmp/volt --sheet
const pl = g.player, w = g.weapons;
pl.god = true;
g.dialogue.sink.start = () => false;
g.script.unlockTraversal();
const aim = (at) => { const d = at.clone().sub(pl.eye()); pl.yaw = Math.atan2(-d.x, -d.z); pl.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); };
const out = {};
async function shoot(name, at, target) {
  for (let i = 0; i < 8; i++) { aim(at()); p.step(0.1); }
  w.select('lance'); p.step(0.9); w.lanceAmmo = 6; aim(at());
  const hp = target?.hp;
  p.step(1 / 60, { fire: true });
  for (const [k, t] of [[0, 1 / 60], [1, 0.07], [2, 0.16], [3, 0.5]]) { p.step(t); await shot(`${name}-${k}`); }
  out[name] = target ? Math.round(hp - target.hp) : 'wall';
}
for (const e of [...g.enemies]) g.removeEnemy(e);
pl.teleport(new V(-69, 0.1, -12), 0);
await shoot('wall', () => new V(-86, 3, -22));
const bot = g.spawnEnemy('bulwark', new V(-60, 0, -9), false, undefined, false); bot.hold = true; bot.stowed = true; bot.yaw = Math.PI / 2;
await shoot('robot', () => bot.chest, bot);
return out;

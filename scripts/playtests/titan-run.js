// foundry-refit -e 'globalThis.trial=1;globalThis.cold=true' --run scripts/playtests/titan-run.js   (cold: freeze and shatter; false: hot guns only; clumsy=true: a poor player; human=true: 600 ms behind, wrench up close, aim wide every third throw)
// Follow a circuit with movement keys. Track a delayed chest position with bounded
// turn speed and correlated aim error. Stop to shoot, occasionally miss a dodge.
const pl = g.player,
  w = g.weapons;
pl.god = false;
w.owned.add('quench');
w.coolant = 10;
g.script.shortcut();
pl.teleport(new V(-75.425, -2.37, -63.721), -2.89);
p.step(1, { keys: ['KeyW'] });
const { fightTitan } = await import('/scripts/playtests/titan-player.js');
return fightTitan({ g, p, V, shot });

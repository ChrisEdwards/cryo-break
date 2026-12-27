// foundry-refit --sheet --run scripts/playtests/foundry-beam.js
// Isolate the three deck shots. Force the anchor at the same mark facing in and out,
// leaving the paint, hit test, damage and camera to the game.
const pl = g.player, results = [];
pl.god = false;
const bots = g.enemies.filter(e => e.type === 'strider');
for (const e of g.enemies) if (e.type !== 'strider') e.think = () => {};
for (const e of bots) {
  const booth = e.pos.z > 0, east = e.pos.x > -52;
  const name = booth ? 'trench' : east ? 'east' : 'west';
  const at = booth ? [-45,-3,18] : east ? [-31,0,-32] : [-73,0,-39];
  for (const view of ['away','turn','stay']) {
    const away = view === 'away';
    pl.health = 100;
    pl.teleport(new V(...at), 0);
    const d = e.chest.sub(pl.eye());
    pl.yaw = Math.atan2(-d.x,-d.z) + (away ? 2.1 : 0.22);
    pl.pitch = Math.atan2(d.y,Math.hypot(d.x,d.z));
    e.stowed = e.hold = false;
    e.alert();
    e.phase = 'anchor';
    e.pt = 0.44;
    e.aim.copy(pl.eye());
    const before = g.stats.damageTaken;
    for (const [dt, stage] of [[0.32,'paint'],[0.64,'lock'],[0.34,'fire']]) {
      if (view === 'turn' && stage === 'lock') {
        p.step(0.22);
        pl.yaw += 2;
        p.step(dt - 0.22);
      } else p.step(dt);
      if (!away || stage === 'fire') await shot(name + '-' + view + '-' + stage);
    }
    const paid = g.stats.damageTaken - before;
    results.push([name,view,paid]);
    if (paid !== (away ? 0 : 22)) throw Error(JSON.stringify(results));
    e.standDown();
    e.stowed = true;
  }
}
return results;

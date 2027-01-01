// Approach with actual movement input. Leave the upper deck facing out to drop.
p.unlock();
const { Q_WORLD } = await import('/src/game/physics.ts');
p.clearRobots();
const player = g.player,
  results = [];
player.god = true;
for (const { base, top, out, side } of g.level.ladders.filter((l) => l.base.y < 0)) { // with floor below; the crane's are in crane-route.js
  const yaw = Math.atan2(out.x, out.z);
  for (const offset of [-0.48, 0, 0.48]) {
    player.teleport(
      base
        .clone()
        .addScaledVector(out, 3)
        .addScaledVector(side, offset)
        .setY(base.y + 0.03),
      yaw,
    );
    p.step(0.12);
    let time = 0;
    while ((player.pos.y < top.y || player.climb.active) && time < 3) {
      p.step(1 / 60, { keys: ['KeyW'] });
      time += 1 / 60;
    }
    if (player.climb.active || Math.abs(player.pos.y - top.y) > 0.1) throw Error('climb ' + [offset, player.pos.toArray()]);
    player.yaw += Math.PI;
    p.step(0.32, { keys: ['KeyW'] });
    p.step(0.86);
    if (Math.abs(player.pos.y - base.y) > 0.1) throw Error('drop ' + [offset, player.pos.toArray()]);
  }
  // Pursuit on each landing, on the same deck as the player: a crawler from every side with floor and room for it
  // (in the gallery the trench's wall and the loaded cart on the siding take some). One weave in several goes down the ladder's opening: half must come.
  for (const ledge of [base, top]) {
    const at = ledge.clone().addScaledVector(out, ledge === base ? 1.5 : -1.5);
    const near = [];
    for (const s of [5, -5, 3, -3]) {
      const from = at.clone().addScaledVector(side, s);
      if (!g.physics.ray(from.clone().setY(from.y + 0.5), new V(0, -1, 0), 1, Q_WORLD) || g.physics.embedded(from.clone().setY(from.y + 0.05), 0, 0.34, Q_WORLD)) continue;
      player.teleport(at.clone().setY(at.y + 0.03), yaw);
      p.step(0.05);
      const bot = g.spawnEnemy('crawler', from, true, undefined, false);
      let nearest = Infinity;
      for (let i = 0; i < 80 && nearest > 1.6; i++) {
        p.step(0.05);
        nearest = Math.min(nearest, bot.pos.distanceTo(player.pos));
      }
      near.push(+nearest.toFixed(2));
      g.removeEnemy(bot);
    }
    if (!near.length) throw Error('no room beside ' + ledge.toArray());
    const came = near.filter((n) => n <= 1.6).length;
    if (came * 2 < near.length) throw Error('unreachable landing ' + ledge.toArray() + ', nearest from each side ' + near);
    results.push([ledge.toArray().map((v) => +v.toFixed(1)).join(), came + ' of ' + near.length]);
  }
}
return results;

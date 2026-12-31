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
  // One staged pursuit on each landing, on the same deck as the player.
  for (const ledge of [base, top]) {
    const at = ledge.clone().addScaledVector(out, ledge === base ? 1.5 : -1.5);
    player.teleport(at.clone().setY(at.y + 0.03), yaw);
    // Beside you, on floor: in the gallery's trench 5 m to one side is past the wall, and the robot fell out of the level.
    const from = [5, -5, 3, -3].map((s) => at.clone().addScaledVector(side, s)).find((v) => {
      return g.physics.ray(v.clone().setY(v.y + 0.5), new V(0, -1, 0), 1, Q_WORLD);
    });
    if (!from) throw Error('no floor beside ' + ledge.toArray());
    const bot = g.spawnEnemy('crawler', from, true, undefined, false);

    let nearest = Infinity;
    for (let i = 0; i < 80; i++) {
      p.step(0.05);
      nearest = Math.min(nearest, bot.pos.distanceTo(player.pos));
    }
    if (nearest > 1.6) throw Error('unreachable landing ' + [ledge.toArray(), nearest]);
    results.push([ledge.toArray(), nearest, bot.mode]);
    g.removeEnemy(bot);
  }
}
return results;

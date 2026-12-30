// The route walks check the approaches. Climb and step back down with movement input.
p.unlock();
p.clearRobots();
const player = g.player, results = [];
player.god = true;
const ladders = g.level.ladders.filter(l => l.top.y === 2 && l.base.y < -2.9 && l.base.z > 14);
if (ladders.length !== 2) throw Error('Expected both gallery ladders');
for (const { base, top, out, side } of ladders) {
  for (const offset of [-0.48, 0, 0.48]) {
    for (const down of [false, true]) {
      const start = (down ? top : base).clone().addScaledVector(out, down ? -2.3 : 3).addScaledVector(side, offset);
      start.y += 0.07;
      player.teleport(start, Math.atan2(out.x, out.z) + (down ? Math.PI : 0));
      player.pitch = down ? -1 : 0;
      p.step(0.12);
      let caught = false;
      for (let frame = 0; frame < 165; frame++) {
        p.step(1 / 60, { keys: ['KeyW'] });
        if (player.climb.active) caught = true;
        else if (caught) break;
      }
      if (!caught || player.climb.active || Math.abs(player.pos.y - (down ? base : top).y) > 0.12)
        throw Error(JSON.stringify({ start, down, offset, caught, at: player.pos }));
      results.push([base.x, offset, down ? 'down' : 'up', player.pos.y]);
    }
  }
}
return results;

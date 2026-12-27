// foundry-refit --size 1280x720 --sheet --run scripts/playtests/casting.js
// Park the chassis against the obstacles and let the real AI pick and land each attack.
const pl = g.player,
  fight = g.script;
pl.teleport(new V(-75.425, -2.37, -63.721), -2.89);
p.step(1, { keys: ['KeyW'] });
const t = fight.titan;
const look = () => {
  const d = t.chest.sub(pl.eye());
  pl.yaw = Math.atan2(-d.x, -d.z);
  pl.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
};
for (const beat of ['bay', 'stride', 'amber']) {
  look();
  p.step(0.76);
  await shot(beat);
}
const log = [];
for (const [name, at, body, arms] of [
  ['deck', [-18, 6.05, -35], [-27, 0, -34]],
  ['walk', [-52, 2.05, 1], [-52, 0, -4.5]],
  ['pit', [-52, -2.95, -18], [-52, 0, -13]],
  ['ring', [-58, 0.05, -51], [-48, 0, -51]],
  ['stomp', [-68, 0.05, -47], [-55, 0, -51]],
  ['ram', [-18, 6.05, -35], [-34.5, 0, -33], true],
  ['charge', [-66, 0.05, -14], [-74, 0, -24], true],
]) {
  pl.teleport(new V(...at), 0);
  t.warp(new V(...body).setY(0.06));
  t.mode = 'walk';
  t.cooldown = 0.3;
  t.lastAttack = 'idle';
  if (arms)
    for (const a of t.rig.arms)
      t.damage({ amount: 100, kind: 'lance', point: a.line.localToWorld(a.line.userData.anchor.clone()), dir: new V(0, 0, 1) });
  const d = pl.pos.clone().sub(t.pos);
  t.yaw = Math.atan2(-d.x, -d.z);
  t.root.rotation.y = t.yaw;
  t.motor.settle();
  pl.god = false;
  pl.health = 100;
  pl.shield = 0;
  let last = '';
  const hits = [];
  for (let j = 0; j < 62; j++) {
    look();
    p.step(0.05);
    if (last !== t.mode) {
      last = t.mode;
      hits.push([j, last]);
    }
    if ([11, 20, 27, 29, 32, 35, 38, 44].includes(j)) {
      await shot(name + '-' + j);
    }
    if (pl.health < 100) {
      hits.push([j, 100 - pl.health]);
      pl.health = 100;
    }
  }
  if (!hits.some(([, event]) => typeof event === 'number')) throw Error(name + ' missed stationary player');
  log.push({ name, hits, pl: pl.pos.toArray().map(Math.round), t: t.pos.toArray().map(Math.round) });
}
return log;

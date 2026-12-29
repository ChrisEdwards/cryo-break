// Live regression for the return, damage, checkpoint, movement and floor contacts.
const pl = g.player,
  f = g.script;
function check(ok, msg) {
  if (!ok) throw Error(msg);
}
const blocked = () => !g.physics.los(new V(-40, 2, -54), new V(-32, 2, -68));
const approach = new V(-75.425, -2.37, -63.721);
// The continuous walk, card gates and combat are covered by foundry-run.js.
f.shortcut();
const walkIn = 'tunnel checkpoint';
p.step(1.2, { keys: ['KeyW'] });
g.restartCheckpoint();

check(blocked(), 'lift starts open');
function enter() {
  p.step(1.2, { keys: ['KeyW'] });
  const t = f.titan;
  check(
    f.inside &&
      t?.mode === 'enter' &&
      t.hp === t.maxHp &&
      !t.plateGone &&
      t.lines.join() === '90,90,110,110' &&
      g.enemies.length === 1,
    'bad entrance ' + pl.pos.toArray(),
  );
  check(blocked() && g.weapons.cells === 120 && g.weapons.lanceAmmo === 6, 'bad gate or kit');
  return t;
}
const hit = (t, amount, point = t.chest) => t.damage({ amount, point, dir: new V(0, 0, 1), kind: 'lance' });
for (const death of [false, true])
  for (const stage of [0, 1, 2]) {
    const t = enter();
    if (stage > 0) {
      p.step(2);
      hit(t, t.maxHp * 0.78);
      check(t.hp < t.maxHp / 2 && t.plateGone && t.phase === 3, 'damage floor');
    }
    if (stage === 2) {
      for (const a of t.rig.arms) hit(t, 110, a.line.localToWorld(a.line.userData.anchor.clone()));
      check(t.armBroken.every(Boolean), 'arms');
      p.step(1.5);
      check(!t.mode.startsWith('sweep'), 'swung a broken arm');
    }
    if (death) {
      g.playerDied();
      p.step(2.4);
    } else g.restartCheckpoint();
    check(
      !pl.dead && t.dead && !f.titan && g.checkpoint.pos.distanceTo(approach) < 0.2 && !g.flags.has('titan_dead'),
      'reset ' + stage + ' ' + death + ' ' + pl.pos.toArray(),
    );
  }
const t = enter();
p.step(2);
pl.god = true;
const parked = [];
for (const [name, x, z] of [
  ['wheel', -52, -41.2],
  ['pit', -52, -14.2],
  ['west', -79, -42],
  ['south', -78, -19],
  ['east', -23, -35],
  ['walk', -52, -3.2],
  ['north', -33, -49],
]) {
  pl.teleport(new V(-70, 0.1, -45), 0);
  t.warp(new V(x, 0.06, z));
  t.motor.settle();
  t.mode = 'walk';
  t.cooldown = 10;
  const start = t.pos.clone();
  p.step(1.6);
  const moved = t.pos.distanceTo(start);
  parked.push([name, +moved.toFixed(2), +t.pos.y.toFixed(2)]);
  check(moved > 3 && Math.abs(t.pos.y) < 0.2, name + ' stuck ' + JSON.stringify(parked));
}
pl.god = false;
t.mode = 'idle';
t.warp(new V(-52, 0.05, -13));
t.motor.settle();
for (const [name, at, jump] of [
  ['trench', [-52, -2.95, -18]],
  ['trench jump', [-52, -2.95, -18], true],
  ['walk', [-52, 2.05, 1]],
  ['jump', [-46, 0.05, -13], true],
  ['floor', [-46, 0.05, -13]],
]) {
  const heal = g.pickups.filter((q) => q.kind === 'health');
  g.pickups = g.pickups.filter((q) => !heal.includes(q)); // one stands in the trench, and would mend the hit before it is read
  pl.teleport(new V(...at), 0);
  p.step(0.2);
  pl.health = 100;
  t.slam(t.pos.clone());
  p.step(0.65, { keys: jump ? ['Space'] : [] });
  check(pl.health < 100 === (name === 'floor' || name === 'trench'), name + ' ring ' + pl.health);
  p.step(0.8);
}
// With both grabs gone, what is left has to reach every height, and be beaten by moving in time.
const shocks = [];
const flat = () => Math.hypot(t.pos.x - pl.pos.x, t.pos.z - pl.pos.z);
for (const [name, at, body, attack, reach] of [
  ['trench', [-52, -2.95, -18], [-52, 0, -13], 'stompWind', 8],
  ['walk', [-52, 2.05, 1], [-52, 0, -12.5], 'chargeWind', 8],
  ['deck', [-18, 6.05, -35], [-34.5, 0, -33], 'chargeWind', 9],
  ['floor', [-66, 0.05, -14], [-74, 0, -24], 'chargeWind', 3],
])
  for (const dodge of [false, true]) {
    t.warp(new V(...body).setY(0.06));
    t.mode = 'idle';
    t.motor.settle();
    pl.teleport(new V(...at), 0);
    pl.health = 100;
    p.step(0.3);
    const d = pl.pos.clone().sub(t.pos);
    t.yaw = Math.atan2(-d.x, -d.z);
    t.armBroken = [true, true];
    t.lastAttack = 'idle';
    t.mode = 'walk';
    t.cooldown = 0;
    const before = g.stats.damageTaken;
    let from = 0;
    p.step(0.05);
    check(t.mode === attack, name + ' chose ' + t.mode);
    for (let i = 0; i < 120 && t.mode !== 'walk' && t.mode !== 'staggered'; i++) {
      const jump = attack === 'stompWind' ? t.mode === 'stomp' : t.mode === 'charge' && t.runTime - t.mt < 0.25;
      const keys = !dodge ? [] : name === 'floor' ? (t.mode === 'charge' || t.mt > 0.8 ? ['KeyD'] : []) : jump ? ['Space'] : [];
      if (name === 'floor') pl.yaw = Math.atan2(-(t.pos.x - pl.pos.x), -(t.pos.z - pl.pos.z));
      p.step(0.05, { keys });
      if (!from && g.stats.damageTaken > before) from = +flat().toFixed(1);
    }
    const damage = g.stats.damageTaken - before;
    shocks.push([name, dodge ? 'dodged' : 'stood', damage, from]);
    check(dodge ? damage === 0 : damage > 0 && from <= reach, JSON.stringify(shocks));
    p.step(0.8);
  }
// The crane cab is out of its reach, so the stairs are shut for the fight.
pl.teleport(new V(-37.25,2.04,-1.812),Math.atan2(-1.08,-5.362));
p.step(0.75,{keys:['KeyW']});
check(pl.pos.z<0.3,'walked through the shutter during the fight');
const pad = g.level.lifts.length;
check(pad === 3 && f.steps.shut && g.flags.has('freight_jammed'), 'crane access during Titan');
hit(t, 1e6);
p.step(4); // The four locking bars and the full 3.6 s gate stroke.
check(g.flags.has('titan_dead') && !blocked() && g.level.lifts.length === 3, 'lift after kill');
for (const death of [true, false]) {
  if (death) {
    g.playerDied();
    p.step(3);
  } else g.restartCheckpoint();
  p.step(0.2);
  check(!pl.dead && !f.titan && !g.enemies.length && !blocked(), 'revived boss');
}
return { shocks, parked, restarts: 9, walkIn, stomp: 'the floor you stand on', gate: 'open' };

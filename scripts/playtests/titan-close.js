// foundry-refit --run scripts/playtests/titan-close.js
// Up close to the Titan: run between its legs and into its feet, freeze it with the wrench from every side, with the
// quench gun from every distance, and check successive hits without resetting its cold response.
const pl = g.player, f = g.script, w = g.weapons, out = {};
const check = (ok, msg) => { if (!ok) throw Error(msg + ' ' + JSON.stringify(out)); };
w.owned.add('quench');
g.script.shortcut();
pl.teleport(new V(-75.425, -2.37, -63.721), -2.89);
p.step(1.2, { keys: ['KeyW'] });
const t = f.titan, X = -46, Z = -9;
pl.god = true;
function put() {
  t.warp(new V(X, 0.06, Z));
  t.yaw = t.root.rotation.y = 0;
  Object.assign(t, { mode: 'idle', mt: 0, cooldown: 99, frozen: 0, frost: 0, frostHold: 0 });
  w.quench.clear();
  t.motor.settle();
  p.step(0.3);
}
const face = (at, pitch) => { pl.yaw = Math.atan2(-(t.pos.x - at.x), -(t.pos.z - at.z)); pl.pitch = pitch; };
// straight at it on every line across its stance: never slowed, never thrown
let slowest = 0, aside = 0;
for (let k = 0; k < 46; k++) {
  const dir = k % 2 ? 1 : -1, dx = -2.2 + (k % 23) * 0.2;
  put();
  pl.teleport(new V(X + dx, 0.05, Z - 5.5 * dir), dir > 0 ? Math.PI : 0);
  let s = 0;
  while ((pl.pos.z - Z) * dir < 5 && s < 3) { p.step(1 / 60, { keys: ['KeyW'] }); s += 1 / 60; }
  slowest = Math.max(slowest, s); aside = Math.max(aside, Math.abs(pl.pos.x - X - dx));
}
out.through = [+slowest.toFixed(2), +aside.toFixed(2)];
check(slowest < 1.2 && aside < 1.2, 'its legs stop you');
out.wrench = {};
for (const gap of [1.5, 2.5, 3.5, 4.5]) {
  let froze = 0;
  for (let k = 0; k < 8; k++) {
    put();
    const a = k * Math.PI / 4, at = new V(X + Math.cos(a) * gap, 0.05, Z + Math.sin(a) * gap);
    pl.teleport(at, 0); face(at, 0.15); p.step(0.05);
    t.mode = ['walk', 'stompWind', 'staggered', 'sweepWind'][k % 4];
    w.select('wrench'); w.meleeHit(true); w.meleeHit(true);
    if (t.frozen <= 0) w.meleeHit(true); // each blow is worth a canister, and the third freezes it
    if (t.frozen > 0) froze++;
  }
  out.wrench[gap] = froze;
  check(gap > 4 || froze === 8, 'the wrench misses at ' + gap);
}
// the next hard hit breaks a piece off, takes heat out, and spends that swing
put();
pl.teleport(new V(X, 0.05, Z - 2.2), Math.PI); p.step(0.05);
g.stationHeat.add(0.8, 'pulse'); p.step(0.02);
for (let i = 0; i < 3; i++) { check(t.frozen <= 0, 'froze too soon'); w.meleeHit(true); }
const hp = t.hp, heat = g.stationHeat.level;
w.meleeHit(true);
out.shatter = [Math.round(hp - t.hp), +(g.stationHeat.level - heat).toFixed(2)];
check(t.frozen === 0 && hp - t.hp > t.maxHp * 0.045 && g.stationHeat.level < heat, 'shatter');
w.meleeHit(true);
check(t.frost > 0, 'next swing refused');
out.gun = {};
for (const gap of [4, 6, 9, 12]) { // 12 is down in the trench
  put();
  w.select('quench'); w.coolant = 10; w.resetReload();
  pl.teleport(new V(X + 1, 0.05, Z - gap), Math.PI); p.step(0.8);
  const before = g.stationHeat.level;
  let s = 0; // two reloads, or three from the trench, and the last canister's flight
  while (t.frozen <= 0 && s < 6) {
    const d = t.chest.sub(pl.eye());
    pl.yaw = Math.atan2(-d.x, -d.z); pl.pitch = Math.atan2(d.y + (gap > 10 ? 1.5 : -1), Math.hypot(d.x, d.z)); // over the trench's lip
    p.step(0.05, { fire: true }); s += 0.05;
  }
  out.gun[gap] = [+s.toFixed(2), 10 - w.coolant];
  check(t.frozen > 0 && w.coolant >= 6 && g.stationHeat.level <= before, 'quench gun at ' + gap);
}
// Across the north straight, leading the arc. Each volley must chill twice, freeze, then extend.
out.contacts = [];
for (const gap of [4, 7, 10, 13, 16, 19, 22, 25]) {
  put();
  t.warp(new V(-65, 0.06, -48));
  pl.teleport(new V(-65 + gap, 0.06, -48), Math.PI / 2);
  p.step(0.15);
  t.mode = gap % 2 ? 'walk' : 'stompWind';
  const volley = [];
  for (let i = 0; i < 4; i++) {
    const from = pl.eye(), aim = t.chest.sub(from);
    aim.y += 7 * (gap / 28) ** 2;
    w.quench.fire(from, aim.normalize().multiplyScalar(28));
    const before = t.frozen;
    for (let j = 0; j < 90 && w.quench.flying.some(c => c.live); j++) p.step(1/60);
    volley.push([t.frost, t.frozen]);
    check(i < 2 ? t.frost > 34 * (i + 1) : t.frozen > before, 'refused at ' + gap + JSON.stringify(volley));
  }
  out.contacts.push([gap, volley.length]);
}
// the charge ring says what the blow will do: chill, chill, freeze, shatter
put(); t.alerted = true; w.select('wrench'); pl.teleport(new V(X, 0.05, Z - 4), Math.PI); out.says = [];
for (const [frost, frozen] of [[0, 0], [35, 0], [70, 0], [0, 4]]) { t.frost = frost; t.frostHold = 9; t.frozen = frozen; p.step(0.1, { buttons: ['r2'] }); out.says.push(document.querySelector('#chargering .lbl').textContent.split(' ').at(-1)); }
check(String(out.says) === 'CHILL,CHILL,FREEZE,SHATTER', 'the ring');
return out;

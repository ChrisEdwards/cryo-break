// foundry-refit -e "globalThis.plan='circle'" --run scripts/playtests/titan-lazy.js   (circle, still, deck, trench, far)
// Can the Titan be beaten without playing? Someone who runs laps, or stands in one place, and never dodges.
const id = globalThis.trial ?? 1,
  pl = g.player,
  w = g.weapons;
let seed = id * 271;
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
pl.god = false;
g.script.shortcut();
pl.teleport(new V(-75.425, -2.37, -63.721), -2.89);
p.step(1, { keys: ['KeyW'] });
const boss = g.script.titan;
if (!boss || g.difficulty !== 'veteran') throw Error('Expected Veteran and a live Titan');
const PLANS={still:[[-73,-50]],deck:[[-19,-37]],trench:[[-52,-18]],circle:Array.from({length:12},(_,i)=>{const a=2.2+i*Math.PI/6;return [-52+21*Math.cos(a),-30+21*Math.sin(a)]}),far:[[-75,-41]]};
const HIGH={deck:6.1,trench:-2.9};
const name=globalThis.plan ?? 'circle', route=PLANS[name];
const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const round = (x) => Math.round(x * 10) / 10;
if(name!=='circle'&&name!=='still') pl.teleport(new V(route[0][0],HIGH[name]??0.1,route[0][1]),0);
let target = 0,
  elapsed = 0,
  hold = 0,
  attempt = 0,
  old = '',
  attack = '',
  delay = 0,
  ex = 0,
  ey = 0,
  dodge = false,
  half,
  lap = 0;
const height = { pit: 0, ring: 0, walk: 0, deck: 0, air: 0 },
  attacks = {}, reach = {},
  history = [],
  trace = [];
const orig = pl.damage.bind(pl);
pl.damage = (a, from) => {
  orig(a, from);
  if (attack) attacks[attack][1]++;
  reach[attack] = Math.max(reach[attack] ?? 0, round(Math.hypot(boss.pos.x - pl.pos.x, boss.pos.z - pl.pos.z)));
};
const dt = 0.1;
for (let frame = 0; frame < 1900 && !boss.dead && !pl.dead; frame++) {
  elapsed += dt;
  if (boss.plateGone && !half) half = round(elapsed);
  const pos = pl.pos;
  const band = !pl.grounded ? 'air' : pos.y > 4 ? 'deck' : pos.y > 1 ? 'walk' : pos.y < -1 ? 'pit' : 'ring';
  height[band] += dt;
  if (frame % 100 === 0) trace.push([frame / 10, target, ...pos.toArray().map(Math.round), Math.round(boss.hp), pl.health, w.cells]);
  if (old !== boss.mode) {
    old = boss.mode;
    if (old.endsWith('Wind')) {
      attack = old === 'sweepWind' ? (pos.y > 1 ? 'high' : pos.y < -1 ? 'low' : 'grab') : old === 'chargeWind' && boss.above ? 'ram' : old.slice(0, -4);
      (attacks[attack] ??= [0, 0])[0]++;
      delay = elapsed + 0.25 + random() * 0.16;
      dodge = false;
    }
  }
  const [x, z, action] = route[target],
    dx = x - pos.x,
    dz = z - pos.z,
    dist = Math.hypot(dx, dz);
  const keys = [];
  attempt += dt;
  if ((dist < (action === 'pad' ? 1 : 2) || attempt > 4) && !hold) hold = elapsed + (route.length>1?0.05:1);
  if (hold && elapsed >= hold) {
    if (action === 'jump') {
      keys.push('Space');
    }
    target = (target + 1) % route.length;
    if (!target) lap++;
    hold = attempt = 0;
  }
  history.push(boss.chest.add(new V(0, 1.35, 0)));
  const aim = history[Math.max(0, frame - 3)].clone().sub(pl.eye());
  if (frame % 5 === 0) {
    ex = (random() - 0.5) * 0.16;
    ey = (random() - 0.5) * 0.11;
  }
  const turn = (a) => Math.max(-0.36, Math.min(0.36, a * 0.66));
  const miss = angle(Math.atan2(-aim.x, -aim.z) - pl.yaw);
  pl.yaw += turn(miss + ex);
  pl.pitch += turn(Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - pl.pitch + ey);
  const f = (-Math.sin(pl.yaw) * dx - Math.cos(pl.yaw) * dz) / dist,
    r = (Math.cos(pl.yaw) * dx - Math.sin(pl.yaw) * dz) / dist;
  if (!hold && !pl.launched) {
    if (Math.abs(f) > 0.39) keys.push(f > 0 ? 'KeyW' : 'KeyS');
    if (Math.abs(r) > 0.39) keys.push(r > 0 ? 'KeyD' : 'KeyA');
  }
  
  if (dodge && elapsed > delay) {
    if (boss.mode === 'sweepWind' || boss.mode === 'chargeWind') {
      keys.splice(0, keys.length, 'KeyD');
    }
    if (
      ((boss.mode === 'stomp' || boss.mode === 'stompWind') &&
        boss.mt - (boss.mode === 'stompWind' ? 0.9 : 0) > Math.hypot(aim.x, aim.z) / 14 - 0.4) ||
      (boss.mode === 'chargeWind' && boss.mt > 0.85)
    ) {
      keys.push('Space');
      dodge = false;
    }
  }
  const gun = elapsed < 8 && w.lanceAmmo ? 'lance' : aim.length() < 13 && w.cells >= 4 ? 'scatter' : 'pulse';
  if (w.current !== gun) w.select(gun);
  const fire = elapsed > 0.65 && Math.abs(miss) < 0.23 && frame % 20 < 12 && w.heat < 0.9 && g.physics.los(pl.eye(), boss.chest);
  p.step(dt, { keys, fire });
}
for (const k in height) height[k] = round(height[k]);
return { name, dead: pl.dead, bossLeft: Math.round(boss.hp), id, win: boss.dead, time: round(elapsed), half, damage: g.stats.damageTaken, height, attacks, reach, low: Math.min(...trace.map(t=>t[5])) };

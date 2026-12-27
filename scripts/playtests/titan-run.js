// foundry-refit -e 'globalThis.trial=1' --run scripts/playtests/titan-run.js
// Follow a circuit with movement keys. Track a delayed chest position with bounded
// turn speed and correlated aim error. Stop to shoot, occasionally miss a dodge.
const id = globalThis.trial ?? 1,
  pl = g.player,
  w = g.weapons;
let seed = id * 271;
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
pl.god = false;
pl.teleport(new V(-75.425, -2.37, -63.721), -2.89);
p.step(1, { keys: ['KeyW'] });
const boss = g.script.titan;
if (!boss || g.difficulty !== 'veteran') throw Error('Expected Veteran and a live Titan');
const route = [
  [-72, -48, 'pad'],
  [-81, -42, 'jump'],
  [-75, -39],
  [-73, -30],
  [-71, -18],
  [-69, -12],
  [-67, -2],
  [-60, 0],
  [-52, 1, 'jump'],
  [-52, -8],
  [-52, -18, 'jump'],
  [-42, -23],
  [-32, -22],
  [-31, -30],
  [-28, -38, 'pad'],
  [-29, -40, 'jump'],
  [-36, -48],
  [-45, -51],
  [-54, -51],
  [-65, -46],
];
const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const round = (x) => Math.round(x * 10) / 10;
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
  attacks = {},
  reach = {}, // how far off the Titan was when each attack hurt: a hit from across the room reads as a bug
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
      dodge = random() < 0.72;
    }
  }
  const [x, z, action] = route[target],
    dx = x - pos.x,
    dz = z - pos.z,
    dist = Math.hypot(dx, dz);
  const keys = [];
  attempt += dt;
  if ((dist < (action === 'pad' ? 1 : 2) || attempt > 4) && !hold) hold = elapsed + (action === 'pad' ? 0.1 : 1.2 + random() * 1.7);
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
  if (attempt > 1.9 && !hold && frame % 10 === 0) keys.push('Space');
  if (dodge && elapsed > delay) {
    if (boss.mode === 'sweepWind' || boss.mode === 'chargeWind') {
      keys.splice(0, keys.length, 'KeyD');
    }
    if (
      ((boss.mode === 'stomp' || boss.mode === 'stompWind') &&
        boss.mt - (boss.mode === 'stompWind' ? 0.9 : 0) > Math.hypot(aim.x, aim.z) / 14 - 0.4) ||
      (attack === 'ram' && boss.mode === 'charge' && boss.runTime - boss.mt < 0.3)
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
return { id, win: boss.dead, time: round(elapsed), half, damage: g.stats.damageTaken, height, attacks, reach, lap, trace };

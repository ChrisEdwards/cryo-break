// Bulwark Prime for minutes on end with a player who won't stay put: up on the walk, down, off again, freezing it and shooting
// its armour off at the worst moments. FAILED if it ends up inside something, off the floor, stuck on the walk, or stands idle.
//   npm run -s playtest -- wake-cycle --run scripts/playtests/prime-soak.js -e 'globalThis.SEED=2' --out playtest-out/prime-soak
let a = (globalThis.SEED ?? 1) * 7919; const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pl = g.player, F = 1 / 60, bad = [], n = { leap: 0, punch: 0, hop: 0, frozenInAir: 0, strippedInAir: 0 }, cost = [], slow = {}; Math.random = rnd;
p.clearRobots(); c.give(); g.script.hostilitiesHeld = () => false; g.flags.add('awake'); for (const w of g.waves) w.done = true; g.dropCanister = () => {}; pl.god = true;
const WALK = [[18.4, 6, -90], [18.4, 6, -74], [-18.4, 6, -85], [0, 6, -62.5], [-9, 6, -99.5], [12, 6, -99.5]], FLOOR = [[0, 0, -66], [13, 0, -78], [-13, 0, -84], [0, -2.4, -76.5], [0, 1.2, -99]];
let e = null, seen = null, up = 0, idle = 0; const at = new V();
for (let t = 0, next = 0; t < (globalThis.SECONDS ?? 120); t += F) {
  if (!e || e.dead) { for (const q of g.enemies) if (!q.dead) q.destroy(); g.enemies.length = 0; c.spawn('prime', 0, 0, -66); e = g.enemies.find((q) => q.type === 'prime'); e.alert(); }
  for (const q of g.enemies) if (q !== e && !q.dead) q.destroy();
  if (t >= next) { next = t + 2 + rnd() * 9; const s = rnd() < 0.7 ? WALK : FLOOR; p.pose(s[Math.floor(rnd() * s.length)], [0, 2, -81]); }
  const act = e.high.act; if (act && act !== seen) { seen = act; n[act.move]++; act.fate = rnd(); }
  if (act?.stage === 'air' && act.t > 0.4 && !act.done && e.frozen <= 0) { act.done = true; if (act.fate < 0.15) { e.applyFrost(200); n.frozenInAir++; } else if (act.fate < 0.3 && e.lost < 2) { for (const i of e.segs.keys()) e.segmentHit(i, { kind: 'bolt', amount: 999, dir: new V(0, 0, 1), point: e.chest }); e.damage({ kind: 'blast', amount: 9999, dir: new V(0, 0, 1), point: e.chest }); n.strippedInAir++; } }
  if (e.frozen > 0 && e.frozen < 2 && rnd() < 0.01) e.damage({ kind: 'melee', amount: 40, dir: new V(0, 0, 1), point: e.chest });
  if (!e.dead && !e.timed) { e.timed = true; const think = e.high.think.bind(e.high); e.high.think = (dt) => { const was = e.high.act ? `${e.high.act.move} ${e.high.act.stage}` : 'walk', s = performance.now(), r = think(dt), ms = performance.now() - s, now = e.high.act ? `${e.high.act.move} ${e.high.act.stage}` : 'walk'; cost.push(ms); if (ms > 4) slow[`${was} > ${now}`] = Math.max(slow[`${was} > ${now}`] ?? 0, +ms.toFixed(1)); return r; }; }
  p.step(F, { keys: rnd() < 0.5 ? ['KeyW'] : ['KeyD'] });
  if (e.dead) continue;
  const where = e.pos.toArray().map((q) => +q.toFixed(1)).join(','), say = (what) => { if (bad.length < 6) bad.push(`${t.toFixed(1)} s ${what} at ${where} (${e.high.act ? e.high.act.move + ' ' + e.high.act.stage : e.mode})`); };
  if (!Number.isFinite(e.pos.x + e.pos.y + e.pos.z)) { say('lost'); break; }
  if (e.pos.y < -2.7 || Math.abs(e.pos.x) > 19.6 || e.pos.z > -61.4 || e.pos.z < -100.6) say('out of the hall');
  up = e.high.airborne || e.pos.y > 4 ? up + F : 0; if (up > 13) { say('stuck up there'); up = -60; }
  idle = pl.pos.y > 5 && !e.high.act && !e.high.perched && e.frozen <= 0 && e.pos.distanceTo(at) < 0.4 ? idle + F : 0; if (idle === 0) at.copy(e.pos); if (idle > 6) { say(`idle under a player at ${pl.pos.toArray().map((q) => q.toFixed(1))}`); idle = -60; }
}
cost.sort((x, y) => x - y); const out = { ...n, ms: { median: +cost[cost.length >> 1].toFixed(3), p99: +cost[Math.floor(cost.length * 0.99)].toFixed(2), worst: +cost.at(-1).toFixed(1), slow } };
return bad.length ? { FAILED: bad, ...out } : out;

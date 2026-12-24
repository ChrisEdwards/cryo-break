// How often does a walk stumble? Frames over 50 ms on the level's own routes, then a fight with robots shattering. Works on any version:
// run it here and in a copy of main, in turn, on a quiet Mac. WALK: route names. STRIDE: metres a frame.
//   npm run playtest -- hydroponics --hud --size 1920x1080 --timeout 170 -e "globalThis.WALK=['intake-nursery']" --run scripts/playtests/stumbles.js
const { routes } = await (await fetch(`/src/levels/${g.def.id}/playtest.json`)).json();
const { renderer } = c, gl = renderer.getContext(), px = new Uint8Array(4), LONG = 50; g.player.god = true;
const wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), all = [], long = []; let settle = 0;
const frame = (label, step) => { const had = renderer.info.programs.length, q = performance.now(); step(); p.render(); const js = performance.now() - q; wait(); const d = performance.now() - q; all.push(d); if (d > LONG) long.push([d, `${label}: ${d.toFixed(0)} (page ${js.toFixed(0)}, +${renderer.info.programs.length - had})`]); };
const names = globalThis.WALK ?? Object.keys(routes);
for (const name of names) { const r = routes[name], q = performance.now(); p.pose(r[0], r[1]); wait(); settle += performance.now() - q;
  for (let i = 1; i < r.length; i++) { const [a, b] = [r[i - 1], r[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (globalThis.STRIDE ?? 0.6)), yaw = Math.atan2(a[0] - b[0], a[2] - b[2]);
    for (let k = 1; k <= n; k++) { const f = a.map((v, j) => v + (b[j] - v) * k / n); frame(`${name} ${i}.${k}`, () => { const P = g.player; P.pos.set(...f); P.vel?.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; p.step(1 / 60); }); } } }
for (let round = 0; round < 3; round++) { const e = g.enemies.find((q) => !q.dead); if (!e) break; const a = e.pos; p.pose([a.x + 5, a.y + 0.2, a.z + 1], [a.x, a.y + 1, a.z]); wait(); for (const q of g.enemies) if (q.pos.distanceTo(a) < 15) q.alerted = true;
  for (let i = 0; i < 40; i++) { if (i === 20 && !e.dead) { e.freeze?.(); e.damage({ amount: 9999, point: e.chest, dir: { x: 0, y: 0, z: -1, clone() { return this; } }, kind: 'lance' }); } frame(`fight ${round + 1}.${i}`, () => p.step(1 / 60)); } }
const s = [...all].sort((a, b) => a - b), m = performance.getEntriesByType('measure').filter((k) => k.name.startsWith('load:'));
return `${all.length} frames · median ${s[s.length >> 1].toFixed(0)} · over ${LONG}: ${long.length} · longest ${s.at(-1).toFixed(0)} · beyond ${LONG}: ${long.reduce((n, l) => n + l[0] - LONG, 0).toFixed(0)} ms · settling ${settle.toFixed(0)} · load ${Math.max(...m.map((k) => k.startTime + k.duration)).toFixed(0)}, ${m.filter((k) => /card|foliage|shaders/.test(k.name)).map((k) => `${k.name.slice(5)} ${k.duration.toFixed(0)}`).join(', ')}\n` + long.sort((a, b) => b[0] - a[0]).slice(0, 12).map((l) => l[1]).join('\n');

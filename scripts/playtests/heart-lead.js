// SPARK leading the way down the Heart's walk, filmed from the player's eyes: a stop on the balcony, then a run to the dock.
// npm run playtest -- hydroponics --hud --sheet --size 960x540 --run scripts/playtests/heart-lead.js
const L = '/src/levels/hydroponics/', H = await import(L + 'heart-layout.ts'), S = await import(L + 'heart-script.ts');
const g = c.game, { player } = g, out = { ahead: [], waits: 0 };
player.god = true;
const face = (to, k = 1) => { const e = player.eye(), yaw = Math.atan2(e.x - to.x, e.z - to.z), d = Math.atan2(Math.sin(yaw - player.yaw), Math.cos(yaw - player.yaw)); player.yaw += d * k; player.pitch = -0.08; };
const metres = () => { const s = g.spark.position, at = H.walked([s.x, s.y - 1.9, s.z]), me = H.walked(player.pos.toArray()); return at === undefined || me === undefined ? null : +(at - me).toFixed(1); };
const until = (test, seconds) => { for (let t = 0; t < seconds && !test(); t += 0.1) p.step(0.1); return test(); };
g.emit(S.HEART_VISIT); p.step(0.5);
if (!until(() => g.flags.has(H.GARDEN_INVITED), 25)) throw new Error('SPARK never invited the player');
for (const s of [0.6, 0.8, 1.6]) { p.step(s); p.render(); await shot(`setting off +${s}`); }
face(g.spark.position); p.step(4); p.render(); await shot(`waiting, ${metres()} m on`);
out.waits = metres();
let i = 0, t = 0, next = 0;
for (const [x, y, z] of H.WALK_DOWN.slice(1)) for (let n = 0; n < 400 && Math.hypot(player.pos.x - x, player.pos.z - z) > 0.7 && !g.guide.busy; n++) {
  face(new V(x, y, z), 0.25); p.step(1 / 60, { keys: ['KeyW'] }); t += 1 / 60;
  if (t > next) { next += 1.4; const m = metres(); if (H.walked(player.pos.toArray()) < H.WALK_LENGTH - 14) out.ahead.push(m); p.render(); await shot(`run ${t.toFixed(1)} s, ${m} m`); }
}
if (!until(() => g.guide.active?.id === 'spark-confession', 25)) throw new Error('The confession never began');
out.run = +t.toFixed(1);
if (Math.min(...out.ahead) < 3) throw new Error(`He was caught up with: ${out.ahead}`);
return out;

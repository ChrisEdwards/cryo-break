// What SPARK says in the Bulwark Prime fight, second by second, for a player who does nothing right, one who uses the wrench
// and one who uses coolant. Each line lasts as long as its recording.
//   npm run -s playtest -- wake-cycle --run scripts/playtests/prime-coach.js
const pl = g.player, F = 1 / 60, bad = [], out = {};
const clips = await (await fetch('voice/manifest.json')).json(), list = Array.isArray(clips) ? clips : Object.values(clips.lines ?? clips.clips ?? clips);
const LOOK = (at) => { const e = pl.eye(), d = at.clone().sub(e); pl.yaw = Math.atan2(-d.x, -d.z); pl.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); };
g.script.atrium.update = () => {}; // (or standing in the hall starts the strike)
p.clearRobots(); c.give(); g.script.hostilitiesHeld = () => false; g.flags.add('awake'); for (const w of g.waves) w.done = true;
let t = 0, log = [], until = 0;
const sink = g.dialogue.sink; sink.start = (l) => { log.push(`${t.toFixed(1)} ${l.text}`); until = t + 1 + l.text.length / 16; if (!list.some((k) => k.text === l.text)) bad.push(`not recorded: ${l.text}`); return true; };
sink.voiceBusy = () => t < until; sink.end = (l, cut) => { if (cut) log.push(`${t.toFixed(1)}   (cut)`); };
for (const way of ['nothing', 'wrench', 'coolant']) {
  for (const e of g.enemies) if (!e.dead) e.destroy(); g.enemies.length = 0; g.dialogue.clear(); g.dialogue.spoken.clear();
  for (const k of g.canisters) if (!k.dead) { k.dead = true; k.mesh.removeFromParent(); }
  t = 0; log = []; until = 0; pl.god = true; p.pose([0, 0, -73.5], [0, 2.6, -66]); c.spawn('prime', 0, 0, -66);
  const e = g.enemies.find((q) => q.type === 'prime'); e.alert(); let did = 0;
  for (; t < 32; t += F) {
    LOOK(e.chest); const d = Math.hypot(pl.pos.x - e.pos.x, pl.pos.z - e.pos.z);
    if (way === 'wrench' && did < 3 && t > 5 + did * 2) { did++; e.segmentHit(e.segs.findIndex((s) => s.hp > 0), { kind: 'charged', amount: 80, dir: new V(0, 0, 1), point: e.chest }); }
    if (way === 'coolant' && !did && t > 5) { did++; g.burstCanister(g.addCanister(new V(e.pos.x + 2, e.pos.y, e.pos.z), false)); }
    if (way === 'nothing' && !did && t > 20 && !e.high.act) { did++; g.addCanister(new V(e.pos.x + 2, e.pos.y, e.pos.z), false); }
    p.step(F, { keys: d < 7 ? ['KeyS'] : d > 10 ? ['KeyW'] : [] });
  }
  out[way] = log;
}
const has = (way, re) => out[way].some((l) => re.test(l));
for (const re of [/charged wrench breaks/, /right through the shields/, /until the wrench locks/]) if (!has('nothing', re)) bad.push(`never said: ${re}`);
if (has('wrench', /until the wrench locks/)) bad.push('explained the charge to a player who had used it');
if (has('coolant', /right through the shields|right beside it/)) bad.push('explained coolant to a player who had used it');
return bad.length ? { FAILED: bad, ...out } : out;
